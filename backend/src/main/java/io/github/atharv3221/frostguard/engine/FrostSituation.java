package io.github.atharv3221.frostguard.engine;

public enum FrostSituation {
  // clear, calm night: cold settles at the ground (radiation frost)
  CLEAR_NIGHT_FROST,
  // cold wind brings freezing air in (advection frost); harder to protect against
  WINDY_COLD_WAVE,
  // cold enough to watch, not a clear frost night
  FROST_WATCH,
  // cold, cloudy and very humid: frost unlikely, but potato blight weather
  FOGGY_COLD,
  NONE
}
