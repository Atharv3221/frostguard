package io.github.atharv3221.frostguard.controller;

import io.github.atharv3221.frostguard.dto.PreferencesRequest;
import io.github.atharv3221.frostguard.dto.PreferencesResponse;
import io.github.atharv3221.frostguard.service.PreferencesService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/preferences")
public class PreferencesController {

  private final PreferencesService preferencesService;

  public PreferencesController(PreferencesService preferencesService) {
    this.preferencesService = preferencesService;
  }

  @GetMapping
  public PreferencesResponse get(@AuthenticationPrincipal Jwt jwt) {
    return preferencesService.preferencesFor(Long.valueOf(jwt.getSubject()));
  }

  // creates the preferences if missing, otherwise replaces them
  @PutMapping
  public PreferencesResponse save(@Valid @RequestBody PreferencesRequest request,
      @AuthenticationPrincipal Jwt jwt) {
    return preferencesService.savePreferences(Long.valueOf(jwt.getSubject()), request);
  }
}
