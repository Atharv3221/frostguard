package io.github.atharv3221.frostguard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.dto.NightKind;
import io.github.atharv3221.frostguard.engine.CropStage;
import io.github.atharv3221.frostguard.engine.FrostAssessment;
import io.github.atharv3221.frostguard.engine.FrostRiskEngine;
import io.github.atharv3221.frostguard.engine.FrostSituation;
import io.github.atharv3221.frostguard.engine.Modifier;
import io.github.atharv3221.frostguard.engine.RiskLevel;
import io.github.atharv3221.frostguard.engine.Suggestion;
import org.junit.jupiter.api.Test;

class FrostRiskEngineTest {

  private final FrostRiskEngine engine = new FrostRiskEngine();
  private static final LocalDate TODAY = LocalDate.of(2026, 12, 18);

  @Test
  void clearCalmFrostOnSeedlingPotato() {
    List<NightForecast> nights = List.of(tonight(1.5, 1.0, 5.0, 80.0, 0.30), next(8.0));

    FrostAssessment a = engine.assess(nights, "potato", 3);

    assertEquals(RiskLevel.ALERT, a.level());
    assertEquals(FrostSituation.CLEAR_NIGHT_FROST, a.situation());
    assertEquals(CropStage.SEEDLING, a.stage());
    assertEquals(List.of(Suggestion.LIGHT_IRRIGATION, Suggestion.COVER_YOUNG_PLANTS), a.suggestions());
    assertTrue(a.shouldNotify());
  }

  @Test
  void threeDegreesIsAlertOnlyWhenClearAndCalm() {
    FrostAssessment clearCalm = engine.assess(List.of(tonight(3.0, 1.0, 5.0, 80.0, 0.3)), "potato", 8);
    FrostAssessment cloudy = engine.assess(List.of(tonight(3.0, 1.0, 60.0, 80.0, 0.3)), "potato", 8);

    assertEquals(FrostSituation.CLEAR_NIGHT_FROST, clearCalm.situation());
    assertEquals(FrostSituation.FROST_WATCH, cloudy.situation());
    assertEquals(List.of(Suggestion.KEEP_WATER_READY), cloudy.suggestions());
  }

  @Test
  void windyColdWaveSaysDoNotSpray() {
    FrostAssessment a = engine.assess(List.of(tonight(1.0, 4.5, 10.0, 70.0, 0.3)), "mustard", 9);

    assertEquals(FrostSituation.WINDY_COLD_WAVE, a.situation());
    assertEquals(CropStage.FLOWERING, a.stage());
    assertEquals(List.of(Suggestion.LIGHT_IRRIGATION, Suggestion.NO_SPRAY_IN_WIND), a.suggestions());
  }

  @Test
  void coldSpellAndDrySoilChangeTheIrrigationAdvice() {
    List<NightForecast> spell = List.of(tonight(1.0, 1.0, 5.0, 80.0, 0.30), next(2.5));
    List<NightForecast> dry = List.of(tonight(1.0, 1.0, 5.0, 80.0, 0.10), next(2.5));

    FrostAssessment a = engine.assess(spell, "mustard", 9);
    FrostAssessment b = engine.assess(dry, "mustard", 9);

    assertTrue(a.modifiers().contains(Modifier.COLD_SPELL));
    assertEquals(Suggestion.REPEAT_IRRIGATION, a.suggestions().get(0));
    assertEquals(Suggestion.ASK_KVK_ABOUT_SPRAY, a.suggestions().get(1));
    assertEquals(Suggestion.IRRIGATE_DRY_SOIL, b.suggestions().getFirst());
  }

  @Test
  void noAlertWhenCropIsNotAtASensitiveStage() {
    // wheat at week 6 handles frost well
    FrostAssessment a = engine.assess(List.of(tonight(0.5, 1.0, 5.0, 80.0, 0.3)), "wheat", 6);

    assertEquals(RiskLevel.NONE, a.level());
    assertEquals(CropStage.NOT_SENSITIVE, a.stage());
    assertFalse(a.shouldNotify());
  }

  @Test
  void warmNightIsNone() {
    FrostAssessment a = engine.assess(List.of(tonight(8.3, 2.2, 21.0, 83.0, 0.33)), "potato", 6);

    assertEquals(RiskLevel.NONE, a.level());
    assertTrue(a.suggestions().isEmpty());
  }

  @Test
  void foggyColdOnlyMattersForPotato() {
    NightForecast foggy = tonight(5.0, 1.0, 90.0, 95.0, 0.3);

    FrostAssessment potato = engine.assess(List.of(foggy), "potato", 8);
    FrostAssessment mustard = engine.assess(List.of(foggy), "mustard", 8);

    assertEquals(RiskLevel.INFO, potato.level());
    assertEquals(List.of(Suggestion.CHECK_POTATO_BLIGHT), potato.suggestions());
    assertEquals(RiskLevel.NONE, mustard.level());
  }

  @Test
  void missingWindOrCloudDoesNotCrash() {
    FrostAssessment a = engine.assess(List.of(tonight(3.0, null, null, null, null)), "potato", 8);

    // without wind/cloud we cannot call it clear and calm, so it stays a watch
    assertEquals(FrostSituation.FROST_WATCH, a.situation());
  }

  private static NightForecast tonight(double min, Double wind, Double cloud, Double humidity, Double soil) {
    return new NightForecast(TODAY, NightKind.TONIGHT, min, TODAY.plusDays(1).atTime(5, 0),
        wind, cloud, humidity, soil);
  }

  private static NightForecast next(double min) {
    return new NightForecast(TODAY.plusDays(1), NightKind.FORECAST, min, TODAY.plusDays(2).atTime(5, 0),
        1.0, 5.0, 80.0, 0.3);
  }
}
