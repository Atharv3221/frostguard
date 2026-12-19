package io.github.atharv3221.frostguard.service;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.jayway.jsonpath.JsonPath;
import io.github.atharv3221.frostguard.client.OpenMeteoClient;
import io.github.atharv3221.frostguard.client.OpenMeteoResponse;
import io.github.atharv3221.frostguard.engine.Suggestion;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class CropEvaluationApiTest {

  @MockitoBean
  private OpenMeteoClient client;

  @Autowired
  private MockMvc mvc;

  @Autowired
  private Clock clock;

  @Test
  void demoUserEvaluatesACropWithoutSavingIt() throws Exception {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(1.0));
    String token = demoToken();
    String crop = cropJson(41.0, LocalDate.now(clock).minusWeeks(3));

    mvc.perform(post("/api/crops/evaluate").header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON).content(crop))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.cropId").value(nullValue()))
        .andExpect(jsonPath("$.level").value("ALERT"))
        .andExpect(jsonPath("$.alert").value(true))
        .andExpect(jsonPath("$.message")
            .value("Frost likely tonight for your potato. Lowest 1.0°C around 5 AM."))
        .andExpect(jsonPath("$.suggestions[0]").value(Suggestion.REPEAT_IRRIGATION.getEnglish()))
        .andExpect(jsonPath("$.tonight.minTempC").value(1.0));

    mvc.perform(get("/api/crops").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(0));
  }

  @Test
  void demoUserIsNamedDemoUser() throws Exception {
    mvc.perform(post("/api/auth/demo"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Demo User"));
  }

  @Test
  void demoAccountCannotSaveCropsOrPreferences() throws Exception {
    String token = demoToken();

    mvc.perform(post("/api/crops").header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(cropJson(42.0, LocalDate.now(clock).minusWeeks(3))))
        .andExpect(status().isForbidden());
    mvc.perform(put("/api/preferences").header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"HI\"}"))
        .andExpect(status().isForbidden());
  }

  @Test
  void userEvaluatesTheirStoredCrop() throws Exception {
    when(client.fetch(anyDouble(), anyDouble(), anyInt(), anyInt())).thenReturn(forecast(9.0));
    String signup = mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\":\"Eval Farmer\",\"email\":\"eval@example.test\",\"password\":\"password1\"}"))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    String token = JsonPath.read(signup, "$.token");
    String created = mvc.perform(post("/api/crops").header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(cropJson(43.0, LocalDate.now(clock).minusWeeks(3))))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    Integer id = JsonPath.read(created, "$.id");

    mvc.perform(get("/api/crops/" + id + "/evaluation").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.cropId").value(id))
        .andExpect(jsonPath("$.level").value("NONE"))
        .andExpect(jsonPath("$.alert").value(false))
        .andExpect(jsonPath("$.message").value("No frost expected tonight for your potato."));

    mvc.perform(get("/api/crops/" + id + "/evaluation").header("Authorization", "Bearer " + demoToken()))
        .andExpect(status().isNotFound());
  }

  private String demoToken() throws Exception {
    String body = mvc.perform(post("/api/auth/demo"))
        .andExpect(status().isOk())
        .andReturn().getResponse().getContentAsString();
    return JsonPath.read(body, "$.token");
  }

  // each test uses its own latitude so forecasts are not shared through the cache
  private static String cropJson(double lat, LocalDate sowed) {
    return "{\"name\":\"potato\",\"latitude\":" + lat + ",\"longitude\":77.0,\"sowedDate\":\""
        + sowed + "\"}";
  }

  private OpenMeteoResponse forecast(double coldest) {
    List<String> time = new ArrayList<>();
    List<Double> temp = new ArrayList<>();
    List<Double> wind = new ArrayList<>();
    List<Double> cloud = new ArrayList<>();
    List<Double> humidity = new ArrayList<>();
    List<Double> soil = new ArrayList<>();
    LocalDateTime t = LocalDate.now(clock).minusDays(ForecastService.PAST_NIGHTS).atStartOfDay();
    LocalDateTime end = LocalDate.now(clock).plusDays(ForecastService.FUTURE_NIGHTS + 1).atStartOfDay();
    while (t.isBefore(end)) {
      time.add(t.toString());
      temp.add(t.getHour() == 5 ? coldest : coldest + 6);
      wind.add(1.0);
      cloud.add(5.0);
      humidity.add(80.0);
      soil.add(0.25);
      t = t.plusHours(1);
    }
    return new OpenMeteoResponse(new OpenMeteoResponse.Hourly(time, temp, wind, cloud, humidity, soil));
  }
}
