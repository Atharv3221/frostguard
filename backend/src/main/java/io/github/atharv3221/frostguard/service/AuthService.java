package io.github.atharv3221.frostguard.service;

import io.github.atharv3221.frostguard.dto.AuthResponse;
import io.github.atharv3221.frostguard.dto.CurrentUserResponse;
import io.github.atharv3221.frostguard.dto.LoginRequest;
import io.github.atharv3221.frostguard.dto.SignupRequest;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Preferences;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.exception.EmailAlreadyRegisteredException;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.PreferencesRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

  private static final String INVALID_CREDENTIALS = "Invalid email or password.";

  private final UserRepository userRepository;
  private final PreferencesRepository preferencesRepository;
  private final CropRepository cropRepository;
  private final NotificationRepository notificationRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtTokenService jwtTokenService;

  public AuthService(
      UserRepository userRepository,
      PreferencesRepository preferencesRepository,
      CropRepository cropRepository,
      NotificationRepository notificationRepository,
      PasswordEncoder passwordEncoder,
      JwtTokenService jwtTokenService) {
    this.userRepository = userRepository;
    this.preferencesRepository = preferencesRepository;
    this.cropRepository = cropRepository;
    this.notificationRepository = notificationRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtTokenService = jwtTokenService;
  }

  /**
   * Registers a new user with default preferences and returns a token for them.
   *
   * @throws EmailAlreadyRegisteredException if the email is already in use
   */
  @Transactional
  public AuthResponse signup(SignupRequest request) {
    if (userRepository.existsByEmail(request.email())) {
      throw new EmailAlreadyRegisteredException();
    }
    User user = createUser(request.name(), request.email(), request.password());
    return responseFor(user);
  }

  /**
   * Checks the credentials and returns a token.
   *
   * @throws BadCredentialsException if the email is unknown or the password does not match
   */
  @Transactional(readOnly = true)
  public AuthResponse login(LoginRequest request) {
    User user = userRepository.findByEmail(request.email())
        .filter(found -> passwordEncoder.matches(request.password(), found.getPassword()))
        .orElseThrow(() -> new BadCredentialsException(INVALID_CREDENTIALS));
    return responseFor(user);
  }

  @Transactional(readOnly = true)
  public AuthResponse demoLogin() {
    User demoUser = userRepository.findByEmail(User.DEMO_EMAIL)
        .orElseThrow(() -> new IllegalStateException("Demo user is missing; it is created by data.sql."));
    return responseFor(demoUser);
  }

  /**
   * Returns the user the token was issued for.
   *
   * @throws BadCredentialsException if that user no longer exists
   */
  @Transactional(readOnly = true)
  public CurrentUserResponse currentUser(Long userId) {
    return userRepository.findById(userId)
        .map(CurrentUserResponse::from)
        .orElseThrow(() -> new BadCredentialsException(INVALID_CREDENTIALS));
  }

  // The demo user itself comes from data.sql. Earlier versions saved the demo farm
  // in the database; remove the crops and alerts they left behind.
  @EventListener(ApplicationReadyEvent.class)
  @Transactional
  public void clearDemoFarm() {
    userRepository.findByEmail(User.DEMO_EMAIL).ifPresent(demoUser -> {
      for (Crop crop : cropRepository.findByUserIdOrderByIdAsc(demoUser.getId())) {
        notificationRepository.deleteByCrop(crop);
        cropRepository.delete(crop);
      }
    });
  }

  private User createUser(String name, String email, String rawPassword) {
    User user = new User(name, email, passwordEncoder.encode(rawPassword));
    try {
      userRepository.saveAndFlush(user);
    } catch (DataIntegrityViolationException e) {
      throw new EmailAlreadyRegisteredException();
    }
    preferencesRepository.save(new Preferences(user));
    return user;
  }

  private AuthResponse responseFor(User user) {
    return new AuthResponse(jwtTokenService.issueFor(user), user.getId(), user.getUsername());
  }

}
