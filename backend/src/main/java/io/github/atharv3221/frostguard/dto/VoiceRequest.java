package io.github.atharv3221.frostguard.dto;

import io.github.atharv3221.frostguard.entity.Language;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record VoiceRequest(
    @NotBlank @Size(max = 600) String text,
    @NotNull Language language) {
}
