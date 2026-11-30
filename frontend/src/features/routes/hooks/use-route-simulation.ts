"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { postNavigationTick } from "@/features/routes/api/routes";
import type { PathPoint, RouteAction } from "@/features/routes/lib/route-actions";
import type { RouteContentLocale } from "@/features/routes/lib/route-i18n";
import { requestWakeLock, releaseWakeLock } from "@/hooks/use-wake-lock";
import { getApiUrl } from "@/lib/api";

function ttsCacheKey(text: string, locale: string) {
  return `${locale}:${text.trim()}`;
}

type SimCommand = {
  id: string;
  lat: number;
  lng: number;
  action: RouteAction;
  voiceText: string;
  distanceBeforeVoice: number;
  alongRouteMeters?: number | null;
};

type ResolvedSimCommand = SimCommand & {
  alongRouteMeters: number;
};

const STEP_ALONG_MATCH_M = 30;

type GeoErrorKind = "unsupported" | "denied" | "unavailable" | "timeout" | null;

function haversineMeters(a: PathPoint, b: PathPoint) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function buildCumulative(path: PathPoint[]) {
  const distances = [0];
  for (let i = 1; i < path.length; i += 1) {
    distances.push(distances[i - 1] + haversineMeters(path[i - 1], path[i]));
  }
  return distances;
}

/** Global closest point — used for static pin matching only. */
function closestOnPath(path: PathPoint[], point: PathPoint) {
  if (path.length === 0) {
    return { closest: point, alongMeters: 0, distMeters: Infinity };
  }
  if (path.length === 1) {
    return {
      closest: path[0],
      alongMeters: 0,
      distMeters: haversineMeters(point, path[0]),
    };
  }

  let bestDist = Infinity;
  let bestAlong = 0;
  let bestPoint = path[0];
  let walked = 0;

  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    const ab = haversineMeters(a, b);
    const steps = Math.max(8, Math.ceil(ab / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const candidate = {
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      };
      const dist = haversineMeters(point, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestAlong = walked + ab * t;
        bestPoint = candidate;
      }
    }
    walked += ab;
  }

  return { closest: bestPoint, alongMeters: bestAlong, distMeters: bestDist };
}

/**
 * Loop-safe GPS snap: among on-route matches ahead of the car, pick the earliest
 * along-route position (exam routes revisit the same streets).
 */
function closestOnPathForward(
  path: PathPoint[],
  point: PathPoint,
  floorMeters: number,
  onRouteThresholdMeters: number,
) {
  if (path.length === 0) {
    return { closest: point, alongMeters: floorMeters, distMeters: Infinity };
  }
  if (path.length === 1) {
    return {
      closest: path[0],
      alongMeters: 0,
      distMeters: haversineMeters(point, path[0]),
    };
  }

  let globalBestDist = Infinity;
  let globalBestAlong = floorMeters;
  let globalBestPoint = path[0];
  let thresholdBestAlong: number | null = null;
  let thresholdBestDist = Infinity;
  let thresholdBestPoint = path[0];
  let walked = 0;

  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    const ab = haversineMeters(a, b);
    const steps = Math.max(8, Math.ceil(ab / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const along = walked + ab * t;
      if (along < floorMeters - 1) continue;

      const candidate = {
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      };
      const dist = haversineMeters(point, candidate);

      if (dist <= onRouteThresholdMeters) {
        if (
          thresholdBestAlong == null ||
          along < thresholdBestAlong ||
          (Math.abs(along - thresholdBestAlong) < 1 && dist < thresholdBestDist)
        ) {
          thresholdBestAlong = along;
          thresholdBestDist = dist;
          thresholdBestPoint = candidate;
        }
      }

      if (dist < globalBestDist) {
        globalBestDist = dist;
        globalBestAlong = along;
        globalBestPoint = candidate;
      }
    }
    walked += ab;
  }

  if (thresholdBestAlong != null) {
    return {
      closest: thresholdBestPoint,
      alongMeters: thresholdBestAlong,
      distMeters: thresholdBestDist,
    };
  }

  return {
    closest: globalBestPoint,
    alongMeters: globalBestAlong,
    distMeters: globalBestDist,
  };
}

