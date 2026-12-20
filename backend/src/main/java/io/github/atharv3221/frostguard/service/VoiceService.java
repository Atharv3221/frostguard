package io.github.atharv3221.frostguard.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Optional;

import io.github.atharv3221.frostguard.entity.Language;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.polly.PollyClient;
import software.amazon.awssdk.services.polly.model.Engine;
import software.amazon.awssdk.services.polly.model.LanguageCode;
import software.amazon.awssdk.services.polly.model.OutputFormat;
import software.amazon.awssdk.services.polly.model.SynthesizeSpeechRequest;
import software.amazon.awssdk.services.polly.model.VoiceId;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

@Service
public class VoiceService {

  private static final Logger log = LoggerFactory.getLogger(VoiceService.class);
  private static final Duration AUDIO_URL_LIFETIME = Duration.ofMinutes(10);
  private static final int NOT_FOUND = 404;
  private static final int FORBIDDEN = 403;

  private final PollyClient pollyClient;
  private final S3Client s3Client;
  private final S3Presigner s3Presigner;
  private final String bucket;

  public VoiceService(
      PollyClient pollyClient,
      S3Client s3Client,
      S3Presigner s3Presigner,
      @Value("${frostguard.audio.bucket:}") String bucket) {
    this.pollyClient = pollyClient;
    this.s3Client = s3Client;
    this.s3Presigner = s3Presigner;
    this.bucket = bucket;
    if (bucket.isBlank()) {
      log.warn("frostguard.audio.bucket is not set, so notifications will have no audio");
    }
  }

  /**
   * Speaks the text with Polly and stores the MP3 in the audio bucket.
   *
   * @return the S3 key of the clip, or empty when the audio bucket is not configured
   *     or Polly has no voice for the language
   */
  public Optional<String> createNotificationAudio(Long notificationId, String text, Language language) {
    Optional<LanguageCode> voiceLanguage = voiceLanguageFor(language);
    if (bucket.isBlank() || voiceLanguage.isEmpty()) {
      return Optional.empty();
    }
    String key = "notifications/" + notificationId + ".mp3";
    synthesizeAndUpload(key, text, voiceLanguage.get());
    return Optional.of(key);
  }

  /**
   * Returns a presigned link to the text spoken in the language. Clips are cached in the audio
   * bucket by language and text, so Polly is only called the first time a text is spoken.
   *
   * @return the link, or empty when the audio bucket is not configured or Polly has no voice
   *     for the language
   */
  public Optional<String> speechUrl(String text, Language language) {
    Optional<LanguageCode> voiceLanguage = voiceLanguageFor(language);
    if (bucket.isBlank() || voiceLanguage.isEmpty()) {
      return Optional.empty();
    }
    String key = "voice/" + language.getCode() + "/" + sha256(text) + ".mp3";
    if (!objectExists(key)) {
      synthesizeAndUpload(key, text, voiceLanguage.get());
    }
    return Optional.of(presignedAudioUrl(key));
  }

  public String presignedAudioUrl(String key) {
    GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
        .signatureDuration(AUDIO_URL_LIFETIME)
        .getObjectRequest(GetObjectRequest.builder().bucket(bucket).key(key).build())
        .build();
    return s3Presigner.presignGetObject(presignRequest).url().toString();
  }

  private void synthesizeAndUpload(String key, String text, LanguageCode voiceLanguage) {
    SynthesizeSpeechRequest speechRequest = SynthesizeSpeechRequest.builder()
        .text(text)
        .voiceId(VoiceId.KAJAL)
        .engine(Engine.NEURAL)
        .languageCode(voiceLanguage)
        .outputFormat(OutputFormat.MP3)
        .build();
    byte[] audio = pollyClient.synthesizeSpeechAsBytes(speechRequest).asByteArray();

    PutObjectRequest putRequest = PutObjectRequest.builder()
        .bucket(bucket)
        .key(key)
        .contentType("audio/mpeg")
        .build();
    s3Client.putObject(putRequest, RequestBody.fromBytes(audio));
  }

  private boolean objectExists(String key) {
    try {
      s3Client.headObject(HeadObjectRequest.builder().bucket(bucket).key(key).build());
      return true;
    } catch (S3Exception e) {
      if (e.statusCode() == NOT_FOUND || e.statusCode() == FORBIDDEN) {
        return false;
      }
      throw e;
    }
  }

  private static String sha256(String text) {
    try {
      byte[] hash = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(hash);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 is not available", e);
    }
  }

  private static Optional<LanguageCode> voiceLanguageFor(Language language) {
    return switch (language) {
      case EN -> Optional.of(LanguageCode.EN_IN);
      case HI, MR -> Optional.of(LanguageCode.HI_IN);
      case PA -> Optional.empty();
    };
  }
}
