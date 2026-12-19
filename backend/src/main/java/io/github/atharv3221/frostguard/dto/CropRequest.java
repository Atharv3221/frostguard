package io.github.atharv3221.frostguard.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

public record CropRequest(
    @NotBlank @Size(max = 50) String name,
    @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
    @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
    @Size(max = 150) String locationName,
    @NotNull @PastOrPresent LocalDate sowedDate) {

  public CropRequest {
    name = name == null ? null : name.trim();
    locationName = locationName == null || locationName.isBlank() ? null : locationName.trim();
  }
}
