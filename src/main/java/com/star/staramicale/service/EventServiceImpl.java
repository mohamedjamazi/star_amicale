package com.star.staramicale.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.star.staramicale.dto.EventRequest;
import com.star.staramicale.dto.EventResponse;
import com.star.staramicale.dto.RegistrationCreateRequest;
import com.star.staramicale.entity.Event;
import com.star.staramicale.entity.User;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.EventRepository;
import com.star.staramicale.repository.RegistrationRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class EventServiceImpl implements EventService {
    private static final long MAX_IMAGE_SIZE_BYTES = 700 * 1024;
    private static final long MAX_IMAGES_BASE64_PAYLOAD_BYTES = 950 * 1024;
    private static final String PAYMENT_METHOD_COMPTANT = "COMPTANT";
    private static final String PAYMENT_METHOD_ECHEANCE = "ECHEANCE";
    private static final String PAYMENT_METHOD_COMPTANT_ECHEANCE = "COMPTANT_ECHEANCE";

    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final ObjectMapper objectMapper;
    private final RegistrationService registrationService;
    private final AuthService authService;

    public EventServiceImpl(
            EventRepository eventRepository,
            RegistrationRepository registrationRepository,
            ObjectMapper objectMapper,
            RegistrationService registrationService,
            AuthService authService
    ) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.objectMapper = objectMapper;
        this.registrationService = registrationService;
        this.authService = authService;
    }

    @Override
    public EventResponse createEvent(EventRequest request, MultipartFile[] images, String authorizationHeader) {
        validateDates(request);
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);

        Event event = new Event();
        applyRequestToEvent(event, request);
        event.setAvailablePlaces(request.getTotalPlaces());
        event.setCreatedBy(authenticatedUser);
        saveImages(event, images);

        Event savedEvent = eventRepository.save(event);
        return mapToResponse(savedEvent);
    }

    @Override
    public List<EventResponse> getAllEvents() {
        return eventRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public EventResponse getEventById(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + id));

        return mapToResponse(event);
    }

    @Override
    public EventResponse updateEvent(Long id, EventRequest request, MultipartFile[] images) {
        validateDates(request);

        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + id));

        int oldTotalPlaces = event.getTotalPlaces();
        int oldAvailablePlaces = event.getAvailablePlaces();
        int usedPlaces = oldTotalPlaces - oldAvailablePlaces;

        if (request.getTotalPlaces() < usedPlaces) {
            throw new RuntimeException("Impossible de reduire le nombre total de places en dessous du nombre d'inscriptions existantes");
        }

        applyRequestToEvent(event, request);
        event.setAvailablePlaces(request.getTotalPlaces() - usedPlaces);

        if (images != null && images.length > 0) {
            saveImages(event, images);
        }

        Event updatedEvent = eventRepository.save(event);
        return mapToResponse(updatedEvent);
    }

    @Override
    public void deleteEvent(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + id));

        if (registrationRepository.existsByEventId(id)) {
            throw new RuntimeException("Impossible de supprimer cet evenement car il contient deja des inscriptions. Supprime d'abord les inscriptions liees.");
        }

        eventRepository.delete(event);
    }

    @Override
    public void registerToEvent(Long id, String authorizationHeader) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Evenement introuvable avec l'id : " + id));

        RegistrationCreateRequest request = new RegistrationCreateRequest();
        request.setPaymentMethod(PAYMENT_METHOD_ECHEANCE.equals(normalizePaymentMethod(event.getPaymentMethod()))
                ? PAYMENT_METHOD_ECHEANCE
                : PAYMENT_METHOD_COMPTANT);

        registrationService.registerToEvent(id, request, authorizationHeader);
    }

    private void applyRequestToEvent(Event event, EventRequest request) {
        event.setName(request.getName());
        event.setCategory(request.getCategory());
        event.setDescription(request.getDescription());
        event.setTotalPlaces(request.getTotalPlaces());
        event.setPrice(request.getPrice());
        event.setPaymentMethod(normalizePaymentMethod(request.getPaymentMethod()));
        event.setInstallmentMonths(resolveInstallmentMonths(request));
        event.setInstallmentAmount(resolveInstallmentAmount(request));
        event.setStartDate(request.getStartDate());
        event.setEndDate(request.getEndDate());
        event.setRegistrationStartDate(request.getRegistrationStartDate());
        event.setRegistrationEndDate(request.getRegistrationEndDate());
    }

    private void validateDates(EventRequest request) {
        String paymentMethod = normalizePaymentMethod(request.getPaymentMethod());

        if (!PAYMENT_METHOD_COMPTANT.equals(paymentMethod)
                && !PAYMENT_METHOD_ECHEANCE.equals(paymentMethod)
                && !PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(paymentMethod)) {
            throw new RuntimeException("Le mode de paiement doit etre COMPTANT, ECHEANCE ou COMPTANT_ECHEANCE");
        }

        if (PAYMENT_METHOD_ECHEANCE.equals(paymentMethod) || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(paymentMethod)) {
            if (request.getInstallmentMonths() == null || request.getInstallmentMonths() < 1) {
                throw new RuntimeException("Pour un paiement en echeance, le nombre de mois est obligatoire");
            }

            if (request.getInstallmentAmount() == null || request.getInstallmentAmount().signum() <= 0) {
                throw new RuntimeException("Pour un paiement en echeance, le montant de chaque echeance est obligatoire");
            }
        } else if (request.getInstallmentMonths() != null) {
            throw new RuntimeException("Le nombre de mois doit etre vide pour un paiement comptant");
        } else if (request.getInstallmentAmount() != null) {
            throw new RuntimeException("Le montant de chaque echeance doit etre vide pour un paiement comptant");
        }

        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new RuntimeException("La date de fin doit etre apres ou egale a la date de debut");
        }

        if (request.getRegistrationEndDate().isBefore(request.getRegistrationStartDate())) {
            throw new RuntimeException("La date de fin d inscription doit etre apres ou egale a la date de debut d inscription");
        }

        if (request.getRegistrationStartDate().isAfter(request.getStartDate())) {
            throw new RuntimeException("La date de debut d inscription doit etre avant ou egale a la date de debut de l evenement");
        }

        if (request.getRegistrationEndDate().isAfter(request.getEndDate())) {
            throw new RuntimeException("La date de fin d inscription doit etre avant ou egale a la date de fin de l evenement");
        }
    }

    private void validateImageSize(MultipartFile image) {
        if (image.getSize() > MAX_IMAGE_SIZE_BYTES) {
            throw new RuntimeException("L'image est trop lourde. Merci d'utiliser une image de moins de 700 Ko.");
        }
    }

    private void saveImages(Event event, MultipartFile[] images) {
        List<String> encodedImages = new ArrayList<>();
        List<String> contentTypes = new ArrayList<>();
        long estimatedBase64PayloadSize = 0L;

        if (images != null) {
            for (MultipartFile image : images) {
                if (image == null || image.isEmpty()) {
                    continue;
                }

                validateImageSize(image);
                try {
                    byte[] imageBytes = image.getBytes();
                    estimatedBase64PayloadSize += estimateBase64Size(imageBytes.length);
                    if (estimatedBase64PayloadSize > MAX_IMAGES_BASE64_PAYLOAD_BYTES) {
                        throw new RuntimeException("Les images sont trop volumineuses une fois preparees pour l'enregistrement. Merci de reduire leur taille ou leur nombre.");
                    }

                    encodedImages.add(Base64.getEncoder().encodeToString(imageBytes));
                    contentTypes.add(image.getContentType());
                } catch (IOException e) {
                    throw new RuntimeException("Erreur lors du traitement de l'image", e);
                }
            }
        }

        if (encodedImages.isEmpty()) {
            return;
        }

        event.setImagesData(writeJson(encodedImages));
        event.setImagesContentTypes(writeJson(contentTypes));
        event.setImage(null);
        event.setImageContentType(null);
    }

    private long estimateBase64Size(long rawSizeBytes) {
        return ((rawSizeBytes + 2) / 3) * 4;
    }

    private String writeJson(List<String> values) {
        try {
            return objectMapper.writeValueAsString(values);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Impossible d'enregistrer les images de l'evenement", e);
        }
    }

    private List<String> readJsonList(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }

        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (IOException e) {
            throw new RuntimeException("Impossible de lire les images de l'evenement", e);
        }
    }

    private EventResponse mapToResponse(Event event) {
        List<String> imageUrls = new ArrayList<>();
        List<String> encodedImages = readJsonList(event.getImagesData());
        String paymentMethod = normalizePaymentMethod(event.getPaymentMethod());
        boolean supportsInstallments = PAYMENT_METHOD_ECHEANCE.equals(paymentMethod)
                || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(paymentMethod);

        if (!encodedImages.isEmpty()) {
            for (int i = 0; i < encodedImages.size(); i++) {
                imageUrls.add("/api/events/" + event.getId() + "/images/" + i);
            }
        } else if (event.getImage() != null) {
            imageUrls.add("/api/events/" + event.getId() + "/images/0");
        }

        String imageUrl = imageUrls.isEmpty() ? null : imageUrls.get(0);

        return new EventResponse(
                event.getId(),
                event.getName(),
                event.getCategory(),
                event.getDescription(),
                event.getTotalPlaces(),
                event.getAvailablePlaces(),
                event.getPrice(),
                paymentMethod,
                supportsInstallments ? event.getInstallmentMonths() : null,
                supportsInstallments ? event.getInstallmentAmount() : null,
                event.getStartDate(),
                event.getEndDate(),
                event.getRegistrationStartDate() != null ? event.getRegistrationStartDate() : event.getStartDate(),
                event.getRegistrationEndDate() != null ? event.getRegistrationEndDate() : event.getEndDate(),
                event.getCreatedBy() != null ? event.getCreatedBy().getId() : null,
                event.getCreatedBy() != null ? event.getCreatedBy().getMatricule() : null,
                event.getCreatedBy() != null ? event.getCreatedBy().getEmail() : null,
                imageUrl,
                imageUrls
        );
    }

    private String normalizePaymentMethod(String paymentMethod) {
        if (paymentMethod == null || paymentMethod.isBlank()) {
            return PAYMENT_METHOD_COMPTANT;
        }

        return paymentMethod.trim().toUpperCase();
    }

    private Integer resolveInstallmentMonths(EventRequest request) {
        return (PAYMENT_METHOD_ECHEANCE.equals(normalizePaymentMethod(request.getPaymentMethod()))
                || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(normalizePaymentMethod(request.getPaymentMethod())))
                ? request.getInstallmentMonths()
                : null;
    }

    private java.math.BigDecimal resolveInstallmentAmount(EventRequest request) {
        return (PAYMENT_METHOD_ECHEANCE.equals(normalizePaymentMethod(request.getPaymentMethod()))
                || PAYMENT_METHOD_COMPTANT_ECHEANCE.equals(normalizePaymentMethod(request.getPaymentMethod())))
                ? request.getInstallmentAmount()
                : null;
    }
}

