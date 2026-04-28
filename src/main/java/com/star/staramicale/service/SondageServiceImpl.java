package com.star.staramicale.service;

import com.star.staramicale.dto.SondageOptionResponse;
import com.star.staramicale.dto.SondageRequest;
import com.star.staramicale.dto.SondageResponse;
import com.star.staramicale.entity.Sondage;
import com.star.staramicale.entity.VoteSondage;
import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserRole;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.SondageRepository;
import com.star.staramicale.repository.VoteSondageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SondageServiceImpl implements SondageService {

    private final SondageRepository sondageRepository;
    private final VoteSondageRepository voteSondageRepository;
    private final AuthService authService;

    public SondageServiceImpl(
            SondageRepository sondageRepository,
            VoteSondageRepository voteSondageRepository,
            AuthService authService
    ) {
        this.sondageRepository = sondageRepository;
        this.voteSondageRepository = voteSondageRepository;
        this.authService = authService;
    }

    @Override
    public SondageResponse createSondage(SondageRequest request) {
        validateRequest(request);

        Sondage sondage = new Sondage();
        applyRequest(sondage, request);

        return mapToResponse(sondageRepository.save(sondage), null, null);
    }

    @Override
    public SondageResponse updateSondage(Long id, SondageRequest request) {
        validateRequest(request);

        Sondage sondage = findSondage(id);

        applyRequest(sondage, request);
        return mapToResponse(sondageRepository.save(sondage), null, null);
    }

    @Override
    public void deleteSondage(Long id) {
        sondageRepository.delete(findSondage(id));
    }

    @Override
    public List<SondageResponse> getAllSondages() {
        return sondageRepository.findAll()
                .stream()
                .map(sondage -> mapToResponse(sondage, null, null))
                .collect(Collectors.toList());
    }

    @Override
    public List<SondageResponse> getDashboardSondages(String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        List<Sondage> sondages = sondageRepository.findAll();
        Map<Long, VoteStats> voteStats = getVoteStats(sondages);
        Map<Long, String> selectedOptions = getSelectedOptions(sondages, authenticatedUser);

        return sondages.stream()
                .map(sondage -> {
                    String selectedOption = selectedOptions.get(sondage.getId());
                    boolean hasVoted = selectedOption != null;
                    VoteStats stats = voteStats.getOrDefault(sondage.getId(), VoteStats.empty());
                    return mapToResponse(sondage, authenticatedUser, new VoteContext(stats.optionCounts(), hasVoted, selectedOption));
                })
                .collect(Collectors.toList());
    }

    @Override
    public SondageResponse getSondageById(Long id) {
        return mapToResponse(findSondage(id), null, null);
    }

    @Override
    @Transactional
    public SondageResponse vote(Long sondageId, String selectedOption, String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        Sondage sondage = findSondage(sondageId);

        if (!sondage.getActive()) {
            throw new RuntimeException("Ce sondage n'est pas actif");
        }

        LocalDate today = LocalDate.now();
        if (today.isBefore(sondage.getStartDate()) || today.isAfter(sondage.getEndDate())) {
            throw new RuntimeException("Ce sondage n'est pas ouvert au vote actuellement");
        }

        if (authenticatedUser.getRole() != UserRole.ADHERENT) {
            throw new RuntimeException("Seuls les adherents peuvent voter a ce sondage");
        }

        List<String> options = deserializeOptions(sondage.getOptionsData());
        String normalizedOption = selectedOption == null ? "" : selectedOption.trim();
        if (!options.contains(normalizedOption)) {
            throw new RuntimeException("L'option selectionnee ne fait pas partie de ce sondage");
        }

        VoteSondage vote = voteSondageRepository.findBySondageIdAndUserId(sondageId, authenticatedUser.getId())
                .orElseGet(VoteSondage::new);

        vote.setSondageId(sondage.getId());
        vote.setUserId(authenticatedUser.getId());
        vote.setSelectedOption(normalizedOption);
        vote.setVotedAt(LocalDateTime.now());
        voteSondageRepository.save(vote);

        VoteStats stats = buildVoteStats(sondage);
        return mapToResponse(sondage, authenticatedUser, new VoteContext(stats.optionCounts(), true, normalizedOption));
    }

    private void applyRequest(Sondage sondage, SondageRequest request) {
        sondage.setTitle(request.getTitle().trim());
        sondage.setQuestion(request.getQuestion().trim());
        sondage.setOptionsData(serializeOptions(request.getOptions()));
        sondage.setStartDate(request.getStartDate());
        sondage.setEndDate(request.getEndDate());
        sondage.setActive(request.getActive());
    }

    private Sondage findSondage(Long id) {
        return sondageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sondage introuvable avec l'id : " + id));
    }

    private void validateRequest(SondageRequest request) {
        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new RuntimeException("La date de fin doit etre apres ou egale a la date de debut");
        }

        if (sanitizeOptions(request.getOptions()).size() < 2) {
            throw new RuntimeException("Un sondage doit contenir au moins deux options");
        }
    }

    private List<String> sanitizeOptions(List<String> options) {
        if (options == null) {
            return List.of();
        }

        Set<String> uniqueOptions = new LinkedHashSet<>();
        for (String option : options) {
            if (option == null) {
                continue;
            }

            String normalized = option.trim();
            if (!normalized.isEmpty()) {
                uniqueOptions.add(normalized);
            }
        }

        return new ArrayList<>(uniqueOptions);
    }

    private String serializeOptions(List<String> options) {
        return String.join("\n", sanitizeOptions(options));
    }

    private List<String> deserializeOptions(String optionsData) {
        if (optionsData == null || optionsData.isBlank()) {
            return List.of("Option 1", "Option 2");
        }

        return sanitizeOptions(List.of(optionsData.split("\\R")));
    }

    private Map<Long, VoteStats> getVoteStats(List<Sondage> sondages) {
        Map<Long, VoteStats> voteStatsBySondage = new HashMap<>();
        if (sondages.isEmpty()) {
            return voteStatsBySondage;
        }

        List<VoteSondage> votes = findVotesForSondages(sondages);

        for (Sondage sondage : sondages) {
            VoteStats stats = VoteStats.empty();
            for (String option : deserializeOptions(sondage.getOptionsData())) {
                stats.optionCounts().put(option, 0L);
            }
            voteStatsBySondage.put(sondage.getId(), stats);
        }

        for (VoteSondage vote : votes) {
            VoteStats stats = voteStatsBySondage.computeIfAbsent(vote.getSondageId(), ignored -> VoteStats.empty());
            stats.optionCounts().put(
                    vote.getSelectedOption(),
                    stats.optionCounts().getOrDefault(vote.getSelectedOption(), 0L) + 1L
            );
        }

        return voteStatsBySondage;
    }

    private Map<Long, String> getSelectedOptions(List<Sondage> sondages, User authenticatedUser) {
        Map<Long, String> selectedOptions = new HashMap<>();
        if (authenticatedUser == null || sondages.isEmpty()) {
            return selectedOptions;
        }

        List<VoteSondage> votes = findVotesForSondages(sondages);

        for (VoteSondage vote : votes) {
            if (vote.getUserId().equals(authenticatedUser.getId())) {
                selectedOptions.put(vote.getSondageId(), vote.getSelectedOption());
            }
        }

        return selectedOptions;
    }

    private List<VoteSondage> findVotesForSondages(List<Sondage> sondages) {
        return voteSondageRepository.findBySondageIdIn(
                sondages.stream().map(Sondage::getId).toList()
        );
    }

    private VoteStats buildVoteStats(Sondage sondage) {
        VoteStats stats = VoteStats.empty();
        for (String option : deserializeOptions(sondage.getOptionsData())) {
            stats.optionCounts().put(option, 0L);
        }

        for (VoteSondage vote : voteSondageRepository.findBySondageId(sondage.getId())) {
            stats.optionCounts().put(
                    vote.getSelectedOption(),
                    stats.optionCounts().getOrDefault(vote.getSelectedOption(), 0L) + 1L
            );
        }

        return stats;
    }

    private SondageResponse mapToResponse(Sondage sondage, User authenticatedUser, VoteContext explicitVoteContext) {
        VoteStats stats = explicitVoteContext != null
                ? new VoteStats(new LinkedHashMap<>(explicitVoteContext.optionCounts()))
                : buildVoteStats(sondage);
        String selectedOption = explicitVoteContext != null
                ? explicitVoteContext.selectedOption()
                : resolveSelectedOption(sondage.getId(), authenticatedUser);
        boolean hasVoted = explicitVoteContext != null
                ? explicitVoteContext.hasVoted()
                : selectedOption != null;
        boolean eligible = authenticatedUser != null && authenticatedUser.getRole() == UserRole.ADHERENT;
        long totalVotes = stats.optionCounts().values().stream().mapToLong(Long::longValue).sum();
        LocalDate today = LocalDate.now();
        boolean withinPeriod = !today.isBefore(sondage.getStartDate()) && !today.isAfter(sondage.getEndDate());
        boolean canVote = Boolean.TRUE.equals(sondage.getActive()) && withinPeriod && eligible;

        return new SondageResponse(
                sondage.getId(),
                sondage.getTitle(),
                sondage.getQuestion(),
                deserializeOptions(sondage.getOptionsData()).stream()
                        .map(option -> new SondageOptionResponse(
                                option,
                                Math.toIntExact(stats.optionCounts().getOrDefault(option, 0L))
                        ))
                        .collect(Collectors.toList()),
                sondage.getStartDate(),
                sondage.getEndDate(),
                sondage.getActive(),
                Math.toIntExact(totalVotes),
                eligible,
                hasVoted,
                canVote,
                selectedOption
        );
    }

    private String resolveSelectedOption(Long sondageId, User authenticatedUser) {
        if (authenticatedUser == null) {
            return null;
        }

        return voteSondageRepository.findBySondageId(sondageId).stream()
                .filter(vote -> vote.getUserId().equals(authenticatedUser.getId()))
                .map(VoteSondage::getSelectedOption)
                .findFirst()
                .orElse(null);
    }

    private record VoteStats(Map<String, Long> optionCounts) {
        private static VoteStats empty() {
            return new VoteStats(new LinkedHashMap<>());
        }
    }

    private record VoteContext(Map<String, Long> optionCounts, boolean hasVoted, String selectedOption) {
    }
}

