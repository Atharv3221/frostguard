package io.github.atharv3221.frostguard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.util.Optional;

import io.github.atharv3221.frostguard.entity.Language;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.polly.PollyClient;
import software.amazon.awssdk.services.polly.model.Engine;
import software.amazon.awssdk.services.polly.model.LanguageCode;
import software.amazon.awssdk.services.polly.model.SynthesizeSpeechRequest;
import software.amazon.awssdk.services.polly.model.SynthesizeSpeechResponse;
import software.amazon.awssdk.services.polly.model.VoiceId;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

class VoiceServiceTest {

  private static final String HELLO_KEY =
      "voice/hi/185f8db32271fe25f561a6fc938b2e264306ec304eda518007d1764826381969.mp3";
  private static final String AUDIO_URL = "https://audio.example.test/clip.mp3?signed";

  private final PollyClient pollyClient = mock(PollyClient.class);
  private final S3Client s3Client = mock(S3Client.class);
  private final S3Presigner s3Presigner = mock(S3Presigner.class);

  @Test
  void marathiAlertIsSpokenByKajalAndStoredUnderTheNotificationId() {
    when(pollyClient.synthesizeSpeechAsBytes(any(SynthesizeSpeechRequest.class))).thenReturn(
        ResponseBytes.fromByteArray(SynthesizeSpeechResponse.builder().build(), new byte[] {1, 2}));
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "audio-bucket");

    Optional<String> key = voiceService.createNotificationAudio(7L, "Frost tonight", Language.MR);

    assertEquals(Optional.of("notifications/7.mp3"), key);
    ArgumentCaptor<SynthesizeSpeechRequest> speech =
        ArgumentCaptor.forClass(SynthesizeSpeechRequest.class);
    verify(pollyClient).synthesizeSpeechAsBytes(speech.capture());
    assertEquals(VoiceId.KAJAL, speech.getValue().voiceId());
    assertEquals(Engine.NEURAL, speech.getValue().engine());
    assertEquals(LanguageCode.HI_IN, speech.getValue().languageCode());
    ArgumentCaptor<PutObjectRequest> upload = ArgumentCaptor.forClass(PutObjectRequest.class);
    verify(s3Client).putObject(upload.capture(), any(RequestBody.class));
    assertEquals("audio-bucket", upload.getValue().bucket());
    assertEquals("notifications/7.mp3", upload.getValue().key());
  }

  @Test
  void punjabiAlertHasNoAudio() {
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "audio-bucket");

    assertTrue(voiceService.createNotificationAudio(7L, "Frost tonight", Language.PA).isEmpty());
    verifyNoInteractions(pollyClient, s3Client);
  }

  @Test
  void noAudioWithoutABucket() {
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "");

    assertTrue(voiceService.createNotificationAudio(7L, "Frost tonight", Language.EN).isEmpty());
    verifyNoInteractions(pollyClient, s3Client);
  }

  @Test
  void textAlreadyInTheBucketIsNotSpokenAgain() throws Exception {
    when(s3Client.headObject(any(HeadObjectRequest.class)))
        .thenReturn(HeadObjectResponse.builder().build());
    presignAnyKey();
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "audio-bucket");

    assertEquals(Optional.of(AUDIO_URL), voiceService.speechUrl("Hello", Language.HI));

    ArgumentCaptor<HeadObjectRequest> head = ArgumentCaptor.forClass(HeadObjectRequest.class);
    verify(s3Client).headObject(head.capture());
    assertEquals(HELLO_KEY, head.getValue().key());
    verifyNoInteractions(pollyClient);
    verify(s3Client, never()).putObject(any(PutObjectRequest.class), any(RequestBody.class));
  }

  @Test
  void newTextIsSpokenAndCachedUnderItsHash() throws Exception {
    when(s3Client.headObject(any(HeadObjectRequest.class)))
        .thenThrow(NoSuchKeyException.builder().statusCode(404).build());
    when(pollyClient.synthesizeSpeechAsBytes(any(SynthesizeSpeechRequest.class))).thenReturn(
        ResponseBytes.fromByteArray(SynthesizeSpeechResponse.builder().build(), new byte[] {1, 2}));
    presignAnyKey();
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "audio-bucket");

    assertEquals(Optional.of(AUDIO_URL), voiceService.speechUrl("Hello", Language.HI));

    ArgumentCaptor<PutObjectRequest> upload = ArgumentCaptor.forClass(PutObjectRequest.class);
    verify(s3Client).putObject(upload.capture(), any(RequestBody.class));
    assertEquals(HELLO_KEY, upload.getValue().key());
    ArgumentCaptor<GetObjectPresignRequest> presign =
        ArgumentCaptor.forClass(GetObjectPresignRequest.class);
    verify(s3Presigner).presignGetObject(presign.capture());
    assertEquals(HELLO_KEY, presign.getValue().getObjectRequest().key());
  }

  @Test
  void punjabiTextHasNoSpeechUrl() {
    VoiceService voiceService = new VoiceService(pollyClient, s3Client, s3Presigner, "audio-bucket");

    assertTrue(voiceService.speechUrl("Hello", Language.PA).isEmpty());
    verifyNoInteractions(pollyClient, s3Client, s3Presigner);
  }

  private void presignAnyKey() throws Exception {
    PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
    when(presigned.url()).thenReturn(URI.create(AUDIO_URL).toURL());
    when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);
  }
}
