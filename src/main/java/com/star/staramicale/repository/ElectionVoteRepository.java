package com.star.staramicale.repository;

import com.star.staramicale.entity.ElectionVote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ElectionVoteRepository extends JpaRepository<ElectionVote, Long> {

    boolean existsByElectionIdAndUserId(Long electionId, Long userId);

    long countByElectionId(Long electionId);

    List<ElectionVote> findByElectionIdIn(Collection<Long> electionIds);

    void deleteByElectionId(Long electionId);
}

