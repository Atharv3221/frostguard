package io.github.atharv3221.frostguard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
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
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
class FrostAlertServiceTest {

  @MockitoBean
  private OpenMeteoClient client;

  @Autowired
  private FrostAlertService alertService;

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private CropRepository cropRepository;

  @Autowired
  private NotificationRepository notificationRepository;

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
