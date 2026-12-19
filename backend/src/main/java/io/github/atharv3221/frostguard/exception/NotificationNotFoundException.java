package io.github.atharv3221.frostguard.exception;

public class NotificationNotFoundException extends RuntimeException {

  public NotificationNotFoundException(Long id) {
    super("Notification " + id + " was not found.");
  }
}
