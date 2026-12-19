package io.github.atharv3221.frostguard.dto;

import java.util.Locale;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SignupRequest(
    @NotBlank @Size(min = 1, max = 100) String name,
    @NotBlank @Email @Size(max = 150) String email,
    @NotNull @Size(min = 8, max = 72) String password) {

  public SignupRequest {
    name = name == null ? null : name.trim();
    email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
  }
}
