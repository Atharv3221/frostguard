package io.github.atharv3221.frostguard.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import io.github.atharv3221.frostguard.engine.CropStage;
import io.github.atharv3221.frostguard.engine.FrostSituation;
import io.github.atharv3221.frostguard.engine.Modifier;
import io.github.atharv3221.frostguard.engine.RiskLevel;

// The live frost evaluation of one crop for tonight. Nothing is saved.
// cropId is null for a crop that is not stored (such as one of the demo farm's crops).
// tonight is null when the forecast has no data for tonight.
public record CropEvaluation(
    Long cropId,
    String name,
    Double latitude,
    Double longitude,
    LocalDate sowedDate,
    long weeksSinceSowing,
    CropStage stage,
    RiskLevel level,
    FrostSituation situation,
    Set<Modifier> modifiers,
    boolean alert,
    String message,
    List<String> suggestions,
    NightForecast tonight) {
}
