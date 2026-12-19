package io.github.atharv3221.frostguard.dto;

import io.github.atharv3221.frostguard.entity.User;

public record CurrentUserResponse(Long userId, String name, String email) {

  public static CurrentUserResponse from(User user) {
    return new CurrentUserResponse(user.getId(), user.getUsername(), user.getEmail());
  }
}
