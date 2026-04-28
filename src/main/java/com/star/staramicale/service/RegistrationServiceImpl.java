package com.star.staramicale.service;

import com.star.staramicale.dto.RegistrationResponse;
import com.star.staramicale.dto.RegistrationCreateRequest;
import com.star.staramicale.dto.RegistrationImportResultResponse;
import com.star.staramicale.entity.Event;
import com.star.staramicale.entity.Registration;
import com.star.staramicale.entity.RegistrationStatus;
import com.star.staramicale.entity.User;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.EventRepository;
import com.star.staramicale.repository.RegistrationRepository;
import com.star.staramicale.repository.UserRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class RegistrationServiceImpl implements RegistrationService {
    private static final String PAYMENT_METHOD_COMPTANT = "COMPTANT";
    private static final String PAYMENT_METHOD_ECHEANCE = "ECHEANCE";
    private static final String PAYMENT_METHOD_COMPTANT_ECHEANCE = "COMPTANT_ECHEANCE";

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final RegistrationEmailService registrationEmailService;

    public RegistrationServiceImpl(
            RegistrationRepository registrationRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            AuthService authService,
            RegistrationEmailService registrationEmailService
    ) {
        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.authService = authService;
        this.registrationEmailService = registrationEmailService;
    }

    @Override
    @Transactional
    public RegistrationResponse registerToEvent(Long eventId, RegistrationCreateRequest request, String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + eventId));

        if (registrationRepository.existsByEventIdAndUserIdAndStatusIn(
                eventId,
                authenticatedUser.getId(),
                List.of(RegistrationStatus.PENDING, RegistrationStatus.CONFIRMED)
        )) {
            throw new RuntimeException("Cet utilisateur a deja une inscription active ou en attente pour cet evenement");
        }

        LocalDate registrationStartDate = event.getRegistrationStartDate() != null
                ? event.getRegistrationStartDate()
                : event.getStartDate();
        LocalDate registrationEndDate = event.getRegistrationEndDate() != null
                ? event.getRegistrationEndDate()
                : event.getEndDate();

        LocalDate today = LocalDate.now();
        if (today.isBefore(registrationStartDate) || today.isAfter(registrationEndDate)) {
            throw new RuntimeException("Les inscriptions a cet evenement ne sont pas ouvertes actuellement");
        }

        String selectedPaymentMethod = normalizePaymentMethod(request.getPaymentMethod());
        validateSelectedPaymentMethod(event, selectedPaymentMethod);

        Registration registration = new Registration();
        registration.setEvent(event);
        registration.setUser(authenticatedUser);
        registration.setStatus(RegistrationStatus.PENDING);
        registration.setRegisteredAt(LocalDateTime.now());
        registration.setPaymentMethod(selectedPaymentMethod);
        registration.setInstallmentMonths(PAYMENT_METHOD_ECHEANCE.equals(selectedPaymentMethod) ? event.getInstallmentMonths() : null);

        Registration savedRegistration = registrationRepository.save(registration);
        return mapToResponse(savedRegistration);
    }

    @Override
    public List<RegistrationResponse> getMyRegistrations(String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        return registrationRepository.findByUserIdOrderByRegisteredAtDesc(authenticatedUser.getId())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<RegistrationResponse> getAllRegistrations() {
        return registrationRepository.findAllByOrderByRegisteredAtDesc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public RegistrationResponse approveRegistration(Long registrationId) {
        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscription introuvable"));

        if (registration.getStatus() != RegistrationStatus.PENDING) {
            throw new RuntimeException("Seules les inscriptions en attente peuvent etre acceptees");
        }

        Event event = registration.getEvent();
        if (event.getAvailablePlaces() <= 0) {
            throw new RuntimeException("Aucune place disponible pour cet evenement");
        }

        registration.setStatus(RegistrationStatus.CONFIRMED);
        event.setAvailablePlaces(event.getAvailablePlaces() - 1);
        eventRepository.save(event);

        Registration savedRegistration = registrationRepository.save(registration);
        registrationEmailService.sendRegistrationConfirmation(registration.getUser(), event, savedRegistration);
        return mapToResponse(savedRegistration);
    }

    @Override
    @Transactional
    public RegistrationResponse rejectRegistration(Long registrationId) {
        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscription introuvable"));

        if (registration.getStatus() != RegistrationStatus.PENDING) {
            throw new RuntimeException("Seules les inscriptions en attente peuvent etre refusees");
        }

        registration.setStatus(RegistrationStatus.REJECTED);
        return mapToResponse(registrationRepository.save(registration));
    }

    @Override
    public void deleteRegistration(Long registrationId) {
        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscription introuvable"));

        registrationRepository.delete(registration);
    }

    @Override
    @Transactional
    public RegistrationImportResultResponse importRegistrations(Long eventId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Merci de fournir un fichier Excel");
        }

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + eventId));

        List<String> messages = new ArrayList<>();
        int processedRows = 0;
        int importedCount = 0;
        int skippedCount = 0;

        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getNumberOfSheets() > 0 ? workbook.getSheetAt(0) : null;
            if (sheet == null) {
                throw new RuntimeException("Le fichier Excel ne contient aucune feuille");
            }

            DataFormatter formatter = new DataFormatter();
            boolean headerRow = true;

            for (Row row : sheet) {
                if (headerRow && looksLikeHeader(row, formatter)) {
                    headerRow = false;
                    continue;
                }

                headerRow = false;
                String matricule = extractMatricule(row, formatter);
                if (matricule.isBlank()) {
                    continue;
                }

                processedRows++;

                User user = userRepository.findByMatricule(matricule)
                        .orElse(null);

                if (user == null) {
                    skippedCount++;
                    messages.add("Matricule introuvable: " + matricule);
                    continue;
                }

                if (registrationRepository.existsByEventIdAndUserIdAndStatus(eventId, user.getId(), RegistrationStatus.CONFIRMED)) {
                    skippedCount++;
                    messages.add("Deja inscrit: " + matricule);
                    continue;
                }

                if (event.getAvailablePlaces() <= 0) {
                    skippedCount++;
                    messages.add("Plus de places disponibles a partir de: " + matricule);
                    break;
                }

                try {
                    createConfirmedRegistration(event, user);
                    importedCount++;
                } catch (DataIntegrityViolationException exception) {
                    skippedCount++;
                    messages.add("Impossible d'importer " + matricule + ": doublon ou contrainte base");
                }
            }
        } catch (IOException exception) {
            throw new RuntimeException("Impossible de lire le fichier Excel", exception);
        }

        return new RegistrationImportResultResponse(
                event.getId(),
                event.getName(),
                processedRows,
                importedCount,
                skippedCount,
                messages
        );
    }

    @Override
    public byte[] exportRegistrations(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + eventId));

        List<Registration> registrations = registrationRepository.findByEventIdOrderByRegisteredAtDesc(eventId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Inscriptions");

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Evenement");
            titleRow.createCell(1).setCellValue(event.getName());

            Row headerRow = sheet.createRow(2);
            headerRow.createCell(0).setCellValue("Matricule");
            headerRow.createCell(1).setCellValue("Email");
            headerRow.createCell(2).setCellValue("Statut");
            headerRow.createCell(3).setCellValue("Inscrit le");
            headerRow.createCell(4).setCellValue("Debut evenement");
            headerRow.createCell(5).setCellValue("Fin evenement");
            headerRow.createCell(6).setCellValue("Paiement");
            headerRow.createCell(7).setCellValue("Echeance (mois)");

            int rowIndex = 3;
            for (Registration registration : registrations) {
                Row row = sheet.createRow(rowIndex++);
                row.createCell(0).setCellValue(registration.getUser().getMatricule());
                row.createCell(1).setCellValue(registration.getUser().getEmail());
                row.createCell(2).setCellValue(registration.getStatus().name());
                row.createCell(3).setCellValue(registration.getRegisteredAt() != null ? registration.getRegisteredAt().toString() : "");
                row.createCell(4).setCellValue(registration.getEvent().getStartDate() != null ? registration.getEvent().getStartDate().toString() : "");
                row.createCell(5).setCellValue(registration.getEvent().getEndDate() != null ? registration.getEvent().getEndDate().toString() : "");
                row.createCell(6).setCellValue(registration.getPaymentMethod() != null ? registration.getPaymentMethod() : "");
                row.createCell(7).setCellValue(registration.getInstallmentMonths() != null ? registration.getInstallmentMonths().toString() : "");
            }

            for (int index = 0; index <= 7; index++) {
                sheet.autoSizeColumn(index);
            }

            workbook.write(outputStream);
            return outputStream.toByteArray();
        } catch (IOException exception) {
            throw new RuntimeException("Impossible de generer le fichier Excel des inscriptions", exception);
        }
    }

    private boolean looksLikeHeader(Row row, DataFormatter formatter) {
        String firstCell = formatter.formatCellValue(row.getCell(0)).trim().toLowerCase(Locale.ROOT);
        String secondCell = formatter.formatCellValue(row.getCell(1)).trim().toLowerCase(Locale.ROOT);

        return firstCell.contains("matricule")
                || firstCell.contains("email")
                || secondCell.contains("matricule")
                || secondCell.contains("email");
    }

    private String extractMatricule(Row row, DataFormatter formatter) {
        for (int index = 0; index < Math.max(row.getLastCellNum(), 1); index++) {
            String value = formatter.formatCellValue(row.getCell(index)).trim();
            if (!value.isBlank()) {
                return value;
            }
        }

        return "";
    }

    private Registration createConfirmedRegistration(Event event, User user) {
        Registration registration = new Registration();
        registration.setEvent(event);
        registration.setUser(user);
        registration.setStatus(RegistrationStatus.CONFIRMED);
        registration.setRegisteredAt(LocalDateTime.now());

        event.setAvailablePlaces(event.getAvailablePlaces() - 1);
        eventRepository.save(event);

        return registrationRepository.save(registration);
    }

    private RegistrationResponse mapToResponse(Registration registration) {
        Event event = registration.getEvent();
        User user = registration.getUser();

        String eventCreatorEmail = event.getCreatedBy() != null ? event.getCreatedBy().getEmail() : null;

        return new RegistrationResponse(
                registration.getId(),
                event.getId(),
                event.getName(),
                eventCreatorEmail,
                user.getId(),
                user.getMatricule(),
                user.getEmail(),
                registration.getStatus(),
                registration.getRegisteredAt(),
                event.getStartDate(),
                event.getEndDate(),
                event.getPrice(),
                registration.getPaymentMethod(),
                registration.getInstallmentMonths(),
                registration.getInstallmentMonths() != null ? event.getInstallmentAmount() : null
        );
    }

    private String normalizePaymentMethod(String paymentMethod) {
        if (paymentMethod == null) {
            return "";
        }

        return paymentMethod.trim().toUpperCase(Locale.ROOT);
    }

    private void validateSelectedPaymentMethod(Event event, String selectedPaymentMethod) {
        String eventPaymentMethod = normalizePaymentMethod(event.getPaymentMethod());

        if (!PAYMENT_METHOD_COMPTANT.equals(selectedPaymentMethod) && !PAYMENT_METHOD_ECHEANCE.equals(selectedPaymentMethod)) {
            throw new RuntimeException("Le mode de paiement choisi est invalide");
        }

        boolean cashAllowed = PAYMENT_METHOD_COMPTANT.equals(eventPaymentMethod) || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(eventPaymentMethod);
        boolean installmentAllowed = PAYMENT_METHOD_ECHEANCE.equals(eventPaymentMethod) || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(eventPaymentMethod);

        if (PAYMENT_METHOD_COMPTANT.equals(selectedPaymentMethod) && !cashAllowed) {
            throw new RuntimeException("Cet evenement ne permet pas le paiement comptant");
        }

        if (PAYMENT_METHOD_ECHEANCE.equals(selectedPaymentMethod)) {
            if (!installmentAllowed) {
                throw new RuntimeException("Cet evenement ne permet pas le paiement en echeance");
            }

            if (event.getInstallmentMonths() == null || event.getInstallmentMonths() < 1) {
                throw new RuntimeException("Le nombre de mois pour l'echeance n'est pas configure");
            }
        }
    }
}
