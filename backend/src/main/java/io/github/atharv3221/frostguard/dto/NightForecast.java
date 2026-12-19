package io.github.atharv3221.frostguard.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record NightForecast(
    LocalDate date,
    NightKind kind,
    double minTempC,
    LocalDateTime coldestAt,
    Double avgWindMs,
    Double avgCloudPct,
    Double avgHumidityPct,
    Double avgSoilMoisture) {
}
