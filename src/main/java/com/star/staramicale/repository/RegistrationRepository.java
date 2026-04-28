package com.star.staramicale.repository;

import com.star.staramicale.entity.Registration;
import com.star.staramicale.entity.RegistrationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    boolean existsByEventId(Long eventId);

    boolean existsByEventIdAndUserIdAndStatus(Long eventId, Long userId, RegistrationStatus status);

    boolean existsByEventIdAndUserIdAndStatusIn(Long eventId, Long userId, List<RegistrationStatus> statuses);

    List<Registration> findAllByOrderByRegisteredAtDesc();

    List<Registration> findByEventIdOrderByRegisteredAtDesc(Long eventId);

    List<Registration> findByUserIdOrderByRegisteredAtDesc(Long userId);

    Optional<Registration> findByIdAndUserId(Long id, Long userId);
}

