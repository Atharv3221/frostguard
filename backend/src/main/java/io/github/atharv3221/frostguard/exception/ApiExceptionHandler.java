package io.github.atharv3221.frostguard.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

  @ExceptionHandler(ForecastUnavailableException.class)
  public ProblemDetail forecastUnavailable(ForecastUnavailableException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
        "Weather forecast is not available right now. Please try again in a few minutes.");
  }

  @ExceptionHandler(NotificationNotFoundException.class)
  public ProblemDetail notificationNotFound(NotificationNotFoundException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
  }

  @ExceptionHandler(EmailAlreadyRegisteredException.class)
  public ProblemDetail emailAlreadyRegistered(EmailAlreadyRegisteredException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
  }

  @ExceptionHandler(BadCredentialsException.class)
  public ProblemDetail badCredentials(BadCredentialsException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, e.getMessage());
  }

  @ExceptionHandler(AuthenticationException.class)
  public ProblemDetail unauthenticated(AuthenticationException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED,
        "Authentication is required. Please log in again.");
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ProblemDetail invalidRequest(MethodArgumentNotValidException e) {
    Map<String, String> errors = new LinkedHashMap<>();
    for (FieldError fieldError : e.getBindingResult().getFieldErrors()) {
      errors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
    }
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
        "Some fields are invalid.");
    problem.setProperty("errors", errors);
    return problem;
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ProblemDetail badRequest(IllegalArgumentException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
  }
}
