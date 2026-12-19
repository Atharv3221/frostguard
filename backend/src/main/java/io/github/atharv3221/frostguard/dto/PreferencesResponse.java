package io.github.atharv3221.frostguard.dto;

import io.github.atharv3221.frostguard.entity.Language;
import io.github.atharv3221.frostguard.entity.Preferences;

public record PreferencesResponse(
    Language language,
    Double latitude,
    Double longitude,
    String locationName) {

  public static PreferencesResponse from(Preferences preferences) {
    return new PreferencesResponse(
        preferences.getLanguage(),
        preferences.getLatitude(),
        preferences.getLongitude(),
        preferences.getLocationName());
  }
}
