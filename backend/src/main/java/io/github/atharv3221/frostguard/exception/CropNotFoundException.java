package io.github.atharv3221.frostguard.exception;

public class CropNotFoundException extends RuntimeException {

  public CropNotFoundException(Long id) {
    super("Crop " + id + " was not found.");
  }
}
