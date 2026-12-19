package io.github.atharv3221.frostguard.service;

import java.security.SecureRandom;
import java.util.Base64;

import io.github.atharv3221.frostguard.dto.AuthResponse;
import io.github.atharv3221.frostguard.dto.CurrentUserResponse;
import io.github.atharv3221.frostguard.dto.LoginRequest;
import io.github.atharv3221.frostguard.dto.SignupRequest;
import io.github.atharv3221.frostguard.entity.Preferences;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.exception.EmailAlreadyRegisteredException;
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

  private static final String DEMO_EMAIL = "demo@frostguard.app";
  private static final String DEMO_NAME = "Demo Farmer";
  private static final String INVALID_CREDENTIALS = "Invalid email or password.";

  private final UserRepository userRepository;
  private final PreferencesRepository preferencesRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtTokenService jwtTokenService;
  private final SecureRandom secureRandom = new SecureRandom();

  public AuthService(
      UserRepository userRepository,
      PreferencesRepository preferencesRepository,
      PasswordEncoder passwordEncoder,
      JwtTokenService jwtTokenService) {
    this.userRepository = userRepository;
    this.preferencesRepository = preferencesRepository;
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
    User demoUser = userRepository.findByEmail(DEMO_EMAIL)
        .orElseThrow(() -> new IllegalStateException("Demo user is missing."));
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

  @EventListener(ApplicationReadyEvent.class)
  @Transactional
  public void createDemoUserIfMissing() {
    if (!userRepository.existsByEmail(DEMO_EMAIL)) {
      createUser(DEMO_NAME, DEMO_EMAIL, randomPassword());
    }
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

  private String randomPassword() {
    byte[] bytes = new byte[32];
    secureRandom.nextBytes(bytes);
    return Base64.getEncoder().encodeToString(bytes);
  }
}
