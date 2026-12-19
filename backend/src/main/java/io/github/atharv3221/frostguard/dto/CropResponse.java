package io.github.atharv3221.frostguard.dto;

import java.time.LocalDate;

import io.github.atharv3221.frostguard.engine.CropCalendar;
import io.github.atharv3221.frostguard.engine.CropStage;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.CropStatus;

public record CropResponse(
    Long id,
    String name,
    Double latitude,
    Double longitude,
    String locationName,
    LocalDate sowedDate,
    long weeksSinceSowing,
    CropStage stage,
    CropStatus status) {

  public static CropResponse from(Crop crop, LocalDate today) {
    long weeks = crop.weeksSinceSowing(today);
    return new CropResponse(
        crop.getId(),
        crop.getName(),
        crop.getLatitude(),
        crop.getLongitude(),
        crop.getLocationName(),
        crop.getSowedDate(),
        weeks,
        CropCalendar.stageOf(crop.getName(), weeks),
        crop.getStatus());
  }
}
