package io.github.atharv3221.frostguard.exception;

public class VoiceUnavailableException extends RuntimeException {

  public VoiceUnavailableException() {
    super("Voice is not available on this server.");
  }
}
