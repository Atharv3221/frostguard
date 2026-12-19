package io.github.atharv3221.frostguard.dto;

import io.github.atharv3221.frostguard.entity.Language;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// latitude and longitude are optional, but must be given together
public record PreferencesRequest(
    @NotNull Language language,
    @DecimalMin("-90") @DecimalMax("90") Double latitude,
    @DecimalMin("-180") @DecimalMax("180") Double longitude,
    @Size(max = 150) String locationName) {

  public PreferencesRequest {
    locationName = locationName == null || locationName.isBlank() ? null : locationName.trim();
  }

  @AssertTrue(message = "latitude and longitude must be given together")
  public boolean isLocationComplete() {
    return (latitude == null) == (longitude == null);
  }
}
