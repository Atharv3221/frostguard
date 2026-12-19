package io.github.atharv3221.frostguard.dto;

import java.time.Instant;
import java.util.List;

// fromCache: served without calling Open-Meteo
// stale: Open-Meteo failed, so this is an older cached copy
public record ForecastResult(
    String cellId,
    Instant fetchedAt,
    boolean fromCache,
    boolean stale,
    List<NightForecast> nights) {
}
