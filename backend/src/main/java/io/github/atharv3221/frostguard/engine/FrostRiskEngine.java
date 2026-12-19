package io.github.atharv3221.frostguard.engine;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.dto.NightKind;
import org.springframework.stereotype.Component;

@Component
public class FrostRiskEngine {

  static final double HIGH_FROST_C = 2.0;
  static final double FROST_C = 4.0;
  static final double FOG_MAX_C = 6.0;
  static final double CALM_WIND_MS = 2.0;
  static final double WINDY_MS = 3.0;
  static final double CLEAR_CLOUD_PCT = 20.0;
  static final double FOG_CLOUD_PCT = 70.0;
  static final double FOG_HUMIDITY_PCT = 90.0;
  // volumetric soil moisture (m3/m3) in the top 1 cm; below these counts as dry
  static final double DRY_SOIL = 0.15;

  public FrostAssessment assess(List<NightForecast> nights, String cropName, long weeksSinceSowing) {
    CropStage stage = CropCalendar.stageOf(cropName, weeksSinceSowing);
    NightForecast tonight = findTonight(nights);
    if (tonight == null) {
      return none(stage, null);
    }

    FrostSituation situation = situationOf(tonight);
    RiskLevel level = levelOf(situation);
    if (stage == CropStage.NOT_SENSITIVE && level != RiskLevel.NONE) {
      // the weather is cold, but this crop is not at a stage frost can hurt
      return none(stage, tonight);
    }

    Set<Modifier> modifiers = EnumSet.noneOf(Modifier.class);
    if (level == RiskLevel.ALERT || level == RiskLevel.WATCH) {
      if (countRiskyNights(nights) >= 2) {
        modifiers.add(Modifier.COLD_SPELL);
      }
      if (tonight.avgSoilMoisture() != null && tonight.avgSoilMoisture() < DRY_SOIL) {
        modifiers.add(Modifier.DRY_SOIL);
      }
    }

    List<Suggestion> suggestions = pickSuggestions(situation, modifiers, stage, cropName);
    if (situation == FrostSituation.FOGGY_COLD && suggestions.isEmpty()) {
      // foggy-cold advice only exists for potato; nothing to say for other crops
      return none(stage, tonight);
    }
    return new FrostAssessment(level, situation, modifiers, stage, suggestions, tonight);
  }

  FrostSituation situationOf(NightForecast night) {
    double min = night.minTempC();
    Double wind = night.avgWindMs();
    Double cloud = night.avgCloudPct();
    Double humidity = night.avgHumidityPct();

    boolean windy = wind != null && wind >= WINDY_MS;
    boolean calm = wind != null && wind < CALM_WIND_MS;
    boolean clear = cloud != null && cloud < CLEAR_CLOUD_PCT;

    if (min <= FROST_C && windy) {
      return FrostSituation.WINDY_COLD_WAVE;
    }
    if (min <= HIGH_FROST_C || (min <= FROST_C && clear && calm)) {
      return FrostSituation.CLEAR_NIGHT_FROST;
    }
    if (min <= FROST_C) {
      return FrostSituation.FROST_WATCH;
    }
    if (min <= FOG_MAX_C && cloud != null && cloud >= FOG_CLOUD_PCT
        && humidity != null && humidity >= FOG_HUMIDITY_PCT) {
      return FrostSituation.FOGGY_COLD;
    }
    return FrostSituation.NONE;
  }

  private static RiskLevel levelOf(FrostSituation situation) {
    return switch (situation) {
      case CLEAR_NIGHT_FROST, WINDY_COLD_WAVE -> RiskLevel.ALERT;
      case FROST_WATCH -> RiskLevel.WATCH;
      case FOGGY_COLD -> RiskLevel.INFO;
      default -> RiskLevel.NONE;
    };
  }

  private static List<Suggestion> pickSuggestions(
      FrostSituation situation, Set<Modifier> modifiers, CropStage stage, String cropName) {
    List<Suggestion> picked = new ArrayList<>();

    if (situation == FrostSituation.CLEAR_NIGHT_FROST || situation == FrostSituation.WINDY_COLD_WAVE) {
      // 1st: irrigation, worded for the conditions
      if (modifiers.contains(Modifier.DRY_SOIL)) {
        picked.add(Suggestion.IRRIGATE_DRY_SOIL);
      } else if (modifiers.contains(Modifier.COLD_SPELL)) {
        picked.add(Suggestion.REPEAT_IRRIGATION);
      } else {
        picked.add(Suggestion.LIGHT_IRRIGATION);
      }
      // 2nd: depends on wind and crop stage
      if (situation == FrostSituation.WINDY_COLD_WAVE) {
        if (stage == CropStage.SEEDLING) {
          picked.add(Suggestion.SECURE_COVERS);
        } else {
          picked.add(Suggestion.NO_SPRAY_IN_WIND);
        }
      } else if (stage == CropStage.SEEDLING) {
        picked.add(Suggestion.COVER_YOUNG_PLANTS);
      } else if (stage == CropStage.FLOWERING) {
        picked.add(Suggestion.ASK_KVK_ABOUT_SPRAY);
      }
    } else if (situation == FrostSituation.FROST_WATCH) {
      picked.add(Suggestion.KEEP_WATER_READY);
      if (stage == CropStage.SEEDLING) {
        picked.add(Suggestion.COVER_YOUNG_PLANTS);
      }
    } else if (situation == FrostSituation.FOGGY_COLD) {
      if (cropName != null && "potato".equals(cropName.trim().toLowerCase(Locale.ROOT))) {
        picked.add(Suggestion.CHECK_POTATO_BLIGHT);
      }
    }

    return List.copyOf(picked);
  }

  // tonight + coming nights at WATCH level or worse
  private int countRiskyNights(List<NightForecast> nights) {
    int count = 0;
    for (NightForecast night : nights) {
      if (night.kind() == NightKind.PAST) {
        continue;
      }
      RiskLevel level = levelOf(situationOf(night));
      if (level == RiskLevel.ALERT || level == RiskLevel.WATCH) {
        count++;
      }
    }
    return count;
  }

  private static NightForecast findTonight(List<NightForecast> nights) {
    if (nights == null) {
      return null;
    }
    for (NightForecast night : nights) {
      if (night.kind() == NightKind.TONIGHT) {
        return night;
      }
    }
    return null;
  }

  private static FrostAssessment none(CropStage stage, NightForecast tonight) {
    return new FrostAssessment(RiskLevel.NONE, FrostSituation.NONE,
        EnumSet.noneOf(Modifier.class), stage, List.of(), tonight);
  }
}
