package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import io.github.atharv3221.frostguard.client.OpenMeteoClient;
import io.github.atharv3221.frostguard.client.OpenMeteoResponse;
import io.github.atharv3221.frostguard.dto.ForecastResult;
import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.dto.NightKind;
import io.github.atharv3221.frostguard.exception.ForecastUnavailableException;
import io.github.atharv3221.frostguard.util.GridCell;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class ForecastService {

  private static final Logger log = LoggerFactory.getLogger(ForecastService.class);

  static final int PAST_NIGHTS = 7;
  // tonight + 2 more nights
  static final int FUTURE_NIGHTS = 3;

  private final OpenMeteoClient client;
  private final Clock clock;
  private final Duration cacheTtl;
  private final Map<String, CachedForecast> cache = new ConcurrentHashMap<>();

  private record CachedForecast(List<NightForecast> nights, LocalDate builtFor, Instant fetchedAt) {
  }

  public ForecastService(
      OpenMeteoClient client,
      Clock clock,
      @Value("${frostguard.forecast.cache-hours:4}") long cacheHours) {
    this.client = client;
    this.clock = clock;
    this.cacheTtl = Duration.ofHours(cacheHours);
  }

  public ForecastResult forecastFor(double latitude, double longitude) {
    GridCell cell = GridCell.of(latitude, longitude);
    Instant now = clock.instant();
    LocalDate today = LocalDate.now(clock);

    CachedForecast cached = cache.get(cell.id());

    boolean cachedToday = cached != null && cached.builtFor().isEqual(today);
    if (cachedToday && cached.fetchedAt().plus(cacheTtl).isAfter(now)) {
      return new ForecastResult(cell.id(), cached.fetchedAt(), true, false, cached.nights());
    }

    try {
      OpenMeteoResponse response =
          client.fetch(cell.latitude(), cell.longitude(), PAST_NIGHTS, FUTURE_NIGHTS + 1);
      List<NightForecast> nights =
          NightAggregator.aggregate(response.hourly(), today, PAST_NIGHTS, FUTURE_NIGHTS);
      cache.put(cell.id(), new CachedForecast(nights, today, now));
      return new ForecastResult(cell.id(), now, false, false, nights);
    } catch (ForecastUnavailableException e) {
      if (cachedToday) {
        log.warn("Open-Meteo failed for cell {}, serving cached copy: {}", cell.id(), e.getMessage());
        return new ForecastResult(cell.id(), cached.fetchedAt(), true, true, cached.nights());
      }
      throw e;
    }
  }

  public Optional<NightForecast> tonight(double latitude, double longitude) {
    for (NightForecast night : forecastFor(latitude, longitude).nights()) {
      if (night.kind() == NightKind.TONIGHT) {
        return Optional.of(night);
      }
    }
    return Optional.empty();
  }
}
