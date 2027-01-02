export interface AdminAutoWriteConfig {
  enabled: boolean;
  wpm: number;
  humanizer: boolean;
  consistency: number;
  accuracy: number;
  autoCorrectMistakes: boolean;
  pauseOnSymbols: boolean;
  countForStats: boolean;
  hiddenCountdownSec: number;
  fakeAttempts: number;
  warmupRamp: boolean;
  burstVariance: boolean;
  handErgonomics?: boolean;
  microPauses?: boolean;
  delayedTypoCatch?: boolean;
  endSprint?: boolean;
  proFastRestart?: boolean;
  stopAfterRuns: number;
}

export const DEFAULT_ADMIN_AUTO_WRITE: AdminAutoWriteConfig = {
  enabled: false,
  wpm: 118.4,
  humanizer: true,
  consistency: 84,
  accuracy: 97,
  autoCorrectMistakes: true,
  pauseOnSymbols: true,
  countForStats: false,
  hiddenCountdownSec: 0,
  fakeAttempts: 0,
  warmupRamp: true,
  burstVariance: true,
  handErgonomics: true,
  microPauses: true,
  delayedTypoCatch: true,
  endSprint: true,
  proFastRestart: true,
  stopAfterRuns: 0,
};

export interface AutoWritePreset {
  id: string;
  label: string;
  patch: Partial<AdminAutoWriteConfig>;
}

export const AUTO_WRITE_PRESETS: AutoWritePreset[] = [
  {
    id: "casual",
    label: "Casual 95.30",
    patch: {
      wpm: 95.3,
      humanizer: true,
      consistency: 79,
      accuracy: 96,
      autoCorrectMistakes: true,
      pauseOnSymbols: true,
      handErgonomics: true,
      microPauses: true,
      delayedTypoCatch: true,
      endSprint: true,
      proFastRestart: true,
    },
  },
  {
    id: "natural",
    label: "Natural 118.40",
    patch: {
      wpm: 118.4,
      humanizer: true,
      consistency: 84,
      accuracy: 97,
      autoCorrectMistakes: true,
      pauseOnSymbols: true,
      handErgonomics: true,
      microPauses: true,
      delayedTypoCatch: true,
      endSprint: true,
      proFastRestart: true,
    },
  },
  {
    id: "pro",
    label: "Pro 168.75",
    patch: {
      wpm: 168.75,
      humanizer: true,
      consistency: 90,
      accuracy: 98,
      autoCorrectMistakes: true,
      pauseOnSymbols: true,
      handErgonomics: true,
      microPauses: true,
      delayedTypoCatch: true,
      endSprint: true,
      proFastRestart: true,
    },
  },
  {
    id: "god",
    label: "God 225.50",
    patch: {
      wpm: 225.5,
      humanizer: true,
      consistency: 93,
      accuracy: 99,
      autoCorrectMistakes: true,
      pauseOnSymbols: true,
      handErgonomics: true,
      microPauses: true,
      delayedTypoCatch: false,
      endSprint: true,
      proFastRestart: true,
    },
  },
  {
    id: "robot",
    label: "Robot 260.00",
    patch: {
      wpm: 260,
      humanizer: false,
      consistency: 100,
      accuracy: 100,
      autoCorrectMistakes: false,
      pauseOnSymbols: false,
      handErgonomics: false,
      microPauses: false,
      delayedTypoCatch: false,
      endSprint: false,
      proFastRestart: true,
    },
  },
];

const QWERTY_NEIGHBORS: Record<string, string> = {
  a: "qwsz",
  b: "vghn",
  c: "xdfv",
  d: "serfcx",
  e: "wsdr",
  f: "drtgvc",
  g: "ftyhbv",
  h: "gyujnb",
  i: "ujko",
  j: "huikmn",
  k: "jiolm",
  l: "kop",
  m: "njk",
  n: "bhjm",
  o: "iklp",
  p: "ol",
  q: "wa",
  r: "edft",
  s: "awedxz",
  t: "rfgy",
  u: "yhji",
  v: "cfgb",
  w: "qase",
  x: "zsdc",
  y: "tghu",
  z: "asx",
  "0": "9p",
  "1": "2q",
  "2": "13w",
  "3": "24e",
  "4": "35r",
  "5": "46t",
  "6": "57y",
  "7": "68u",
  "8": "79i",
  "9": "80o",
};