function bearingDeg(from: PathPoint, to: PathPoint) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function slicePath(path: PathPoint[], alongMeters: number) {
  if (path.length < 2) {
    return { traveled: path, ahead: path };
  }

  const cum = buildCumulative(path);
  const total = cum[cum.length - 1] ?? 0;
  const clamped = Math.max(0, Math.min(alongMeters, total));

  let i = 1;
  while (i < cum.length && cum[i] < clamped) i += 1;

  const prev = path[i - 1];
  const next = path[i] ?? path[path.length - 1];
  const start = cum[i - 1] ?? 0;
  const end = cum[i] ?? start;
  const span = Math.max(end - start, 0.0001);
  const t = (clamped - start) / span;
  const split = {
    lat: prev.lat + (next.lat - prev.lat) * t,
    lng: prev.lng + (next.lng - prev.lng) * t,
  };

  return {
    traveled: [...path.slice(0, i), split],
    ahead: [split, ...path.slice(i)],
  };
}

function headingAlongAhead(ahead: PathPoint[]) {
  if (ahead.length < 2) return 0;
  const from = ahead[0];
  let to = ahead[1];
  for (let i = 1; i < ahead.length; i += 1) {
    if (haversineMeters(from, ahead[i]) > 12) {
      to = ahead[i];
      break;
    }
  }
  return bearingDeg(from, to);
}

const ON_ROUTE_THRESHOLD_M = 35;
const VOICE_ON_ROUTE_M = 120;
const MOVING_SPEED_THRESHOLD_KMH = 3;
const VOICE_CATCH_UP_M = 160;
/** Speak at the pin; this small buffer covers GPS jitter. */
const PIN_VOICE_APPROACH_M = 25;
/** Ignore pins farther ahead on the route (covers 300 m warning cues). */
const VOICE_LOOKAHEAD_M = 350;
const VOICE_PREFETCH_AHEAD_M = 80;

function isInAlongRouteSpeakWindow(remainingMeters: number) {
  return (
    remainingMeters >= -VOICE_CATCH_UP_M &&
    remainingMeters <= VOICE_LOOKAHEAD_M
  );
}

function isVoiceCueDueAtPin(options: {
  distanceToPinMeters: number;
  alongRemainingMeters: number;
  previousAlongMeters: number | null;
  currentAlongMeters: number;
  commandAlongMeters: number;
}) {
  const {
    distanceToPinMeters: dist,
    alongRemainingMeters: remaining,
    previousAlongMeters,
    currentAlongMeters,
    commandAlongMeters,
  } = options;

  // GPS/path samples can jump over the speak window — fire if the segment crossed it.
  if (previousAlongMeters != null) {
    const speakStart = commandAlongMeters - PIN_VOICE_APPROACH_M;
    const speakEnd = commandAlongMeters + VOICE_CATCH_UP_M;
    const segmentStart = Math.min(previousAlongMeters, currentAlongMeters);
    const segmentEnd = Math.max(previousAlongMeters, currentAlongMeters);
    if (segmentEnd >= speakStart && segmentStart <= speakEnd) {
      return true;
    }
  }

  if (!isInAlongRouteSpeakWindow(remaining)) {
    return false;
  }

  // Along-route position is authoritative for sequential exam cues (pin GPS may be offset).
  if (remaining <= PIN_VOICE_APPROACH_M && remaining >= -VOICE_CATCH_UP_M) {
    return true;
  }

  // Fallback: pin is on-path but along-route sampling lagged behind.
  if (dist <= PIN_VOICE_APPROACH_M) {
    return true;
  }

  return false;
}

/** Loop-safe: walk the path forward so geographically reused pins stay ordered. */
function resolveCommandsAlongRoute(
  path: PathPoint[],
  commands: SimCommand[],
): ResolvedSimCommand[] {
  if (!path.length || !commands.length) return [];

  let floorMeters = 0;

  return commands.map((command) => {
    if (
      command.alongRouteMeters != null &&
      Number.isFinite(command.alongRouteMeters)
    ) {
      floorMeters = Math.max(floorMeters, command.alongRouteMeters);
      return { ...command, alongRouteMeters: command.alongRouteMeters };
    }

    let walked = 0;
    let matchedAlong: number | null = null;
    let inMatchWindow = false;
    let windowBestDist = Number.POSITIVE_INFINITY;
    let windowBestAlong = floorMeters;

    for (let i = 0; i < path.length - 1; i += 1) {
      const segmentStart = path[i];
      const segmentEnd = path[i + 1];
      const segmentLen = haversineMeters(segmentStart, segmentEnd);
      const samples = Math.max(1, Math.ceil(segmentLen / 5));

      for (let s = 0; s <= samples; s += 1) {
        const t = s / samples;
        const along = walked + segmentLen * t;
        if (along < floorMeters - 5) continue;

        const candidate = {
          lat: segmentStart.lat + (segmentEnd.lat - segmentStart.lat) * t,
          lng: segmentStart.lng + (segmentEnd.lng - segmentStart.lng) * t,
        };
        const distToCommand = haversineMeters(candidate, command);

        if (distToCommand <= STEP_ALONG_MATCH_M) {
          inMatchWindow = true;
          if (distToCommand < windowBestDist) {
            windowBestDist = distToCommand;
            windowBestAlong = along;
          }
          continue;
        }

        if (inMatchWindow && distToCommand > windowBestDist + 5) {
          matchedAlong = windowBestAlong;
          break;
        }
      }

      if (matchedAlong != null) break;
      walked += segmentLen;
    }

    const alongRouteMeters =
      matchedAlong ??
      (inMatchWindow
        ? windowBestAlong
        : Math.max(floorMeters, closestOnPath(path, command).alongMeters));
    floorMeters = alongRouteMeters;

    return { ...command, alongRouteMeters };
  });
}

