package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import io.github.atharv3221.frostguard.dto.CropEvaluation;
import io.github.atharv3221.frostguard.dto.CropRequest;
import io.github.atharv3221.frostguard.dto.ForecastResult;
import io.github.atharv3221.frostguard.dto.NightForecast;
import io.github.atharv3221.frostguard.engine.FrostAssessment;
import io.github.atharv3221.frostguard.engine.FrostRiskEngine;
import io.github.atharv3221.frostguard.engine.Suggestion;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.exception.CropNotFoundException;
import io.github.atharv3221.frostguard.exception.ForecastUnavailableException;
import io.github.atharv3221.frostguard.repository.CropRepository;
import org.springframework.stereotype.Service;

// Works out tonight's frost risk for a crop from the live forecast. Used by the
// evaluation endpoints and by the daily alert job, so both say the same thing.
@Service
public class CropEvaluationService {

  private static final DateTimeFormatter HOUR = DateTimeFormatter.ofPattern("h a", Locale.ENGLISH);

  private final CropRepository cropRepository;
  private final ForecastService forecastService;
  private final FrostRiskEngine engine;
  private final Clock clock;

  public CropEvaluationService(
      CropRepository cropRepository,
      ForecastService forecastService,
      FrostRiskEngine engine,
      Clock clock) {
    this.cropRepository = cropRepository;
    this.forecastService = forecastService;
    this.engine = engine;
    this.clock = clock;
  }

  /**
   * Evaluates a crop, stored or not.
   *
   * @throws ForecastUnavailableException if there is no forecast for the crop's location
   */
  public CropEvaluation getCropEvaluation(Crop crop) {
    LocalDate today = LocalDate.now(clock);
    long weeks = crop.weeksSinceSowing(today);
    ForecastResult forecast = forecastService.forecastFor(crop.getLatitude(), crop.getLongitude());
    FrostAssessment assessment = engine.assess(forecast.nights(), crop.getName(), weeks);
    return new CropEvaluation(
        crop.getId(),
        crop.getName(),
        crop.getLatitude(),
        crop.getLongitude(),
        crop.getSowedDate(),
        weeks,
        assessment.stage(),
        assessment.level(),
        assessment.situation(),
        assessment.modifiers(),
        assessment.shouldNotify(),
        messageFor(crop.getName(), assessment),
        assessment.suggestions().stream().map(Suggestion::getEnglish).toList(),
        assessment.night());
  }

  /**
   * Evaluates one of the user's stored crops.
   *
   * @throws CropNotFoundException if the crop does not exist or does not belong to the user
   */
  public CropEvaluation evaluateStored(Long cropId, Long userId) {
    Crop crop = cropRepository.findByIdAndUserId(cropId, userId)
        .orElseThrow(() -> new CropNotFoundException(cropId));
    return getCropEvaluation(crop);
  }

  // Evaluates a crop that is only described in the request, without saving it.
  public CropEvaluation evaluateUnsaved(CropRequest request) {
    return getCropEvaluation(new Crop(null, request.name(), request.latitude(), request.longitude(),
        request.locationName(), request.sowedDate()));
  }

  static String messageFor(String cropName, FrostAssessment assessment) {
    NightForecast night = assessment.night();
    if (night == null) {
      return "No forecast for tonight yet for your " + cropName + ".";
    }
    String temp = String.format(Locale.ENGLISH, "%.1f°C", night.minTempC());
    String when = night.coldestAt().format(HOUR);

    return switch (assessment.situation()) {
      case CLEAR_NIGHT_FROST -> "Frost likely tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case WINDY_COLD_WAVE -> "Cold wave with wind tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case FROST_WATCH -> "Frost possible tonight for your " + cropName
          + ". Lowest " + temp + " around " + when + ".";
      case FOGGY_COLD -> "Cold, foggy night ahead for your " + cropName
          + ". Lowest " + temp + ".";
      case NONE -> "No frost expected tonight for your " + cropName + ".";
    };
  }
}
