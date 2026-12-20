package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;

import io.github.atharv3221.frostguard.dto.CropEvaluation;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Language;
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.exception.ForecastUnavailableException;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.PreferencesRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class FrostAlertService {

  private static final Logger log = LoggerFactory.getLogger(FrostAlertService.class);

  private final CropRepository cropRepository;
  private final NotificationRepository notificationRepository;
  private final PreferencesRepository preferencesRepository;
  private final CropEvaluationService evaluationService;
  private final TranslationService translationService;
  private final VoiceService voiceService;
  private final Clock clock;

  public FrostAlertService(
      CropRepository cropRepository,
      NotificationRepository notificationRepository,
      PreferencesRepository preferencesRepository,
      CropEvaluationService evaluationService,
      TranslationService translationService,
      VoiceService voiceService,
      Clock clock) {
    this.cropRepository = cropRepository;
    this.notificationRepository = notificationRepository;
    this.preferencesRepository = preferencesRepository;
    this.evaluationService = evaluationService;
    this.translationService = translationService;
    this.voiceService = voiceService;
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
        if (checkCrop(crop, startOfToday)) {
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

  private boolean checkCrop(Crop crop, Instant startOfToday) {
    // one alert per crop per day, even if the job runs twice
    if (notificationRepository.existsByCropAndCreatedAtAfter(crop, startOfToday)) {
      return false;
    }
    CropEvaluation evaluation = evaluationService.getCropEvaluation(crop);
    if (!evaluation.alert()) {
      return false;
    }

    Language language = preferencesRepository.findLanguageByUserId(crop.getUser().getId())
        .orElse(Language.EN);
    Notification notification = new Notification();
    notification.setCrop(crop);
    setText(notification, evaluation, language);
    notificationRepository.save(notification);
    attachAudio(notification, language);
    return true;
  }

  private void setText(Notification notification, CropEvaluation evaluation, Language language) {
    String message = evaluation.message();
    String suggestion = String.join("\n", evaluation.suggestions());
    try {
      notification.setMessage(translationService.translate(message, language));
      notification.setSuggestion(translationService.translate(suggestion, language));
    } catch (RuntimeException e) {
      log.warn("Could not translate alert for crop {} into {}, keeping English: {}",
          notification.getCrop().getId(), language, e.getMessage());
      notification.setMessage(message);
      notification.setSuggestion(suggestion);
    }
  }

  private void attachAudio(Notification notification, Language language) {
    String spokenText = notification.getMessage() + "\n" + notification.getSuggestion();
    try {
      voiceService.createNotificationAudio(notification.getId(), spokenText, language)
          .ifPresent(key -> {
            notification.setAudioKey(key);
            notificationRepository.save(notification);
          });
    } catch (RuntimeException e) {
      log.warn("Could not create audio for notification {}: {}",
          notification.getId(), e.getMessage());
    }
  }
}
