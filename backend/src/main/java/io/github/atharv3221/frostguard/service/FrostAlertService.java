package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.stream.Collectors;

import io.github.atharv3221.frostguard.dto.ForecastResult;
import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.engine.FrostAssessment;
import io.github.atharv3221.frostguard.engine.FrostRiskEngine;
import io.github.atharv3221.frostguard.engine.Suggestion;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.exception.ForecastUnavailableException;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class FrostAlertService {

  private static final Logger log = LoggerFactory.getLogger(FrostAlertService.class);
  private static final DateTimeFormatter HOUR = DateTimeFormatter.ofPattern("h a", Locale.ENGLISH);

  private final CropRepository cropRepository;
  private final NotificationRepository notificationRepository;
  private final ForecastService forecastService;
  private final FrostRiskEngine engine;
  private final Clock clock;

  public FrostAlertService(
      CropRepository cropRepository,
      NotificationRepository notificationRepository,
      ForecastService forecastService,
      FrostRiskEngine engine,
      Clock clock) {
    this.cropRepository = cropRepository;
    this.notificationRepository = notificationRepository;
    this.forecastService = forecastService;
    this.engine = engine;
    this.clock = clock;
  }

  @Scheduled(cron = "${frostguard.alert.cron}", zone = "${frostguard.timezone:Asia/Kolkata}")
  public void runDailyCheck() {
    LocalDate today = LocalDate.now(clock);
    Instant startOfToday = today.atStartOfDay(clock.getZone()).toInstant();
    int created = 0;
    int failed = 0;

    // crops in the same 5 km cell share one forecast via ForecastService's cache
    for (Crop crop : cropRepository.findAll()) {
      try {
        if (checkCrop(crop, today, startOfToday)) {
          created++;
        }
      } catch (ForecastUnavailableException e) {
        failed++;
        log.warn("No forecast for crop {}: {}", crop.getId(), e.getMessage());
      }
    }
    log.info("Frost check for {} done: {} notifications, {} crops without forecast",
        today, created, failed);
  }

  private boolean checkCrop(Crop crop, LocalDate today, Instant startOfToday) {
    // one alert per crop per day, even if the job runs twice
    if (notificationRepository.existsByCropAndCreatedAtAfter(crop, startOfToday)) {
      return false;
    }
    ForecastResult forecast = forecastService.forecastFor(crop.getLatitude(), crop.getLongitude());
    FrostAssessment assessment =
        engine.assess(forecast.nights(), crop.getName(), crop.weeksSinceSowing(today));
    if (!assessment.shouldNotify()) {
      return false;
    }

    Notification notification = new Notification();
    notification.setCrop(crop);
    notification.setMessage(messageFor(crop.getName(), assessment));
    notification.setSuggestion(assessment.suggestions().stream()
        .map(Suggestion::getEnglish)
        .collect(Collectors.joining("\n")));
    notificationRepository.save(notification);
    return true;
  }

  private static String messageFor(String cropName, FrostAssessment assessment) {
    NightForecast night = assessment.night();
    String temp = String.format(Locale.ENGLISH, "%.1f°C", night.minTempC());
    String when = night.coldestAt().format(HOUR);

    return switch (assessment.situation()) {
      case CLEAR_NIGHT_FROST -> "Frost likely tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case WINDY_COLD_WAVE -> "Cold wave with wind tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case FROST_WATCH -> "Frost possible tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case FOGGY_COLD -> "Cold, foggy night ahead for your " + cropName
          + ". Lowest " + temp + ".";
      case NONE -> "No frost expected tonight for your " + cropName + ".";
    };
  }
}
