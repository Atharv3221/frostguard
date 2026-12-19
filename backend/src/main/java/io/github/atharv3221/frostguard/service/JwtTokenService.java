package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import io.github.atharv3221.frostguard.entity.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtTokenService {

  private final JwtEncoder jwtEncoder;
  private final Clock clock;
  private final Duration expiry;

  public JwtTokenService(
      JwtEncoder jwtEncoder,
      Clock clock,
      @Value("${frostguard.jwt.expiry-hours}") long expiryHours) {
    this.jwtEncoder = jwtEncoder;
    this.clock = clock;
    this.expiry = Duration.ofHours(expiryHours);
  }

  public String issueFor(User user) {
    Instant now = clock.instant();
    JwtClaimsSet claims = JwtClaimsSet.builder()
        .subject(String.valueOf(user.getId()))
        .issuedAt(now)
        .expiresAt(now.plus(expiry))
        .build();
    JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
    return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
  }
}
