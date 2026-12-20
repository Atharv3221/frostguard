package io.github.atharv3221.frostguard.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import software.amazon.awssdk.services.polly.PollyClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

@SpringBootTest(properties = "frostguard.audio.bucket=voice-test-bucket")
@AutoConfigureMockMvc
class VoiceApiTest {

  private static final String AUDIO_URL = "https://audio.example.test/voice/en/clip.mp3?signed";

  @MockitoBean
  private PollyClient pollyClient;

  @MockitoBean
  private S3Client s3Client;

  @MockitoBean
  private S3Presigner s3Presigner;

  @Autowired
  private MockMvc mvc;

  @Test
  void demoUserGetsALinkToTheSpokenText() throws Exception {
    when(s3Client.headObject(any(HeadObjectRequest.class)))
        .thenReturn(HeadObjectResponse.builder().build());
    PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
    when(presigned.url()).thenReturn(URI.create(AUDIO_URL).toURL());
    when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

    speak(demoToken(), "{\"text\":\"Frost likely tonight.\",\"language\":\"EN\"}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.url").value(AUDIO_URL));
  }

  @Test
  void invalidRequestsAreRejected() throws Exception {
    String token = demoToken();
    String tooLong = "a".repeat(601);

    speak(token, "{\"text\":\"  \",\"language\":\"EN\"}").andExpect(status().isBadRequest());
    speak(token, "{\"text\":\"" + tooLong + "\",\"language\":\"EN\"}").andExpect(status().isBadRequest());
    speak(token, "{\"text\":\"Frost\",\"language\":\"FR\"}").andExpect(status().isBadRequest());
    speak(token, "{\"text\":\"Frost\"}").andExpect(status().isBadRequest());
    verifyNoInteractions(pollyClient, s3Client, s3Presigner);
  }

  @Test
  void punjabiHasNoVoice() throws Exception {
    speak(demoToken(), "{\"text\":\"Frost\",\"language\":\"PA\"}").andExpect(status().isNotFound());
    verifyNoInteractions(pollyClient, s3Client, s3Presigner);
  }

  @Test
  void loginIsRequired() throws Exception {
    mvc.perform(post("/api/voice").contentType(MediaType.APPLICATION_JSON)
            .content("{\"text\":\"Frost\",\"language\":\"EN\"}"))
        .andExpect(status().isUnauthorized());
  }

  private ResultActions speak(String token, String body)
      throws Exception {
    return mvc.perform(post("/api/voice").header("Authorization", "Bearer " + token)
        .contentType(MediaType.APPLICATION_JSON).content(body));
  }

  private String demoToken() throws Exception {
    String body = mvc.perform(post("/api/auth/demo"))
        .andExpect(status().isOk())
        .andReturn().getResponse().getContentAsString();
    return JsonPath.read(body, "$.token");
  }
}
