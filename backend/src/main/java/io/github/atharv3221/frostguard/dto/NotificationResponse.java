package io.github.atharv3221.frostguard.dto;

import java.time.Instant;

import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Notification;

public record NotificationResponse(
    Long id,
    Long cropId,
    String cropName,
    String message,
    String suggestion,
    String audioKey,
    boolean read,
    Instant createdAt) {

  public static NotificationResponse from(Notification notification) {
    Crop crop = notification.getCrop();
    return new NotificationResponse(
        notification.getId(),
        crop.getId(),
        crop.getName(),
        notification.getMessage(),
        notification.getSuggestion(),
        notification.getAudioKey(),
        notification.isRead(),
        notification.getCreatedAt());
  }
}
