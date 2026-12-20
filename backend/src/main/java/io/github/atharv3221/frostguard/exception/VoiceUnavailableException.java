package io.github.atharv3221.frostguard.exception;

import io.github.atharv3221.frostguard.entity.Language;

public class VoiceUnavailableException extends RuntimeException {

  public VoiceUnavailableException(Language language) {
    super("No voice is available for " + language + ".");
  }
}
