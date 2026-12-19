package io.github.atharv3221.frostguard.exception;

public class EmailAlreadyRegisteredException extends RuntimeException {

  public EmailAlreadyRegisteredException() {
    super("An account with this email already exists.");
  }
}
