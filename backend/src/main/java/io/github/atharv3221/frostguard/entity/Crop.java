package io.github.atharv3221.frostguard.entity;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import io.github.atharv3221.frostguard.engine.RiskLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Crop {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id", nullable = false)
  private User user;

  @Column(nullable = false, length = 50)
  private String name;

  @Column(nullable = false)
  private Double latitude;

  @Column(nullable = false)
  private Double longitude;

  @Column(length = 150)
  private String locationName;

  @Column(nullable = false)
  private LocalDate sowedDate;

  @Enumerated(EnumType.STRING)
  @Column(length = 10)
  private CropStatus status;

  protected Crop() {}

  public Crop(User user, String name, Double latitude, Double longitude,
      String locationName, LocalDate sowedDate) {
    this.user = user;
    this.name = name;
    this.latitude = latitude;
    this.longitude = longitude;
    this.locationName = locationName;
    this.sowedDate = sowedDate;
  }

  public long weeksSinceSowing(LocalDate today) {
    if (sowedDate == null || today.isBefore(sowedDate)) {
      return 0;
    }
    return ChronoUnit.WEEKS.between(sowedDate, today);
  }

  private static CropStatus statusFor(RiskLevel level) {
    if (level == RiskLevel.ALERT) {
      return CropStatus.FROST_RISK;
    } else if (level == RiskLevel.WATCH) {
      return CropStatus.WATCH;
    } else {
      return CropStatus.SAFE;
    }
  }

  public Long getId() {
    return id;
  }

  public void setId(Long id) {
    this.id = id;
  }

  public User getUser() {
    return user;
  }

  public void setUser(User user) {
    this.user = user;
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public Double getLatitude() {
    return latitude;
  }

  public void setLatitude(Double latitude) {
    this.latitude = latitude;
  }

  public Double getLongitude() {
    return longitude;
  }

  public void setLongitude(Double longitude) {
    this.longitude = longitude;
  }

  public CropStatus getStatus() {
    return status;
  }

  public void setStatus(RiskLevel riskLevel) {
    this.status = statusFor(riskLevel);
  }

  public String getLocationName() {
    return locationName;
  }

  public void setLocationName(String locationName) {
    this.locationName = locationName;
  }

  public LocalDate getSowedDate() {
    return sowedDate;
  }

  public void setSowedDate(LocalDate sowedDate) {
    this.sowedDate = sowedDate;
  }
}
