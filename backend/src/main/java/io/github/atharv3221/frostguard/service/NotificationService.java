package io.github.atharv3221.frostguard.service;

import java.util.List;

import io.github.atharv3221.frostguard.dto.NotificationResponse;
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.exception.NotificationNotFoundException;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

  private final NotificationRepository notificationRepository;
  private final VoiceService voiceService;

  public NotificationService(NotificationRepository notificationRepository, VoiceService voiceService) {
    this.notificationRepository = notificationRepository;
    this.voiceService = voiceService;
  }

  @Transactional(readOnly = true)
  public List<NotificationResponse> notificationsFor(Long userId) {
    return notificationRepository.findByCropUserIdOrderByCreatedAtDesc(userId).stream()
        .map(NotificationResponse::from)
        .toList();
  }

  @Transactional(readOnly = true)
  public long unreadCountFor(Long userId) {
    return notificationRepository.countByCropUserIdAndReadFalse(userId);
  }

  /**
   * Marks one notification as read.
   *
   * @throws NotificationNotFoundException if the notification does not exist or does not belong to the user
   */
  @Transactional
  public NotificationResponse markRead(Long id, Long userId) {
    Notification notification = notificationRepository.findByIdAndCropUserId(id, userId)
        .orElseThrow(() -> new NotificationNotFoundException(id));
    notification.setRead(true);
    return NotificationResponse.from(notification);
  }

  /**
   * Returns a short-lived link to the voice clip of one of the user's notifications.
   *
   * @throws NotificationNotFoundException if the notification does not exist, does not belong
   *     to the user or has no audio
   */
  @Transactional(readOnly = true)
  public String audioUrlFor(Long id, Long userId) {
    String audioKey = notificationRepository.findByIdAndCropUserId(id, userId)
        .map(Notification::getAudioKey)
        .orElseThrow(() -> new NotificationNotFoundException(id));
    return voiceService.presignedAudioUrl(audioKey);
  }

  @Transactional
  public void markAllRead(Long userId) {
    notificationRepository.markAllReadByUserId(userId);
  }
}
