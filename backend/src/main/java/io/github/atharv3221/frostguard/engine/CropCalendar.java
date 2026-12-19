package io.github.atharv3221.frostguard.engine;

import java.util.List;
import java.util.Locale;
import java.util.Map;

// Which growth stage a crop is in, from the weeks since sowing (or transplanting).
// Week ranges are approximate for north Indian rabi crops: check them against
// a KVK / ICAR crop guide before the demo and adjust here.
public final class CropCalendar {

  // fromWeek inclusive, toWeek exclusive
  private record StageRange(int fromWeek, int toWeek, CropStage stage) {
  }

  private static final Map<String, List<StageRange>> CALENDAR = Map.of(
      "potato", List.of(
          new StageRange(0, 2, CropStage.NOT_SENSITIVE),
          new StageRange(2, 5, CropStage.SEEDLING),
          new StageRange(5, 14, CropStage.VEGETATIVE)),
      "mustard", List.of(
          new StageRange(0, 4, CropStage.SEEDLING),
          new StageRange(4, 7, CropStage.VEGETATIVE),
          new StageRange(7, 13, CropStage.FLOWERING)),
      "chickpea", List.of(
          new StageRange(0, 4, CropStage.SEEDLING),
          new StageRange(4, 8, CropStage.VEGETATIVE),
          new StageRange(8, 15, CropStage.FLOWERING)),
      "tomato", List.of(
          new StageRange(0, 4, CropStage.SEEDLING),
          new StageRange(4, 8, CropStage.VEGETATIVE),
          new StageRange(8, 17, CropStage.FLOWERING)),
      // wheat handles frost well until it flowers (heading)
      "wheat", List.of(
          new StageRange(0, 11, CropStage.NOT_SENSITIVE),
          new StageRange(11, 15, CropStage.FLOWERING)));

  private CropCalendar() {
  }

  public static CropStage stageOf(String cropName, long weeksSinceSowing) {
    if (cropName == null) {
      return CropStage.VEGETATIVE;
    }
    List<StageRange> ranges = CALENDAR.get(cropName.trim().toLowerCase(Locale.ROOT));
    if (ranges == null) {
      // unknown crop: assume it can be hurt, better a warning than a lost crop
      return CropStage.VEGETATIVE;
    }
    for (StageRange range : ranges) {
      if (weeksSinceSowing >= range.fromWeek() && weeksSinceSowing < range.toWeek()) {
        return range.stage();
      }
    }
    // past the last range: near harvest
    return CropStage.NOT_SENSITIVE;
  }

  public static boolean isKnown(String cropName) {
    return cropName != null && CALENDAR.containsKey(cropName.trim().toLowerCase(Locale.ROOT));
  }
}
