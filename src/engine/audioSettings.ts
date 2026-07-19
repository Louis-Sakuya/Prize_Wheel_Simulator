/** Slider middle = default; gains scale relative to this. */
export const DEFAULT_VOLUME = 0.5

const STORAGE_KEY = 'prize-wheel-audio-v1'

export interface AudioSettings {
  /** 0 ~ 1, default 0.5 (slider center) */
  volume: number
  muted: boolean
}

const DEFAULT_SETTINGS: AudioSettings = {
  volume: DEFAULT_VOLUME,
  muted: false,
}

let cached: AudioSettings = loadAudioSettings()

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<AudioSettings>
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_VOLUME
    return {
      volume,
      muted: Boolean(parsed.muted),
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  cached = {
    volume: Math.min(1, Math.max(0, settings.volume)),
    muted: settings.muted,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cached))
  } catch {
    // ignore
  }
}

export function getAudioSettings(): AudioSettings {
  return cached
}

export function setMasterVolume(volume: number): void {
  saveAudioSettings({ ...cached, volume: Math.min(1, Math.max(0, volume)) })
}

export function setAudioMuted(muted: boolean): void {
  saveAudioSettings({ ...cached, muted })
}

/**
 * Scale a base gain so that DEFAULT_VOLUME (0.5) keeps today's loudness.
 * volume=0 → silent; volume=1 → 2× default.
 */
export function scaleGain(baseAtDefault: number): number {
  const { volume, muted } = cached
  if (muted || volume <= 0) return 0
  return baseAtDefault * (volume / DEFAULT_VOLUME)
}
