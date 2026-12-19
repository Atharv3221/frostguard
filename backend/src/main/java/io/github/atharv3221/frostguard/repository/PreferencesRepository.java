package io.github.atharv3221.frostguard.repository;

import java.util.Optional;

import io.github.atharv3221.frostguard.entity.Preferences;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PreferencesRepository extends JpaRepository<Preferences, Long> {

  Optional<Preferences> findByUserId(Long userId);
}
