package io.github.atharv3221.frostguard.exception;

public class ForecastUnavailableException extends RuntimeException {

  public ForecastUnavailableException(String message) {
    super(message);
  }

  public ForecastUnavailableException(String message, Throwable cause) {
    super(message, cause);
  }
}
