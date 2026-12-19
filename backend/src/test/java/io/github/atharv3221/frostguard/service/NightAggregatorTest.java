package io.github.atharv3221.frostguard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import io.github.atharv3221.frostguard.client.OpenMeteoResponse;
import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.dto.NightKind;
import org.junit.jupiter.api.Test;

class NightAggregatorTest {

  private static final LocalDate TODAY = LocalDate.of(2026, 12, 18);

  @Test
  void buildsOneSummaryPerNightWithKinds() {
    OpenMeteoResponse.Hourly hourly = hourlyData(TODAY.minusDays(2), 5, 1.0);

    List<NightForecast> nights = NightAggregator.aggregate(hourly, TODAY, 2, 2);

    // 16th, 17th (past), 18th (tonight), 19th (forecast)
    assertEquals(4, nights.size());
    assertEquals(NightKind.PAST, nights.get(0).kind());
    assertEquals(NightKind.TONIGHT, nights.get(2).kind());
    assertEquals(NightKind.FORECAST, nights.get(3).kind());
  }

  @Test
  void findsColdestHourAcrossMidnight() {
    OpenMeteoResponse.Hourly hourly = hourlyData(TODAY, 2, 1.0);

    NightForecast tonight = NightAggregator.aggregate(hourly, TODAY, 0, 1).getFirst();

    // the data is coldest at 5 AM the next morning
    assertEquals(1.0, tonight.minTempC());
    assertEquals(LocalDateTime.of(2026, 12, 19, 5, 0), tonight.coldestAt());
    assertEquals(1.5, tonight.avgWindMs());
  }

  @Test
  void skipsNightsWithMissingData() {
    // data ends at midnight, so tonight only has 6 of 14 hours
    OpenMeteoResponse.Hourly hourly = hourlyData(TODAY, 1, 1.0);

    List<NightForecast> nights = NightAggregator.aggregate(hourly, TODAY, 0, 1);

    assertEquals(0, nights.size());
  }

  @Test
  void averageIsNullWhenFieldMissing() {
    OpenMeteoResponse.Hourly full = hourlyData(TODAY, 2, 1.0);
    OpenMeteoResponse.Hourly noSoil = new OpenMeteoResponse.Hourly(
        full.time(), full.temperature(), full.windSpeed(), full.cloudCover(), full.humidity(), null);

    NightForecast tonight = NightAggregator.aggregate(noSoil, TODAY, 0, 1).get(0);

    assertNull(tonight.avgSoilMoisture());
  }

  // Hourly data for `days` days from `start`. Temperature dips to `coldest` at 5 AM.
  private static OpenMeteoResponse.Hourly hourlyData(LocalDate start, int days, double coldest) {
    List<String> time = new ArrayList<>();
    List<Double> temp = new ArrayList<>();
    List<Double> wind = new ArrayList<>();
    List<Double> cloud = new ArrayList<>();
    List<Double> humidity = new ArrayList<>();
    List<Double> soil = new ArrayList<>();
    LocalDateTime t = start.atStartOfDay();
    for (int i = 0; i < days * 24; i++) {
      time.add(t.toString());
      temp.add(t.getHour() == 5 ? coldest : 6.0);
      wind.add(1.5);
      cloud.add(10.0);
      humidity.add(80.0);
      soil.add(0.25);
      t = t.plusHours(1);
    }
    return new OpenMeteoResponse.Hourly(time, temp, wind, cloud, humidity, soil);
  }
}
