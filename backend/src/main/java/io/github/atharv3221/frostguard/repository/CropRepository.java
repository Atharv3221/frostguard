package io.github.atharv3221.frostguard.repository;

import io.github.atharv3221.frostguard.entity.Crop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CropRepository extends JpaRepository<Crop, Long> {
}
