package io.github.atharv3221.frostguard.engine;

import java.util.List;
import java.util.Set;

import io.github.atharv3221.frostguard.dto.NightForecast;

// What the engine decided for one crop tonight.
// night is null when there was no forecast for tonight.
public record FrostAssessment(
    RiskLevel level,
    FrostSituation situation,
    Set<Modifier> modifiers,
    CropStage stage,
    List<Suggestion> suggestions,
    NightForecast night) {

  public boolean shouldNotify() {
    return level == RiskLevel.ALERT || level == RiskLevel.WATCH;
  }
}
