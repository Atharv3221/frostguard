package io.github.atharv3221.frostguard.exception;

public class DemoAccountReadOnlyException extends RuntimeException {

  public DemoAccountReadOnlyException() {
    super("The demo account is read-only. Its farm is kept on the device.");
  }
}
