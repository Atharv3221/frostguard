package io.github.atharv3221.frostguard.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.github.atharv3221.frostguard.entity.Crop;
import io.github.atharv3221.frostguard.entity.Notification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

  boolean existsByCropAndCreatedAtAfter(Crop crop, Instant after);

  @EntityGraph(attributePaths = "crop")
  List<Notification> findByCropUserIdOrderByCreatedAtDesc(Long userId);

  @EntityGraph(attributePaths = "crop")
  Optional<Notification> findByIdAndCropUserId(Long id, Long userId);

  long countByCropUserIdAndReadFalse(Long userId);

  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("""
      update Notification n set n.read = true
      where n.read = false
        and n.crop.id in (select c.id from Crop c where c.user.id = :userId)
      """)
  int markAllReadByUserId(@Param("userId") Long userId);

  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("delete from Notification n where n.crop = :crop")
  int deleteByCrop(@Param("crop") Crop crop);
}
