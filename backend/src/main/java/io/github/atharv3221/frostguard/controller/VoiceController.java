package io.github.atharv3221.frostguard.controller;

import java.util.Map;

import io.github.atharv3221.frostguard.dto.VoiceRequest;
import io.github.atharv3221.frostguard.exception.VoiceUnavailableException;
import io.github.atharv3221.frostguard.service.VoiceService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/voice")
public class VoiceController {

  private final VoiceService voiceService;

  public VoiceController(VoiceService voiceService) {
    this.voiceService = voiceService;
  }

  @PostMapping
  public Map<String, String> speak(@Valid @RequestBody VoiceRequest request) {
    String url = voiceService.speechUrl(request.text(), request.language())
        .orElseThrow(() -> new VoiceUnavailableException(request.language()));
    return Map.of("url", url);
  }
}
