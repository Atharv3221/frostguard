package io.github.atharv3221.frostguard.controller;

import java.util.List;
import java.util.Map;

import io.github.atharv3221.frostguard.dto.NotificationResponse;
import io.github.atharv3221.frostguard.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

  private final NotificationService notificationService;

  public NotificationController(NotificationService notificationService) {
    this.notificationService = notificationService;
  }

  @GetMapping
  public List<NotificationResponse> list(@AuthenticationPrincipal Jwt jwt) {
    return notificationService.notificationsFor(userIdOf(jwt));
  }

  @GetMapping("/unread-count")
  public Map<String, Long> unreadCount(@AuthenticationPrincipal Jwt jwt) {
    return Map.of("count", notificationService.unreadCountFor(userIdOf(jwt)));
  }

  @GetMapping("/{id}/audio")
  public Map<String, String> audio(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    return Map.of("url", notificationService.audioUrlFor(id, userIdOf(jwt)));
  }

  @PatchMapping("/{id}/read")
  public NotificationResponse markRead(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    return notificationService.markRead(id, userIdOf(jwt));
  }

  @PatchMapping("/read-all")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void markAllRead(@AuthenticationPrincipal Jwt jwt) {
    notificationService.markAllRead(userIdOf(jwt));
  }

  private Long userIdOf(Jwt jwt) {
    return Long.valueOf(jwt.getSubject());
  }
}
