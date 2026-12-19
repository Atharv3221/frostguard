package io.github.atharv3221.frostguard.entity;

public enum Language {
  EN("en"),
  HI("hi"),
  MR("mr"),
  GU("gu"),
  PA("pa");

  private final String code;

  Language(String code) {
    this.code = code;
  }

  public String getCode() {
    return code;
  }

}
