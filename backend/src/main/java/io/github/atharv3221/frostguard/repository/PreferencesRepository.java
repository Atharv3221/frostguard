package io.github.atharv3221.frostguard.repository;

import java.util.Optional;

import io.github.atharv3221.frostguard.entity.Language;
import io.github.atharv3221.frostguard.entity.Preferences;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PreferencesRepository extends JpaRepository<Preferences, Long> {

  Optional<Preferences> findByUserId(Long userId);

  @Query("select p.language from Preferences p where p.user.id = :userId")
  Optional<Language> findLanguageByUserId(@Param("userId") Long userId);
}
