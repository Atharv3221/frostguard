package io.github.atharv3221.frostguard.client;

import java.net.URI;

import io.github.atharv3221.frostguard.exception.ForecastUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class OpenMeteoClient {

  private static final String HOURLY_FIELDS =
      "temperature_2m,wind_speed_10m,cloud_cover,relative_humidity_2m,soil_moisture_0_to_1cm";

  private final RestClient restClient = RestClient.create();
  private final String baseUrl;
  private final String timezone;

  public OpenMeteoClient(
      @Value("${openmeteo.base-url}") String baseUrl,
      @Value("${frostguard.timezone:Asia/Kolkata}") String timezone) {
    String trimmed = baseUrl == null ? "" : baseUrl.trim();
    URI base = URI.create(trimmed);
    // fail at startup, not on the first request
    if (base.getScheme() == null || base.getHost() == null) {
      throw new IllegalStateException("Incorrect open-meteo url");
    }
    this.baseUrl = trimmed;
    this.timezone = timezone;

  }

  // One call returns pastDays of history plus forecastDays ahead (today counts as day 1).
  // Times come back in local time (timezone param) and wind in m/s.
  public OpenMeteoResponse fetch(double latitude, double longitude, int pastDays, int forecastDays) {
    URI uri = UriComponentsBuilder.fromUriString(baseUrl)
        .queryParam("latitude", latitude)
        .queryParam("longitude", longitude)
        .queryParam("hourly", HOURLY_FIELDS)
        .queryParam("past_days", pastDays)
        .queryParam("forecast_days", forecastDays)
        .queryParam("timezone", timezone)
        .queryParam("wind_speed_unit", "ms")
        .encode()
        .build()
        .toUri();

    OpenMeteoResponse body;
    try {
      body = restClient.get()
          .uri(uri)
          .retrieve()
          .body(OpenMeteoResponse.class);
    } catch (RestClientException e) {
      // includes HTTP 429 (daily limit) and 5xx from Open-Meteo
      throw new ForecastUnavailableException("Open-Meteo request failed: " + e.getMessage(), e);
    }
    if (body == null || body.hourly() == null || body.hourly().time() == null) {
      throw new ForecastUnavailableException("Open-Meteo returned no hourly data");
    }
    return body;
  }
}
