package io.github.atharv3221.frostguard.controller;

import java.util.List;

import io.github.atharv3221.frostguard.dto.CropEvaluation;
import io.github.atharv3221.frostguard.dto.CropRequest;
import io.github.atharv3221.frostguard.dto.CropResponse;
import io.github.atharv3221.frostguard.service.CropEvaluationService;
import io.github.atharv3221.frostguard.service.CropService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/crops")
public class CropController {

  private final CropService cropService;
  private final CropEvaluationService evaluationService;

  public CropController(CropService cropService, CropEvaluationService evaluationService) {
    this.cropService = cropService;
    this.evaluationService = evaluationService;
  }

  @GetMapping
  public List<CropResponse> list(@AuthenticationPrincipal Jwt jwt) {
    return cropService.cropsFor(userIdOf(jwt));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public CropResponse add(@Valid @RequestBody CropRequest request, @AuthenticationPrincipal Jwt jwt) {
    return cropService.addCrop(userIdOf(jwt), request);
  }

  // Tonight's frost risk for a crop that is not stored, such as one on the demo farm.
  @PostMapping("/evaluate")
  public CropEvaluation evaluate(@Valid @RequestBody CropRequest request) {
    return evaluationService.evaluateUnsaved(request);
  }

  // Tonight's frost risk for one of the user's stored crops.
  @GetMapping("/{id}/evaluation")
  public CropEvaluation evaluation(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    return evaluationService.evaluateStored(id, userIdOf(jwt));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    cropService.deleteCrop(id, userIdOf(jwt));
  }

  private Long userIdOf(Jwt jwt) {
    return Long.valueOf(jwt.getSubject());
  }
}
