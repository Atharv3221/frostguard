package io.github.atharv3221.frostguard.dto;

public record AuthResponse(String token, Long userId, String name) {
}
