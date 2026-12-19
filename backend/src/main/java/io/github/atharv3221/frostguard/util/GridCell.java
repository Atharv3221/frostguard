package io.github.atharv3221.frostguard.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record GridCell(String id, double latitude, double longitude) {

  private static final BigDecimal STEP = new BigDecimal("0.05");

  public static GridCell of(double latitude, double longitude) {
    if (latitude < -90 || latitude > 90) {
      throw new IllegalArgumentException("latitude must be between -90 and 90");
    }
    if (longitude < -180 || longitude > 180) {
      throw new IllegalArgumentException("longitude must be between -180 and 180");
    }

    BigDecimal lat = snap(latitude);
    BigDecimal lon = snap(longitude);

    return new GridCell(lat.toPlainString() + "_" + lon.toPlainString(),
        lat.doubleValue(), lon.doubleValue());
  }

  private static BigDecimal snap(double value) {
    return BigDecimal.valueOf(value)
        .divide(STEP, 0, RoundingMode.HALF_UP)
        .multiply(STEP)
        .setScale(2, RoundingMode.HALF_UP);
  }
}