/** Drop unspoken cues the driver has passed beyond catch-up range. */
function markMissedVoiceCommands(
  resolvedCommands: ResolvedSimCommand[],
  alongMeters: number,
  spokenIds: Set<string>,
) {
  let marked = 0;
  for (const command of resolvedCommands) {
    if (!command.voiceText.trim()) continue;
    if (spokenIds.has(command.id)) continue;
    if (command.alongRouteMeters - alongMeters < -VOICE_CATCH_UP_M) {
      spokenIds.add(command.id);
      marked += 1;
    }
  }
  return marked;
}

/** Always the next unspoken command in route order (exam routes are sequential). */
function pickUpcomingCommand(
  resolvedCommands: ResolvedSimCommand[],
  alongMeters: number,
  currentPoint: PathPoint,
  spokenIds: ReadonlySet<string>,
  pendingIds: ReadonlySet<string>,
) {
  for (let i = 0; i < resolvedCommands.length; i += 1) {
    const command = resolvedCommands[i];
    if (!command.voiceText.trim()) continue;
    if (spokenIds.has(command.id) || pendingIds.has(command.id)) continue;

    const remaining = command.alongRouteMeters - alongMeters;

    const distanceToPin = haversineMeters(currentPoint, {
      lat: command.lat,
      lng: command.lng,
    });
    return {
      index: i,
      command,
      remaining,
      distanceToPin,
      inVoiceRange: distanceToPin <= PIN_VOICE_APPROACH_M,
    };
  }

  return null;
}

let activeAudio: HTMLAudioElement | null = null;
let speakEpoch = 0;
let speakChain: Promise<void> = Promise.resolve();
let audioUnlocked = false;
let keepAliveActive = false;
let navigationAudioActive = false;
const ttsUrlCache = new Map<string, string>();
let sharedAudioContext: AudioContext | null = null;
/** Dedicated silent loop — never reused for TTS (iOS requires separation). */
let keepAliveAudioElement: HTMLAudioElement | null = null;
/** TTS / voice playback only. */
let playbackAudioElement: HTMLAudioElement | null = null;

const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
/** Allow natural MP3 endings on mobile (avoid cutting off last syllables). */
const MIN_PLAYED_RATIO = 0.62;
/** Prevent GPS re-fires and fallback doubling for the same cue text. */
const AUTO_SPEAK_DEBOUNCE_MS = 8_000;
let lastAutoSpeakText = "";
let lastAutoSpeakAt = 0;

export class AudioBlockedError extends Error {
  constructor() {
    super("Audio playback blocked");
    this.name = "AudioBlockedError";
  }
}

function isAutoplayBlocked(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === "NotAllowedError" || error.name === "AbortError")
  );
}

