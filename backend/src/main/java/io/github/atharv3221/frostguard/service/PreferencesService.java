package io.github.atharv3221.frostguard.service;

import io.github.atharv3221.frostguard.dto.PreferencesRequest;
import io.github.atharv3221.frostguard.dto.PreferencesResponse;
import io.github.atharv3221.frostguard.entity.Preferences;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.exception.DemoAccountReadOnlyException;
import io.github.atharv3221.frostguard.repository.PreferencesRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PreferencesService {

  private final PreferencesRepository preferencesRepository;
  private final UserRepository userRepository;

  public PreferencesService(PreferencesRepository preferencesRepository, UserRepository userRepository) {
    this.preferencesRepository = preferencesRepository;
    this.userRepository = userRepository;
  }

  /**
   * Returns the user's preferences, creating the defaults if they are missing.
   *
   * @throws BadCredentialsException if the user no longer exists
   */
  @Transactional
  public PreferencesResponse preferencesFor(Long userId) {
    return PreferencesResponse.from(findOrCreate(userId));
  }

  /**
   * Creates or replaces the user's preferences. Fields left out are cleared,
   * except language, which is required.
   *
   * @throws BadCredentialsException if the user no longer exists
   * @throws DemoAccountReadOnlyException for the demo account, whose settings stay on the device
   */
  @Transactional
  public PreferencesResponse savePreferences(Long userId, PreferencesRequest request) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));
    if (user.isDemo()) {
      throw new DemoAccountReadOnlyException();
    }
    Preferences preferences = findOrCreate(userId);
    preferences.setLanguage(request.language());
    preferences.setLatitude(request.latitude());
    preferences.setLongitude(request.longitude());
    preferences.setLocationName(request.locationName());
    return PreferencesResponse.from(preferences);
  }

  // signup creates preferences, but accounts made before that may not have them
  private Preferences findOrCreate(Long userId) {
    return preferencesRepository.findByUserId(userId).orElseGet(() -> {
      User user = userRepository.findById(userId)
          .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));
      return preferencesRepository.save(new Preferences(user));
    });
  }
}
