package io.github.atharv3221.frostguard.client;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OpenMeteoResponse(Hourly hourly) {

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record Hourly(
      List<String> time,
      @JsonProperty("temperature_2m") List<Double> temperature,
      @JsonProperty("wind_speed_10m") List<Double> windSpeed,
      @JsonProperty("cloud_cover") List<Double> cloudCover,
      @JsonProperty("relative_humidity_2m") List<Double> humidity,
      @JsonProperty("soil_moisture_0_to_1cm") List<Double> soilMoisture) {
  }
}
