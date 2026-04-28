package com.star.staramicale.repository;

import com.star.staramicale.entity.VoteSondage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface VoteSondageRepository extends JpaRepository<VoteSondage, Long> {

    Optional<VoteSondage> findBySondageIdAndUserId(Long sondageId, Long userId);

    List<VoteSondage> findBySondageIdIn(Collection<Long> sondageIds);

    List<VoteSondage> findBySondageId(Long sondageId);
}