function configureIosAudioElement(audio: HTMLAudioElement) {
  audio.setAttribute("playsinline", "true");
  audio.preload = "auto";
  (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
}

function getKeepAliveAudioElement() {
  if (typeof window === "undefined") return null;
  if (!keepAliveAudioElement) {
    keepAliveAudioElement = new Audio();
    configureIosAudioElement(keepAliveAudioElement);
  }
  return keepAliveAudioElement;
}

function getPlaybackAudioElement() {
  if (typeof window === "undefined") return null;
  if (!playbackAudioElement) {
    playbackAudioElement = new Audio();
    configureIosAudioElement(playbackAudioElement);
  }
  return playbackAudioElement;
}

async function primeAudioElement(audio: HTMLAudioElement) {
  audio.loop = false;
  audio.src = SILENT_WAV;
  audio.volume = 0.01;
  audio.muted = false;
  audio.currentTime = 0;
  await audio.play();
  audio.pause();
  audio.currentTime = 0;
}

/** Call synchronously from a user gesture (e.g. Start click) — required on iOS. */
function unlockAudioFromUserGesture(): void {
  if (typeof window === "undefined") return;

  const playback = getPlaybackAudioElement();
  const keepAlive = getKeepAliveAudioElement();
  if (!playback) return;

  playback.loop = false;
  playback.src = SILENT_WAV;
  playback.volume = 0.01;
  playback.muted = false;
  playback.currentTime = 0;

  void playback
    .play()
    .then(() => {
      playback.pause();
      playback.currentTime = 0;
      audioUnlocked = true;
      if (keepAlive) {
        keepAlive.loop = false;
        keepAlive.src = SILENT_WAV;
        keepAlive.volume = 0.01;
        keepAlive.muted = false;
        keepAlive.currentTime = 0;
        void keepAlive
          .play()
          .then(() => {
            keepAlive.pause();
            keepAlive.currentTime = 0;
          })
          .catch(() => undefined);
      }
      if (navigationAudioActive) {
        void startAudioKeepAlive();
      }
    })
    .catch(() => {
      audioUnlocked = false;
    });
}

async function resumeSharedAudioContext() {
  if (!sharedAudioContext || sharedAudioContext.state !== "suspended") return;
  try {
    await sharedAudioContext.resume();
  } catch {
    // Retry on next visibility change.
  }
}

async function startAudioKeepAlive() {
  if (!navigationAudioActive || !audioUnlocked || keepAliveActive) return;

  const audio = getKeepAliveAudioElement();
  if (!audio) return;

  audio.loop = true;
  audio.volume = 0.001;
  audio.muted = false;
  audio.src = SILENT_WAV;

  try {
    await audio.play();
    keepAliveActive = true;
  } catch {
    keepAliveActive = false;
  }
}

function stopAudioKeepAlive() {
  keepAliveActive = false;
  const audio = keepAliveAudioElement;
  if (!audio) return;
  audio.pause();
  audio.loop = false;
  audio.currentTime = 0;
  audio.removeAttribute("src");
  audio.load();
}

export async function unlockAudioPlayback(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (audioUnlocked) {
    await resumeSharedAudioContext();
    if (navigationAudioActive) {
      await startAudioKeepAlive();
    }
    return true;
  }

  let unlocked = false;

  try {
    const playback = getPlaybackAudioElement();
    const keepAlive = getKeepAliveAudioElement();
    if (playback) {
      await primeAudioElement(playback);
      unlocked = true;
    }
    if (keepAlive) {
      try {
        await primeAudioElement(keepAlive);
      } catch {
        // Playback unlock is enough; keepalive retries later.
      }
    }
  } catch {
    // Fall through to Web Audio unlock.
  }

  if (!unlocked) {
    try {
      const AudioCtx =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        sharedAudioContext ??= new AudioCtx();
        if (sharedAudioContext.state === "suspended") {
          await sharedAudioContext.resume();
        }
        const buffer = sharedAudioContext.createBuffer(1, 1, 22050);
        const source = sharedAudioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(sharedAudioContext.destination);
        source.start(0);
        source.stop(0);
        unlocked = sharedAudioContext.state === "running";
      }
    } catch {
      // Retry on next user gesture.
    }
  }

  if (unlocked) {
    audioUnlocked = true;
    if (navigationAudioActive) {
      await startAudioKeepAlive();
    }
  }
  return unlocked;
}

function stopAudio() {
  speakEpoch += 1;
  stopAudioKeepAlive();
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.loop = false;
    activeAudio.src = "";
    activeAudio = null;
  }
  if (typeof window !== "undefined") {
    window.speechSynthesis?.cancel();
  }
}

function invalidateTtsCache(text: string) {
  const key = text.trim();
  const url = ttsUrlCache.get(key);
  if (!url) return;
  URL.revokeObjectURL(url);
  ttsUrlCache.delete(key);
}

async function loadSpeechVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const synth = window.speechSynthesis;
  const existing = synth.getVoices();
  if (existing.length > 0) return existing;

  return new Promise((resolve) => {
    const finish = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", finish, { once: true });
    window.setTimeout(finish, 600);
  });
}

async function speakBrowser(text: string): Promise<boolean> {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = await loadSpeechVoices();
  // Never use an English/default voice for Georgian navigation text.
  const preferred = voices.find((voice) =>
    voice.lang.toLowerCase().startsWith("ka"),
  );
  if (!preferred) return false;

  utterance.voice = preferred;
  utterance.lang = preferred.lang;

  // iOS often truncates long Georgian utterances below ~1.0; use normal rate.
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;

  return new Promise((resolve) => {
    utterance.onend = () => resolve(true);
    utterance.onerror = () => resolve(false);
    window.setTimeout(() => synth.speak(utterance), 80);
  });
}

