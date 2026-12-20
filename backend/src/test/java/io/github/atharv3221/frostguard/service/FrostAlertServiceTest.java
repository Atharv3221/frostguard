package io.github.atharv3221.frostguard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import io.github.atharv3221.frostguard.client.OpenMeteoClient;
import io.github.atharv3221.frostguard.client.OpenMeteoResponse;
import io.github.atharv3221.frostguard.engine.Suggestion;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Language;
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.entity.Preferences;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.PreferencesRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import software.amazon.awssdk.services.polly.PollyClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.translate.TranslateClient;
import software.amazon.awssdk.services.translate.model.TranslateException;
import software.amazon.awssdk.services.translate.model.TranslateTextRequest;
import software.amazon.awssdk.services.translate.model.TranslateTextResponse;

@SpringBootTest
class FrostAlertServiceTest {

  @MockitoBean
  private OpenMeteoClient client;

  @MockitoBean
  private TranslateClient translateClient;

  @MockitoBean
  private PollyClient pollyClient;

  @MockitoBean
  private S3Client s3Client;

  @Autowired
  private FrostAlertService alertService;

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private CropRepository cropRepository;

  @Autowired
  private NotificationRepository notificationRepository;

  @Autowired
  private PreferencesRepository preferencesRepository;

  @Autowired
  private ScheduledTaskHolder scheduledTasks;

  @Autowired
  private Clock clock;

  @Test
  void frostNightCreatesOneNotificationPerCropPerDay() {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(1.0));
    User user = userRepository.save(new User("Frost Farmer", "frost@example.test", "hash"));
    Crop crop = cropRepository.save(
        new Crop(user, "potato", 32.0, 77.0, "Frost field", LocalDate.now(clock).minusWeeks(3)));

    alertService.runDailyCheck();
    alertService.runDailyCheck();

    List<Notification> notifications =
        notificationRepository.findByCropUserIdOrderByCreatedAtDesc(user.getId());
    assertEquals(1, notifications.size());
    Notification notification = notifications.getFirst();
    assertEquals(crop.getId(), notification.getCrop().getId());
    assertEquals("Frost likely tonight for your potato. Lowest 1.0°C around 5 AM.",
        notification.getMessage());
    assertEquals(Suggestion.REPEAT_IRRIGATION.getEnglish() + "\n"
        + Suggestion.COVER_YOUNG_PLANTS.getEnglish(), notification.getSuggestion());
    assertEquals(1, notificationRepository.countByCropUserIdAndReadFalse(user.getId()));
  }

  @Test
  void warmNightCreatesNoNotification() {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(9.0));
    User user = userRepository.save(new User("Warm Farmer", "warm@example.test", "hash"));
    cropRepository.save(
        new Crop(user, "potato", 12.0, 77.0, "Warm field", LocalDate.now(clock).minusWeeks(3)));

    alertService.runDailyCheck();

    assertEquals(0, notificationRepository.findByCropUserIdOrderByCreatedAtDesc(user.getId()).size());
  }

  @Test
  void alertIsTranslatedIntoTheUsersLanguage() {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(1.0));
    when(translateClient.translateText(any(TranslateTextRequest.class))).thenAnswer(call -> {
      TranslateTextRequest request = call.getArgument(0);
      return TranslateTextResponse.builder()
          .translatedText(request.targetLanguageCode() + ":" + request.text())
          .build();
    });
    User user = hindiSpeakingUser("hindi@example.test");
    cropRepository.save(
        new Crop(user, "potato", 33.0, 77.0, "Hindi field", LocalDate.now(clock).minusWeeks(3)));

    alertService.runDailyCheck();

    Notification notification =
        notificationRepository.findByCropUserIdOrderByCreatedAtDesc(user.getId()).getFirst();
    assertEquals("hi:Frost likely tonight for your potato. Lowest 1.0°C around 5 AM.",
        notification.getMessage());
    assertEquals("hi:" + Suggestion.REPEAT_IRRIGATION.getEnglish() + "\n"
        + Suggestion.COVER_YOUNG_PLANTS.getEnglish(), notification.getSuggestion());
    assertNull(notification.getAudioKey());
    verifyNoInteractions(pollyClient, s3Client);
  }

  @Test
  void failedTranslationKeepsTheEnglishAlert() {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(1.0));
    when(translateClient.translateText(any(TranslateTextRequest.class)))
        .thenThrow(TranslateException.builder().message("throttled").build());
    User user = hindiSpeakingUser("untranslated@example.test");
    cropRepository.save(
        new Crop(user, "potato", 34.0, 77.0, "English field", LocalDate.now(clock).minusWeeks(3)));

    alertService.runDailyCheck();

    Notification notification =
        notificationRepository.findByCropUserIdOrderByCreatedAtDesc(user.getId()).getFirst();
    assertEquals("Frost likely tonight for your potato. Lowest 1.0°C around 5 AM.",
        notification.getMessage());
    assertEquals(Suggestion.REPEAT_IRRIGATION.getEnglish() + "\n"
        + Suggestion.COVER_YOUNG_PLANTS.getEnglish(), notification.getSuggestion());
  }

  @Test
  void dailyCheckIsScheduledOnTheConfiguredCron() {
    boolean scheduled = false;
    for (ScheduledTask task : scheduledTasks.getScheduledTasks()) {
      if (task.getTask() instanceof CronTask cron
          && cron.getExpression().equals("0 30 14 * * *")
          && cron.getRunnable().toString().endsWith("FrostAlertService.runDailyCheck")) {
        scheduled = true;
      }
    }
    assertTrue(scheduled);
  }

  private User hindiSpeakingUser(String email) {
    User user = userRepository.save(new User("Hindi Farmer", email, "hash"));
    Preferences preferences = new Preferences(user);
    preferences.setLanguage(Language.HI);
    preferencesRepository.save(preferences);
    return user;
  }

  private OpenMeteoResponse forecast(double coldest) {
    List<String> time = new ArrayList<>();
    List<Double> temp = new ArrayList<>();
    List<Double> wind = new ArrayList<>();
    List<Double> cloud = new ArrayList<>();
    List<Double> humidity = new ArrayList<>();
    List<Double> soil = new ArrayList<>();
    LocalDateTime t = LocalDate.now(clock).minusDays(ForecastService.PAST_NIGHTS).atStartOfDay();
    LocalDateTime end = LocalDate.now(clock).plusDays(ForecastService.FUTURE_NIGHTS + 1).atStartOfDay();
    while (t.isBefore(end)) {
      time.add(t.toString());
      temp.add(t.getHour() == 5 ? coldest : coldest + 6);
      wind.add(1.0);
      cloud.add(5.0);
      humidity.add(80.0);
      soil.add(0.25);
      t = t.plusHours(1);
    }
    return new OpenMeteoResponse(new OpenMeteoResponse.Hourly(time, temp, wind, cloud, humidity, soil));
  }
}
