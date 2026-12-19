package io.github.atharv3221.frostguard.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import io.github.atharv3221.frostguard.dto.CropRequest;
import io.github.atharv3221.frostguard.dto.CropResponse;
import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.User;
import io.github.atharv3221.frostguard.exception.CropNotFoundException;
import io.github.atharv3221.frostguard.exception.DemoAccountReadOnlyException;
import io.github.atharv3221.frostguard.repository.CropRepository;
import io.github.atharv3221.frostguard.repository.NotificationRepository;
import io.github.atharv3221.frostguard.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CropService {

  private final CropRepository cropRepository;
  private final NotificationRepository notificationRepository;
  private final UserRepository userRepository;
  private final Clock clock;

  public CropService(
      CropRepository cropRepository,
      NotificationRepository notificationRepository,
      UserRepository userRepository,
      Clock clock) {
    this.cropRepository = cropRepository;
    this.notificationRepository = notificationRepository;
    this.userRepository = userRepository;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public List<CropResponse> cropsFor(Long userId) {
    LocalDate today = LocalDate.now(clock);
    return cropRepository.findByUserIdOrderByIdAsc(userId).stream()
        .map(crop -> CropResponse.from(crop, today))
        .toList();
  }

  /**
   * Adds a crop for the user.
   *
   * @throws BadCredentialsException if the user no longer exists
   * @throws DemoAccountReadOnlyException for the demo account, whose crops stay on the device
   */
  @Transactional
  public CropResponse addCrop(Long userId, CropRequest request) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));
    if (user.isDemo()) {
      throw new DemoAccountReadOnlyException();
    }
    Crop crop = new Crop(user, request.name(), request.latitude(), request.longitude(),
        request.locationName(), request.sowedDate());
    cropRepository.save(crop);
    return CropResponse.from(crop, LocalDate.now(clock));
  }

  /**
   * Deletes a crop and its notifications.
   *
   * @throws CropNotFoundException if the crop does not exist or does not belong to the user
   */
  @Transactional
  public void deleteCrop(Long id, Long userId) {
    Crop crop = cropRepository.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new CropNotFoundException(id));
    notificationRepository.deleteByCrop(crop);
    cropRepository.delete(crop);
  }
}