// Left vs right hand + finger index (0=L pinky .. 3=L index, 4=R index .. 7=R pinky)
const KEY_FINGER: Record<string, number> = {
  "1": 0, q: 0, a: 0, z: 0, "`": 0, "~": 0, "!": 0,
  "2": 1, w: 1, s: 1, x: 1, "@": 1,
  "3": 2, e: 2, d: 2, c: 2, "#": 2,
  "4": 3, "5": 3, r: 3, t: 3, f: 3, g: 3, v: 3, b: 3, "$": 3, "%": 3,
  "6": 4, "7": 4, y: 4, u: 4, h: 4, j: 4, n: 4, m: 4, "^": 4, "&": 4,
  "8": 5, i: 5, k: 5, ",": 5, "<": 5, "*": 5,
  "9": 6, o: 6, l: 6, ".": 6, ">": 6, "(": 6,
  "0": 7, "-": 7, "=": 7, p: 7, "[": 7, "]": 7, "\\": 7, ";": 7, "'": 7, "/": 7,
  ")": 7, "_": 7, "+": 7, "{": 7, "}": 7, "|": 7, ":": 7, '"': 7, "?": 7,
};

const SHIFTED_SYMBOLS = new Set([
  "{", "}", "(", ")", "[", "]", "<", ">",
  ":", ";", '"', "'", "`", "!", "?", "&", "|",
  "+", "*", "=", "^", "$", "@", "#", "~", "_", "\\",
]);

export function pickNearbyTypo(targetChar: string, rng: () => number = Math.random): string {
  const lower = targetChar.toLowerCase();
  const isUpper = targetChar !== lower && targetChar === targetChar.toUpperCase();
  const neighbors = QWERTY_NEIGHBORS[lower];
  if (neighbors && neighbors.length > 0) {
    const ch = neighbors[Math.floor(rng() * neighbors.length) % neighbors.length]!;
    return isUpper ? ch.toUpperCase() : ch;
  }
  const fallbackPool = "abcdefghijklmnopqrstuvwxyz";
  const pick = fallbackPool[Math.floor(rng() * fallbackPool.length) % fallbackPool.length]!;
  return pick === lower ? (lower === "x" ? "z" : "x") : pick;
}

export interface AutoWriteStepResult {
  delayMs: number;
  typoChar: string | null;
  overshootChar: string | null;
  correctionPauseMs: number;
  recoveryPauseMs: number;
}

export function computePaceMultiplier(params: {
  targetWpm: number;
  correctChars: number;
  elapsedMs: number;
}): number {
  if (params.elapsedMs < 750 || params.correctChars < 8) return 1;
  const clampedTarget = Math.max(20, Math.min(450, Number(params.targetWpm) || 115));
  const actualWpm = (params.correctChars / 5) / (params.elapsedMs / 60_000);
  if (!Number.isFinite(actualWpm) || actualWpm <= 0) return 1;
  const ratio = actualWpm / clampedTarget;
  return Math.max(0.42, Math.min(1.75, Math.pow(ratio, 1.35)));
}

