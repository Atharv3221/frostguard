package io.github.atharv3221.frostguard.controller;

import io.github.atharv3221.frostguard.dto.AuthResponse;
import io.github.atharv3221.frostguard.dto.CurrentUserResponse;
import io.github.atharv3221.frostguard.dto.LoginRequest;
import io.github.atharv3221.frostguard.dto.SignupRequest;
import io.github.atharv3221.frostguard.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @PostMapping("/signup")
  @ResponseStatus(HttpStatus.CREATED)
  public AuthResponse signup(@Valid @RequestBody SignupRequest request) {
    return authService.signup(request);
  }

  @PostMapping("/login")
  public AuthResponse login(@Valid @RequestBody LoginRequest request) {
    return authService.login(request);
  }

  @PostMapping("/demo")
  public AuthResponse demo() {
    return authService.demoLogin();
  }

  @GetMapping("/me")
  public CurrentUserResponse me(@AuthenticationPrincipal Jwt jwt) {
    return authService.currentUser(Long.valueOf(jwt.getSubject()));
  }
}