async function waitForAudioReady(audio: HTMLAudioElement, timeoutMs = 12_000) {
  if (audio.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const done = (handler: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeEventListener("canplaythrough", onReady);
      audio.removeEventListener("loadeddata", onReady);
      audio.removeEventListener("error", onError);
      handler();
    };
    const onReady = () => done(resolve);
    const onError = () =>
      done(() => reject(new Error("Audio load failed")));

    const timer = window.setTimeout(() => {
      if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        done(resolve);
        return;
      }
      done(() => reject(new Error("Audio load timeout")));
    }, timeoutMs);

    audio.addEventListener("canplaythrough", onReady, { once: true });
    audio.addEventListener("loadeddata", onReady, { once: true });
    audio.addEventListener("error", onError, { once: true });
    audio.load();
  });
}

async function prefetchTts(text: string, locale: RouteContentLocale) {
  const key = ttsCacheKey(text, locale);
  if (!key || ttsUrlCache.has(key)) return;

  try {
    const response = await fetch(getApiUrl("/routes/tts"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.trim(), locale }),
    });
    if (!response.ok) return;
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("audio")) return;
    const blob = await response.blob();
    if (blob.size < 64) return;
    ttsUrlCache.set(key, URL.createObjectURL(blob));
  } catch {}
}

async function speakNavigationMp3(
  text: string,
  locale: RouteContentLocale,
) {
  const epochAtStart = speakEpoch;
  const cacheKey = ttsCacheKey(text, locale);
  let url = ttsUrlCache.get(cacheKey);
  if (!url) {
    const response = await fetch(getApiUrl("/routes/tts"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, locale }),
    });

    if (!response.ok) {
      invalidateTtsCache(cacheKey);
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`TTS failed: ${response.status} ${detail}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("audio")) {
      invalidateTtsCache(cacheKey);
      throw new Error("TTS returned non-audio response");
    }

    const blob = await response.blob();
    if (blob.size < 64) {
      invalidateTtsCache(cacheKey);
      throw new Error("TTS returned empty audio");
    }
    url = URL.createObjectURL(blob);
    ttsUrlCache.set(cacheKey, url);
  }

  const audio = getPlaybackAudioElement();
  if (!audio) {
    throw new Error("Audio playback unavailable");
  }

  audio.loop = false;
  audio.volume = 1;
  audio.muted = false;
  audio.preload = "auto";
  audio.src = url;
  activeAudio = audio;

  try {
    await waitForAudioReady(audio);
  } catch (error) {
    invalidateTtsCache(cacheKey);
    throw error instanceof Error ? error : new Error("Audio load failed");
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (handler: () => void) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) activeAudio = null;
      handler();
    };

    audio.onended = () => {
      if (epochAtStart !== speakEpoch) {
        finish(() => reject(new Error("cancelled")));
        return;
      }
      const duration = audio.duration;
      const playedRatio =
        duration > 0 && Number.isFinite(duration)
          ? audio.currentTime / duration
          : 1;
      if (playedRatio < MIN_PLAYED_RATIO) {
        finish(() => reject(new Error("Audio interrupted")));
        return;
      }
      finish(resolve);
    };
    audio.onerror = () => {
      if (epochAtStart !== speakEpoch) {
        finish(() => reject(new Error("cancelled")));
        return;
      }
      invalidateTtsCache(cacheKey);
      finish(() => reject(new Error("Audio playback failed")));
    };

    const tryPlay = (attempt: number) => {
      void audio
        .play()
        .then(() => {
          if (audio.paused) {
            throw new Error("Audio paused after play");
          }
        })
        .catch((error: unknown) => {
          if (isAutoplayBlocked(error)) {
            audioUnlocked = false;
            finish(() => reject(new AudioBlockedError()));
            return;
          }
          if (attempt < 2) {
            window.setTimeout(() => tryPlay(attempt + 1), 120);
            return;
          }
          finish(() =>
            reject(
              error instanceof Error
                ? error
                : new Error("Audio playback failed"),
            ),
          );
        });
    };

    tryPlay(0);
  });

  if (navigationAudioActive && audioUnlocked) {
    await startAudioKeepAlive();
  }
}

async function speakPrompt(options: {
  voiceText: string;
  locale?: RouteContentLocale;
  action?: RouteAction;
  /** Navigation auto-cue (debounced); manual replay skips debounce. */
  autoCue?: boolean;
}) {
  const { voiceText, locale = "ka", autoCue = false } = options;
  const trimmed = voiceText.trim();
  if (!trimmed) return;

  if (autoCue) {
    const now = Date.now();
    if (
      trimmed === lastAutoSpeakText &&
      now - lastAutoSpeakAt < AUTO_SPEAK_DEBOUNCE_MS
    ) {
      return;
    }
    lastAutoSpeakText = trimmed;
    lastAutoSpeakAt = now;
  }

  const epoch = speakEpoch;
  speakChain = speakChain
    .catch(() => undefined)
    .then(async () => {
      if (epoch !== speakEpoch) throw new Error("cancelled");

      let mp3Error: unknown;
      try {
        await speakNavigationMp3(trimmed, locale);
        return;
      } catch (error) {
        if (epoch !== speakEpoch) throw new Error("cancelled");
        if (error instanceof AudioBlockedError) throw error;
        if (error instanceof Error && error.message === "cancelled") {
          throw error;
        }
        if (
          error instanceof Error &&
          error.message === "Audio interrupted"
        ) {
          throw error;
        }
        mp3Error = error;
      }

      if (await speakBrowser(trimmed)) {
        return;
      }

      const failed = mp3Error ?? new Error("Georgian voice failed");
      throw failed;
    });

  await speakChain;
}

function mapGeoError(code: number): Exclude<GeoErrorKind, null> {
  if (code === 1) return "denied";
  if (code === 2) return "unavailable";
  if (code === 3) return "timeout";
  return "unavailable";
}

export function useRouteSimulation(options: {
  routeId: string;
  path: PathPoint[];
  commands: SimCommand[];
  ttsLocale?: RouteContentLocale;
}) {
  const { routeId, path, commands, ttsLocale = "ka" } = options;
  const ttsLocaleRef = useRef(ttsLocale);
  useEffect(() => {
    ttsLocaleRef.current = ttsLocale;
  }, [ttsLocale]);
  const [running, setRunning] = useState(false);
  const [position, setPosition] = useState<PathPoint | null>(null);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [distanceAlong, setDistanceAlong] = useState(0);
  const [activeCommandIndex, setActiveCommandIndex] = useState<number | null>(
    null,
  );
  const [currentVoice, setCurrentVoice] = useState<string | null>(null);
  const [passedCount, setPassedCount] = useState(0);
  const [followCamera, setFollowCamera] = useState(false);
  const [navigationStatus, setNavigationStatus] = useState<
    "NO_ACTION" | "ACTIVE"
  >("NO_ACTION");
  const [navigationReason, setNavigationReason] = useState<
    "NOT_MOVING" | "OFF_ROUTE" | null
  >(null);
  const [geoError, setGeoError] = useState<GeoErrorKind>(null);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [aheadPath, setAheadPath] = useState<PathPoint[]>([]);
  const [traveledPath, setTraveledPath] = useState<PathPoint[]>([]);
  const [audioBlocked, setAudioBlocked] = useState(false);

  const resolvedCommands = useMemo(
    () => resolveCommandsAlongRoute(path, commands),
    [path, commands],
  );

  const spokenRef = useRef<Set<string>>(new Set());
  const pendingSpeakRef = useRef<Set<string>>(new Set());
  /** Auto navigation: one playback attempt per command until reset. */
  const attemptedAutoSpeakRef = useRef<Set<string>>(new Set());
  const lastAlongRef = useRef<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const pathRef = useRef(path);
  const commandsRef = useRef(resolvedCommands);
  const routeIdRef = useRef(routeId);
  const navTickInFlightRef = useRef(false);
  const lastNavTickTsRef = useRef(0);
  const lastFixRef = useRef<{ point: PathPoint; ts: number } | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    pathRef.current = path;
    commandsRef.current = resolvedCommands;
    routeIdRef.current = routeId;
  }, [path, resolvedCommands, routeId]);

  const cumulative = buildCumulative(path);
  const totalLength = cumulative[cumulative.length - 1] ?? 0;
  const totalCommands = commands.length;
  const progress =
    totalLength > 0
      ? Math.min(100, (distanceAlong / totalLength) * 100)
      : totalCommands > 0
        ? (passedCount / totalCommands) * 100
        : 0;

  const stopWatch = useCallback(() => {
    if (watchIdRef.current != null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    runningRef.current = false;
    navigationAudioActive = false;
    setRunning(false);
    setFollowCamera(false);
    stopWatch();
    stopAudioKeepAlive();
    void releaseWakeLock();
  }, [stopWatch]);

  const reset = useCallback(() => {
    stop();
    stopAudio();
    setDistanceAlong(0);
    setActiveCommandIndex(null);
    setCurrentVoice(null);
    setPassedCount(0);
    setNavigationStatus("NO_ACTION");
    setNavigationReason(null);
    setGeoError(null);
    setAudioBlocked(false);
    navTickInFlightRef.current = false;
    lastNavTickTsRef.current = 0;
    lastFixRef.current = null;
    lastAlongRef.current = null;
    spokenRef.current = new Set();
    pendingSpeakRef.current = new Set();
    attemptedAutoSpeakRef.current = new Set();
    lastAutoSpeakText = "";
    lastAutoSpeakAt = 0;
  }, [stop]);

  const unlockAudio = useCallback(async () => {
    unlockAudioFromUserGesture();
    const ok = audioUnlocked || (await unlockAudioPlayback());
    if (!unmountedRef.current) {
      setAudioBlocked(!ok);
    }
    return ok;
  }, []);

  const speakCurrent = useCallback(
    async (text: string, meta?: { action?: RouteAction }) => {
      if (!text.trim()) return;

      unlockAudioFromUserGesture();
      const ok = audioUnlocked || (await unlockAudioPlayback());
      if (!unmountedRef.current) {
        setAudioBlocked(!ok);
      }
      if (!ok) return;

      stopAudio();

      try {
        await speakPrompt({
          voiceText: text,
          locale: ttsLocaleRef.current,
          action: meta?.action,
        });
        if (!unmountedRef.current) {
          setAudioBlocked(false);
        }
      } catch (error) {
        if (error instanceof Error && error.message === "cancelled") return;
        if (!unmountedRef.current) {
          setAudioBlocked(error instanceof AudioBlockedError);
        }
      }
    },
    [],
  );

  const applyFix = useCallback((coords: GeolocationCoordinates, ts: number) => {
    const point = { lat: coords.latitude, lng: coords.longitude };
    setPosition(point);
    setAccuracyM(coords.accuracy);
    setGeoError(null);

    const previous = lastFixRef.current;
    let speed =
      coords.speed != null && Number.isFinite(coords.speed)
        ? Math.max(0, coords.speed) * 3.6
        : 0;

    if ((!coords.speed || coords.speed < 0) && previous) {
      const dt = Math.max((ts - previous.ts) / 1000, 0.2);
      speed = (haversineMeters(previous.point, point) / dt) * 3.6;
    }

    lastFixRef.current = { point, ts };
    setSpeedKmh(speed);

    const floorMeters = lastAlongRef.current ?? 0;
    const rawAlong = closestOnPathForward(
      pathRef.current,
      point,
      floorMeters,
      ON_ROUTE_THRESHOLD_M,
    );
    const alongMeters = Math.max(floorMeters, rawAlong.alongMeters);
    const along = { ...rawAlong, alongMeters };
    setDistanceAlong(along.alongMeters);
    const sliced = slicePath(pathRef.current, along.alongMeters);
    setAheadPath(sliced.ahead);
    setTraveledPath(sliced.traveled);

    let nextHeading = headingAlongAhead(sliced.ahead);
    if (
      speed > MOVING_SPEED_THRESHOLD_KMH &&
      coords.heading != null &&
      Number.isFinite(coords.heading) &&
      coords.heading >= 0
    ) {
      nextHeading = coords.heading;
    } else if (previous && speed > 4) {
      nextHeading = bearingDeg(previous.point, point);
    }
    setHeadingDeg(nextHeading);

    const lastAlong = lastAlongRef.current;
    const nearRouteForVoice = along.distMeters <= VOICE_ON_ROUTE_M;

    const upcoming = pickUpcomingCommand(
      commandsRef.current,
      along.alongMeters,
      point,
      spokenRef.current,
      pendingSpeakRef.current,
    );

    if (upcoming) {
      setActiveCommandIndex(upcoming.index);
      if (upcoming.command.voiceText.trim()) {
        if (upcoming.distanceToPin <= PIN_VOICE_APPROACH_M + VOICE_PREFETCH_AHEAD_M) {
          setCurrentVoice(upcoming.command.voiceText);
          void prefetchTts(upcoming.command.voiceText, ttsLocaleRef.current);
        }
      }
    } else {
      setActiveCommandIndex(null);
    }

    if (nearRouteForVoice && upcoming) {
      if (
        Boolean(upcoming.command.voiceText.trim()) &&
        !spokenRef.current.has(upcoming.command.id) &&
        !pendingSpeakRef.current.has(upcoming.command.id) &&
        !attemptedAutoSpeakRef.current.has(upcoming.command.id) &&
        isVoiceCueDueAtPin({
          distanceToPinMeters: upcoming.distanceToPin,
          alongRemainingMeters: upcoming.remaining,
          previousAlongMeters: lastAlong,
          currentAlongMeters: along.alongMeters,
          commandAlongMeters: upcoming.command.alongRouteMeters,
        })
      ) {
        const { command } = upcoming;
        pendingSpeakRef.current.add(command.id);
        attemptedAutoSpeakRef.current.add(command.id);
        setCurrentVoice(command.voiceText);
        void speakPrompt({
          voiceText: command.voiceText,
          locale: ttsLocaleRef.current,
          action: command.action,
          autoCue: true,
        })
          .then(() => {
            spokenRef.current.add(command.id);
            setPassedCount(spokenRef.current.size);
            if (!unmountedRef.current) {
              setAudioBlocked(false);
            }
          })
          .catch((error) => {
            pendingSpeakRef.current.delete(command.id);
            if (error instanceof Error && error.message === "cancelled") return;
            if (!unmountedRef.current && error instanceof AudioBlockedError) {
              setAudioBlocked(true);
              attemptedAutoSpeakRef.current.delete(command.id);
            }
            if (
              error instanceof Error &&
              error.message === "Audio interrupted"
            ) {
              spokenRef.current.add(command.id);
              setPassedCount(spokenRef.current.size);
            }
          })
          .finally(() => {
            pendingSpeakRef.current.delete(command.id);
          });
      }
    }

    if (nearRouteForVoice) {
      const missed = markMissedVoiceCommands(
        commandsRef.current,
        along.alongMeters,
        spokenRef.current,
      );
      if (missed > 0) {
        setPassedCount(spokenRef.current.size);
      }
    }

    lastAlongRef.current = along.alongMeters;

    const route = routeIdRef.current;
    if (!route || navTickInFlightRef.current || ts - lastNavTickTsRef.current < 700) {
      return;
    }

    navTickInFlightRef.current = true;
    lastNavTickTsRef.current = ts;

    void postNavigationTick(route, {
      lat: point.lat,
      lng: point.lng,
      speedKmh: speed,
      distanceAlongMeters: along.alongMeters,
      onRouteThresholdMeters: ON_ROUTE_THRESHOLD_M,
      movingSpeedThresholdKmh: MOVING_SPEED_THRESHOLD_KMH,
      locale: ttsLocaleRef.current,
    })
      .then((result) => {
        if (unmountedRef.current || !runningRef.current) return;

        setNavigationStatus(result.status);
        setNavigationReason(result.reason);
        setFollowCamera(true);
      })
      .catch(() => {
        if (unmountedRef.current) return;
        setNavigationStatus("NO_ACTION");
        setNavigationReason(null);
      })
      .finally(() => {
        navTickInFlightRef.current = false;
      });
  }, []);

  const start = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("unsupported");
      return;
    }

    runningRef.current = true;
    navigationAudioActive = true;
    setRunning(true);
    setFollowCamera(true);
    setGeoError(null);
    setAudioBlocked(false);
    unlockAudioFromUserGesture();
    void requestWakeLock();
    spokenRef.current = new Set();
    pendingSpeakRef.current = new Set();
    lastAlongRef.current = 0;

    stopWatch();
    watchIdRef.current = navigator.geolocation.watchPosition(
      (fix) => {
        if (!runningRef.current) return;
        applyFix(fix.coords, fix.timestamp);
      },
      (error) => {
        if (!runningRef.current) return;
        setGeoError(mapGeoError(error.code));
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 15000,
      },
    );

    window.setTimeout(() => {
      if (!unmountedRef.current && runningRef.current) {
        setAudioBlocked(!audioUnlocked);
      }
    }, 400);
  }, [applyFix, stopWatch]);

  useEffect(() => {
    if (!running) return;

    const restoreAudioSession = () => {
      if (document.visibilityState !== "visible" || !runningRef.current) return;

      void resumeSharedAudioContext();
      if (audioUnlocked) {
        void startAudioKeepAlive();
      }
      void requestWakeLock();
    };

    document.addEventListener("visibilitychange", restoreAudioSession);
    window.addEventListener("pageshow", restoreAudioSession);
    window.addEventListener("focus", restoreAudioSession);

    return () => {
      document.removeEventListener("visibilitychange", restoreAudioSession);
      window.removeEventListener("pageshow", restoreAudioSession);
      window.removeEventListener("focus", restoreAudioSession);
    };
  }, [running]);

  useEffect(
    () => () => {
      unmountedRef.current = true;
      navigationAudioActive = false;
      stop();
      stopAudio();
    },
    [stop],
  );

  return {
    running,
    position,
    progress,
    passedCount,
    totalCommands,
    activeCommandIndex,
    currentVoice,
    followCamera,
    navigationStatus,
    navigationReason,
    geoError,
    speedKmh,
    accuracyM,
    headingDeg,
    aheadPath,
    traveledPath,
    start,
    stop,
    reset,
    canRun: path.length >= 2 && totalLength > 0,
    audioBlocked,
    unlockAudio,
    speakCurrent,
  };
}
