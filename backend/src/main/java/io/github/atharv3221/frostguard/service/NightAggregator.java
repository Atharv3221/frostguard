package io.github.atharv3221.frostguard.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import io.github.atharv3221.frostguard.client.OpenMeteoResponse;
import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.dto.NightKind;

public final class NightAggregator {

  static final int EVENING_HOUR = 18;
  static final int MORNING_HOUR = 8;

  static final int MIN_HOURS = 10;

  private NightAggregator() {
  }

  public static List<NightForecast> aggregate(
      OpenMeteoResponse.Hourly hourly, LocalDate today, int pastNights, int futureNights) {
    List<LocalDateTime> times = new ArrayList<>();
    for (String t : hourly.time()) {
      times.add(LocalDateTime.parse(t));
    }

    List<NightForecast> nights = new ArrayList<>();
    for (LocalDate date = today.minusDays(pastNights);
         date.isBefore(today.plusDays(futureNights));
         date = date.plusDays(1)) {
      NightForecast night = summarise(hourly, times, date, kindOf(date, today));
      if (night != null) {
        nights.add(night);
      }
    }
    return nights;
  }

  private static NightForecast summarise(
      OpenMeteoResponse.Hourly hourly, List<LocalDateTime> times, LocalDate date, NightKind kind) {
    LocalDateTime start = date.atTime(EVENING_HOUR, 0);
    LocalDateTime end = date.plusDays(1).atTime(MORNING_HOUR, 0);

    Double minTemp = null;
    LocalDateTime coldestAt = null;
    int tempHours = 0;
    Average wind = new Average();
    Average cloud = new Average();
    Average humidity = new Average();
    Average soil = new Average();

    for (int i = 0; i < times.size(); i++) {
      LocalDateTime t = times.get(i);
      if (t.isBefore(start) || !t.isBefore(end)) {
        continue;
      }
      Double temp = valueAt(hourly.temperature(), i);
      if (temp != null) {
        tempHours++;
        if (minTemp == null || temp < minTemp) {
          minTemp = temp;
          coldestAt = t;
        }
      }
      wind.add(valueAt(hourly.windSpeed(), i));
      cloud.add(valueAt(hourly.cloudCover(), i));
      humidity.add(valueAt(hourly.humidity(), i));
      soil.add(valueAt(hourly.soilMoisture(), i));
    }

    if (tempHours < MIN_HOURS) {
      return null;
    }
    return new NightForecast(date, kind, minTemp, coldestAt,
        wind.result(1), cloud.result(0), humidity.result(0), soil.result(3));
  }

  private static NightKind kindOf(LocalDate date, LocalDate today) {
    if (date.isBefore(today)) {
      return NightKind.PAST;
    }
    if (date.isEqual(today)) {
      return NightKind.TONIGHT;
    }
    return NightKind.FORECAST;
  }

  private static Double valueAt(List<Double> values, int index) {
    if (values == null || index >= values.size()) {
      return null;
    }
    return values.get(index);
  }

  private static final class Average {
    private double sum;
    private int count;

    void add(Double value) {
      if (value != null) {
        sum += value;
        count++;
      }
    }

    Double result(int decimals) {
      if (count == 0) {
        return null;
      }
      double scale = Math.pow(10, decimals);
      return Math.round(sum / count * scale) / scale;
    }
  }
}
