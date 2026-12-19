package io.github.atharv3221.frostguard.controller;

import io.github.atharv3221.frostguard.dto.ForecastResult;
import io.github.atharv3221.frostguard.service.ForecastService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/forecast")
public class ForecastController {

  private final ForecastService forecastService;

  public ForecastController(ForecastService forecastService) {
    this.forecastService = forecastService;
  }

  @GetMapping
  public ForecastResult forecast(@RequestParam double lat, @RequestParam double lon) {
    return forecastService.forecastFor(lat, lon);
  }
}