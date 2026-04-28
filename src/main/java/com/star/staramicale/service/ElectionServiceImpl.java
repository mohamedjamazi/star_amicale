package com.star.staramicale.service;

import com.star.staramicale.dto.ElectionRequest;
import com.star.staramicale.dto.ElectionMemberResponse;
import com.star.staramicale.dto.ElectionResponse;
import com.star.staramicale.entity.Election;
import com.star.staramicale.entity.ElectionVote;
import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserRole;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.ElectionRepository;
import com.star.staramicale.repository.ElectionVoteRepository;
import com.star.staramicale.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ElectionServiceImpl implements ElectionService {

    private final ElectionRepository electionRepository;
    private final UserRepository userRepository;
    private final ElectionVoteRepository electionVoteRepository;
    private final AuthService authService;

    public ElectionServiceImpl(
            ElectionRepository electionRepository,
            UserRepository userRepository,
            ElectionVoteRepository electionVoteRepository,
            AuthService authService
    ) {
        this.electionRepository = electionRepository;
        this.userRepository = userRepository;
        this.electionVoteRepository = electionVoteRepository;
        this.authService = authService;
    }

    @Override
    public ElectionResponse createElection(ElectionRequest request) {
        validateDates(request);

        Election election = new Election();
        applyRequest(election, request);

        return mapToResponse(electionRepository.save(election), null, null, null);
    }

    @Override
    public ElectionResponse updateElection(Long id, ElectionRequest request) {
        validateDates(request);

        Election election = findElection(id);

        applyRequest(election, request);
        return mapToResponse(electionRepository.save(election), null, null, null);
    }

    @Override
    @Transactional
    public void deleteElection(Long id) {
        Election election = findElection(id);

        electionVoteRepository.deleteByElectionId(id);
        election.getMembers().clear();
        electionRepository.delete(election);
    }

    @Override
    public List<ElectionResponse> getAllElections() {
        return electionRepository.findAll()
                .stream()
                .map(election -> mapToResponse(election, null, null, null))
                .collect(Collectors.toList());
    }

    @Override
    public ElectionResponse getElectionById(Long id) {
        return mapToResponse(findElection(id), null, null, null);
    }

    @Override
    public List<ElectionResponse> getDashboardElections(String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        List<Election> elections = electionRepository.findAll();
        Map<Long, Long> voteCounts = getVoteCounts(elections);
        Map<Long, Boolean> votedStates = getHasVotedMap(elections, authenticatedUser);

        return elections.stream()
                .map(election -> mapToResponse(election, authenticatedUser, voteCounts.getOrDefault(election.getId(), 0L), votedStates.getOrDefault(election.getId(), false)))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ElectionResponse vote(Long electionId, Long candidateId, String authorizationHeader) {
        User authenticatedUser = authService.getAuthenticatedUser(authorizationHeader);
        Election election = findElection(electionId);

        if (!election.getActive()) {
            throw new RuntimeException("Cette election n'est pas active");
        }

        LocalDate today = LocalDate.now();
        if (today.isBefore(election.getStartDate()) || today.isAfter(election.getEndDate())) {
            throw new RuntimeException("Cette election n'est pas ouverte au vote actuellement");
        }

        if (authenticatedUser.getRole() != UserRole.ADHERENT) {
            throw new RuntimeException("Seuls les adherents peuvent voter a cette election");
        }

        if (electionVoteRepository.existsByElectionIdAndUserId(electionId, authenticatedUser.getId())) {
            throw new RuntimeException("Vous avez deja vote pour cette election");
        }

        User selectedCandidate = election.getMembers().stream()
                .filter(member -> member.getId().equals(candidateId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Le candidat selectionne ne fait pas partie de cette election"));

        ElectionVote vote = new ElectionVote();
        vote.setElection(election);
        vote.setUser(authenticatedUser);
        vote.setCandidate(selectedCandidate);
        vote.setVotedAt(LocalDateTime.now());
        electionVoteRepository.save(vote);

        long voteCount = electionVoteRepository.countByElectionId(electionId);
        return mapToResponse(election, authenticatedUser, voteCount, true);
    }

    private void applyRequest(Election election, ElectionRequest request) {
        election.setTitle(request.getTitle());
        election.setDescription(request.getDescription());
        election.setStartDate(request.getStartDate());
        election.setEndDate(request.getEndDate());
        election.setActive(request.getActive());
        election.setMembers(resolveMembers(request.getMemberIds()));
    }

    private Election findElection(Long id) {
        return electionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Election introuvable avec l'id : " + id));
    }

    private void validateDates(ElectionRequest request) {
        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new RuntimeException("La date de fin doit etre apres ou egale a la date de debut");
        }
    }

    private Set<User> resolveMembers(List<Long> memberIds) {
        if (memberIds == null || memberIds.isEmpty()) {
            throw new RuntimeException("Une election doit contenir au moins un candidat");
        }

        List<User> users = userRepository.findAllById(memberIds);
        if (users.size() != memberIds.size()) {
            throw new RuntimeException("Un ou plusieurs candidats selectionnes sont introuvables");
        }

        boolean hasInvalidRole = users.stream()
                .anyMatch(user -> user.getRole() != UserRole.ADHERENT);

        if (hasInvalidRole) {
            throw new RuntimeException("Seuls les adherents peuvent etre ajoutes comme candidats");
        }

        return new LinkedHashSet<>(users);
    }

    private Map<Long, Long> getVoteCounts(List<Election> elections) {
        Map<Long, Long> voteCounts = new HashMap<>();
        if (elections.isEmpty()) {
            return voteCounts;
        }

        List<ElectionVote> votes = findVotesForElections(elections);

        for (ElectionVote vote : votes) {
            Long electionId = vote.getElection().getId();
            voteCounts.put(electionId, voteCounts.getOrDefault(electionId, 0L) + 1L);
        }

        return voteCounts;
    }

    private Map<Long, Map<Long, Long>> getCandidateVoteCounts(List<Election> elections) {
        Map<Long, Map<Long, Long>> countsByElection = new HashMap<>();
        if (elections.isEmpty()) {
            return countsByElection;
        }

        List<ElectionVote> votes = findVotesForElections(elections);

        for (ElectionVote vote : votes) {
            Long electionId = vote.getElection().getId();
            Long candidateId = vote.getCandidate().getId();

            countsByElection.computeIfAbsent(electionId, ignored -> new HashMap<>());
            Map<Long, Long> candidateCounts = countsByElection.get(electionId);
            candidateCounts.put(candidateId, candidateCounts.getOrDefault(candidateId, 0L) + 1L);
        }

        return countsByElection;
    }

    private Map<Long, Boolean> getHasVotedMap(List<Election> elections, User user) {
        Map<Long, Boolean> votedStates = new HashMap<>();
        if (user == null || elections.isEmpty()) {
            return votedStates;
        }

        List<ElectionVote> votes = findVotesForElections(elections);

        for (ElectionVote vote : votes) {
            if (vote.getUser().getId().equals(user.getId())) {
                votedStates.put(vote.getElection().getId(), true);
            }
        }

        return votedStates;
    }

    private List<ElectionVote> findVotesForElections(List<Election> elections) {
        return electionVoteRepository.findByElectionIdIn(
                elections.stream().map(Election::getId).toList()
        );
    }

    private ElectionResponse mapToResponse(Election election, User authenticatedUser, Long explicitVoteCount, Boolean explicitHasVoted) {
        boolean eligible = authenticatedUser != null && authenticatedUser.getRole() == UserRole.ADHERENT;
        boolean hasVoted = explicitHasVoted != null
                ? explicitHasVoted
                : authenticatedUser != null && electionVoteRepository.existsByElectionIdAndUserId(election.getId(), authenticatedUser.getId());
        long voteCount = explicitVoteCount != null
                ? explicitVoteCount
                : electionVoteRepository.countByElectionId(election.getId());
        Map<Long, Long> candidateVoteCounts = getCandidateVoteCounts(List.of(election)).getOrDefault(election.getId(), new HashMap<>());
        LocalDate today = LocalDate.now();
        boolean withinPeriod = !today.isBefore(election.getStartDate()) && !today.isAfter(election.getEndDate());
        boolean canVote = Boolean.TRUE.equals(election.getActive()) && withinPeriod && eligible && !hasVoted;

        return new ElectionResponse(
                election.getId(),
                election.getTitle(),
                election.getDescription(),
                election.getStartDate(),
                election.getEndDate(),
                election.getActive(),
                Math.toIntExact(voteCount),
                eligible,
                hasVoted,
                canVote,
                election.getMembers()
                        .stream()
                        .map(member -> new ElectionMemberResponse(
                                member.getId(),
                                member.getMatricule(),
                                member.getEmail(),
                                Math.toIntExact(candidateVoteCounts.getOrDefault(member.getId(), 0L))
                        ))
                        .collect(Collectors.toList())
        );
    }
}

