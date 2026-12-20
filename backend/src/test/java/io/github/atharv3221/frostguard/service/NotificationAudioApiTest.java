package io.github.atharv3221.frostguard.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.time.LocalDate;

import com.jayway.jsonpath.JsonPath;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Notification;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

@SpringBootTest
@AutoConfigureMockMvc
class NotificationAudioApiTest {

  private static final String AUDIO_URL = "https://audio.example.test/notifications/1.mp3?signed";

  @MockitoBean
  private S3Presigner s3Presigner;

  @Autowired
  private MockMvc mvc;

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private CropRepository cropRepository;

  @Autowired
  private NotificationRepository notificationRepository;

  @Test
  void ownerGetsAPresignedLinkToTheirNotificationAudio() throws Exception {
    PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
    when(presigned.url()).thenReturn(URI.create(AUDIO_URL).toURL());
    when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);
    String token = signup("audio-owner@example.test");
    Notification notification = notificationFor("audio-owner@example.test", "notifications/1.mp3");

    mvc.perform(get("/api/notifications/" + notification.getId() + "/audio")
            .header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.url").value(AUDIO_URL));
  }

  @Test
  void audioIsNotFoundForAnotherUsersNotificationOrOneWithoutAudio() throws Exception {
    String token = signup("audio-other@example.test");
    signup("audio-stranger@example.test");
    Notification silent = notificationFor("audio-other@example.test", null);
    Notification strangers = notificationFor("audio-stranger@example.test", "notifications/2.mp3");

    mvc.perform(get("/api/notifications/" + silent.getId() + "/audio")
            .header("Authorization", "Bearer " + token))
        .andExpect(status().isNotFound());
    mvc.perform(get("/api/notifications/" + strangers.getId() + "/audio")
            .header("Authorization", "Bearer " + token))
        .andExpect(status().isNotFound());
    mvc.perform(get("/api/notifications/999999/audio")
            .header("Authorization", "Bearer " + token))
        .andExpect(status().isNotFound());
  }

  private String signup(String email) throws Exception {
    String body = mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\":\"Audio Farmer\",\"email\":\"" + email + "\",\"password\":\"password1\"}"))
        .andExpect(status().isCreated())
        .andReturn().getResponse().getContentAsString();
    return JsonPath.read(body, "$.token");
  }

  private Notification notificationFor(String email, String audioKey) {
    User user = userRepository.findByEmail(email).orElseThrow();
    Crop crop = cropRepository.save(
        new Crop(user, "potato", 30.0, 77.0, "Audio field", LocalDate.now().minusWeeks(3)));
    Notification notification = new Notification();
    notification.setCrop(crop);
    notification.setMessage("Frost likely tonight for your potato.");
    notification.setAudioKey(audioKey);
    return notificationRepository.save(notification);
  }
}
