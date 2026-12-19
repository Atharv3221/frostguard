package io.github.atharv3221.frostguard.engine;

// Fixed catalogue of advice in English. Translate each one once (Amazon Translate +
// a native speaker check) and make its voice clip once (Polly), then reuse.
// Based on IMD cold wave / ground frost dos and don'ts and district agromet advisories.
public enum Suggestion {
  LIGHT_IRRIGATION(
      "Give the field a light irrigation this evening. Wet soil keeps the field warmer at night."),
  REPEAT_IRRIGATION(
      "More cold nights are coming. Give a light irrigation every evening while the cold lasts."),
  IRRIGATE_DRY_SOIL(
      "The soil is dry, and dry soil loses heat fast. Irrigate lightly this evening before dark."),
  COVER_YOUNG_PLANTS(
      "Cover young plants and nursery beds with straw, polythene or gunny bags before dark."),
  SECURE_COVERS(
      "It will be windy tonight. Tie down any covers so they stay on the plants."),
  NO_SPRAY_IN_WIND(
      "Do not spray anything tonight. The wind will blow it away from the crop."),
  ASK_KVK_ABOUT_SPRAY(
      "Your crop is flowering. Ask your local KVK about a frost-protection spray before the next cold night."),
  KEEP_WATER_READY(
      "Frost is possible. Keep water ready for a light irrigation and check again tomorrow afternoon."),
  CHECK_POTATO_BLIGHT(
      "Cold, damp weather can bring blight. Check potato leaves for dark spots.");

  private final String english;

  Suggestion(String english) {
    this.english = english;
  }

  public String getEnglish() {
    return english;
  }
}
