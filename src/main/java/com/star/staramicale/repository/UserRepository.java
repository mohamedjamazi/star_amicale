package com.star.staramicale.repository;

import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByMatricule(String matricule);

    Optional<User> findByEmail(String email);

    List<User> findByRoleIn(Collection<UserRole> roles);
}

