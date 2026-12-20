package io.github.atharv3221.frostguard.service;

import io.github.atharv3221.frostguard.entity.Language;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.translate.TranslateClient;
import software.amazon.awssdk.services.translate.model.TranslateTextRequest;

@Service
public class TranslationService {

  private final TranslateClient translateClient;

  public TranslationService(TranslateClient translateClient) {
    this.translateClient = translateClient;
  }

  /**
   * Translates English text into the given language with Amazon Translate.
   * Only Hindi is translated: English, null and blank text are returned unchanged without calling AWS.
   */
  public String translate(String englishText, Language language) {
    if (language != Language.HI || englishText == null || englishText.isBlank()) {
      return englishText;
    }
    TranslateTextRequest request = TranslateTextRequest.builder()
        .text(englishText)
        .sourceLanguageCode(Language.EN.getCode())
        .targetLanguageCode(language.getCode())
        .build();
    return translateClient.translateText(request).translatedText();
  }
}