export function computeAutoWriteStep(params: {
  targetChar: string;
  prevChar?: string;
  nextChar?: string;
  charIndex?: number;
  progressRatio?: number;
  config: AdminAutoWriteConfig;
  wavePhase: number;
  paceMultiplier?: number;
  rng?: () => number;
}): AutoWriteStepResult {
  const rng = params.rng ?? Math.random;
  const clampedWpm = Math.max(20, Math.min(450, Number(params.config.wpm) || 115));
  const clampedConsistency = Math.max(40, Math.min(100, Number(params.config.consistency) || 84));
  const clampedAccuracy = Math.max(85, Math.min(100, Number(params.config.accuracy) || 97));
  const pace = Math.max(0.42, Math.min(1.75, Number(params.paceMultiplier) || 1));
  const baseMs = 60_000 / (clampedWpm * 5);

  if (!params.config.humanizer) {
    return {
      delayMs: Math.max(12, Math.round(baseMs * pace)),
      typoChar: null,
      overshootChar: null,
      correctionPauseMs: 0,
      recoveryPauseMs: 0,
    };
  }

  const corrBase = Math.min(185, Math.max(62, baseMs * 1.4));
  const recBase = Math.min(92, Math.max(32, baseMs * 0.7));
  const errorProb = clampedAccuracy < 100 ? (100 - clampedAccuracy) / 100 : 0;
  const delayedCatchEnabled = params.config.delayedTypoCatch !== false;

  let effectiveBaseMs = baseMs;
  if (errorProb > 0) {
    if (params.config.autoCorrectMistakes !== false) {
      const extraOvershootFactor = delayedCatchEnabled ? 0.35 : 0;
      const singleOverhead = corrBase + recBase + baseMs;
      const doubleOverhead = baseMs * 0.8 + corrBase + recBase * 1.65 + baseMs;
      const avgOverhead =
        (1 - extraOvershootFactor) * singleOverhead + extraOvershootFactor * doubleOverhead;
      effectiveBaseMs = Math.max(18, baseMs * 0.45, baseMs - errorProb * 0.78 * avgOverhead);
    } else {
      effectiveBaseMs = Math.max(18, baseMs * (clampedAccuracy / 100));
    }
  }

  const spread = (100 - clampedConsistency) / 100;
  // Dual-frequency organic drift simulates natural bursts and dips in human speed
  const wave =
    (Math.sin(params.wavePhase) * 0.32 + Math.sin(params.wavePhase * 0.37 + 1.3) * 0.2) * spread;
  // Triangular jitter centered around 0
  const jitter = (rng() + rng() - 1) * spread * 0.82;
  let multiplier = Math.max(0.45, Math.min(2.4, 1 + wave + jitter));

  const ch = params.targetChar;
  const prev = params.prevChar ?? "";

  if (params.config.warmupRamp !== false && typeof params.charIndex === "number" && params.charIndex < 14) {
    const warmupProgress = Math.max(0, Math.min(1, params.charIndex / 14));
    multiplier *= 1.15 - warmupProgress * 0.15;
  }

  if (params.config.endSprint !== false && typeof params.progressRatio === "number" && params.progressRatio >= 0.85) {
    multiplier *= 0.91 + rng() * 0.05;
  }

  if (params.config.burstVariance !== false) {
    if (/[a-zA-Z]/.test(ch) && /[a-zA-Z]/.test(prev)) {
      multiplier *= 0.88 + rng() * 0.08;
    } else if (ch === " ") {
      multiplier *= 0.94 + rng() * 0.18;
    }
  }

  if (params.config.handErgonomics !== false && prev && ch !== "\n" && prev !== "\n") {
    const f1 = KEY_FINGER[prev.toLowerCase()];
    const f2 = KEY_FINGER[ch.toLowerCase()];
    if (f1 !== undefined && f2 !== undefined) {
      if (prev.toLowerCase() === ch.toLowerCase()) {
        // Double-letter double tap
        multiplier *= 0.82 + rng() * 0.12;
      } else if (f1 === f2) {
        // Same-finger bigram is physically slower
        multiplier *= 1.18 + rng() * 0.17;
      } else if ((f1 < 4 && f2 >= 4) || (f1 >= 4 && f2 < 4)) {
        // Alternating-hand rollover is faster
        multiplier *= 0.78 + rng() * 0.1;
      }
    }
  }

  if (params.config.pauseOnSymbols) {
    if (ch === "\n") {
      multiplier *= 1.24 + rng() * 0.42;
    } else if (SHIFTED_SYMBOLS.has(ch)) {
      multiplier *= 1.16 + rng() * 0.28;
    } else if (prev === " " && /[a-zA-Z]/.test(ch) && rng() < 0.35) {
      multiplier *= 1.08 + rng() * 0.2;
    } else if (/[a-z]/.test(ch) && /[a-z]/.test(prev)) {
      multiplier *= 0.84 + rng() * 0.11;
    }
  }

  if (params.config.microPauses !== false) {
    // CamelCase / PascalCase mental shift pause
    if (/[a-z]/.test(prev) && /[A-Z]/.test(ch)) {
      multiplier *= 1.14 + rng() * 0.18;
    }
    // Occasional organic reading micro-pause at word or statement boundaries
    const atBoundary = prev === " " || prev === "\n" || prev === "." || prev === "(" || prev === ",";
    if (atBoundary && rng() < 0.045) {
      multiplier *= 1.45 + rng() * 0.65;
    }
  }

  const delayMs = Math.max(15, Math.round(effectiveBaseMs * multiplier * pace));
  const pausePace = Math.max(0.65, Math.min(1.35, pace));

  let typoChar: string | null = null;
  let overshootChar: string | null = null;
  let correctionPauseMs = 0;
  let recoveryPauseMs = 0;
  if (clampedAccuracy < 100 && ch !== "\n" && ch !== " ") {
    if (rng() < errorProb) {
      typoChar = pickNearbyTypo(ch, rng);
      correctionPauseMs = Math.round((corrBase * 0.72 + rng() * corrBase * 0.56) * pausePace);
      recoveryPauseMs = Math.round((recBase * 0.72 + rng() * recBase * 0.56) * pausePace);
      if (
        delayedCatchEnabled &&
        params.config.autoCorrectMistakes !== false &&
        params.nextChar &&
        params.nextChar !== "\n" &&
        rng() < 0.35
      ) {
        overshootChar = params.nextChar;
      }
    }
  }

  return {
    delayMs,
    typoChar,
    overshootChar,
    correctionPauseMs,
    recoveryPauseMs,
  };
}
