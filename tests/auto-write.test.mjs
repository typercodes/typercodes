import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

async function loadModule(entryPoint) {
  const result = await build({
    entryPoints: [entryPoint],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const code = result.outputFiles[0].text;
  const url = `data:text/javascript;base64,${Buffer.from(code, "utf8").toString("base64")}`;
  return import(url);
}

const aw = await loadModule("src/lib/autoWrite.ts");

function makeSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test("robot mode produces constant delay and zero typos", () => {
  const cfg = {
    ...aw.DEFAULT_ADMIN_AUTO_WRITE,
    humanizer: false,
    wpm: 200,
    accuracy: 90,
  };
  const rng = makeSeededRng(1);
  const delays = new Set();
  for (let i = 0; i < 20; i++) {
    const step = aw.computeAutoWriteStep({
      targetChar: i % 3 === 0 ? "{" : "a",
      prevChar: "a",
      config: cfg,
      wavePhase: i * 0.4,
      rng,
    });
    delays.add(step.delayMs);
    assert.equal(step.typoChar, null);
  }
  assert.equal(delays.size, 1);
  assert.equal([...delays][0], 60);
});

test("humanized mode varies delay based on consistency and pauses on symbols/newlines", () => {
  const rngLow = makeSeededRng(7);
  const rngHigh = makeSeededRng(7);
  const lowDelays = [];
  const highDelays = [];
  for (let i = 0; i < 40; i++) {
    lowDelays.push(
      aw.computeAutoWriteStep({
        targetChar: "a",
        prevChar: "b",
        config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, wpm: 120, consistency: 50, accuracy: 100 },
        wavePhase: i * 0.3,
        rng: rngLow,
      }).delayMs
    );
    highDelays.push(
      aw.computeAutoWriteStep({
        targetChar: "a",
        prevChar: "b",
        config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, wpm: 120, consistency: 98, accuracy: 100 },
        wavePhase: i * 0.3,
        rng: rngHigh,
      }).delayMs
    );
  }
  const spread = (arr) => Math.max(...arr) - Math.min(...arr);
  assert.ok(spread(lowDelays) > spread(highDelays));

  const plainStep = aw.computeAutoWriteStep({
    targetChar: "a",
    prevChar: "b",
    config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, wpm: 120, consistency: 100, accuracy: 100 },
    wavePhase: 0,
    rng: () => 0.5,
  });
  const newlineStep = aw.computeAutoWriteStep({
    targetChar: "\n",
    prevChar: ";",
    config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, wpm: 120, consistency: 100, accuracy: 100 },
    wavePhase: 0,
    rng: () => 0.5,
  });
  const symbolStep = aw.computeAutoWriteStep({
    targetChar: "{",
    prevChar: " ",
    config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, wpm: 120, consistency: 100, accuracy: 100 },
    wavePhase: 0,
    rng: () => 0.5,
  });
  assert.ok(newlineStep.delayMs > plainStep.delayMs);
  assert.ok(symbolStep.delayMs > plainStep.delayMs);
});

test("humanized mode produces realistic QWERTY typos when accuracy < 100", () => {
  const rng = makeSeededRng(99);
  let typos = 0;
  for (let i = 0; i < 100; i++) {
    const step = aw.computeAutoWriteStep({
      targetChar: "e",
      prevChar: "t",
      config: { ...aw.DEFAULT_ADMIN_AUTO_WRITE, humanizer: true, accuracy: 85 },
      wavePhase: i * 0.2,
      rng,
    });
    if (step.typoChar) {
      typos += 1;
      assert.notEqual(step.typoChar, "e");
      assert.ok("wsdr".includes(step.typoChar), `expected QWERTY neighbor of e, got ${step.typoChar}`);
      assert.ok(step.correctionPauseMs > 0);
      assert.ok(step.recoveryPauseMs > 0);
    }
  }
  assert.ok(typos >= 5 && typos <= 30, `expected reasonable typo count, got ${typos}`);
});

test("closed-loop pacing hits target 115.20 WPM even with low accuracy and low consistency", () => {
  const snippet = "const normalize = (items: number[]) => items.filter((n) => n > 0).map((n) => n * 2);\n".repeat(12);
  for (const autoCorrectMistakes of [true, false]) {
    const cfg = {
      ...aw.DEFAULT_ADMIN_AUTO_WRITE,
      enabled: true,
      wpm: 115.2,
      humanizer: true,
      consistency: 65,
      accuracy: 91,
      autoCorrectMistakes,
      pauseOnSymbols: true,
    };
    const rng = makeSeededRng(autoCorrectMistakes ? 123 : 456);
    let elapsedMs = 0;
    let correctChars = 0;
    let idx = 0;
    let wavePhase = 0;

    while (elapsedMs < 30_000 && idx < snippet.length) {
      const targetChar = snippet[idx];
      const prevChar = idx > 0 ? snippet[idx - 1] : "";
      wavePhase += 0.22;
      const paceMultiplier = aw.computePaceMultiplier({
        targetWpm: cfg.wpm,
        correctChars,
        elapsedMs,
      });
      const step = aw.computeAutoWriteStep({
        targetChar,
        prevChar,
        charIndex: idx,
        config: cfg,
        wavePhase,
        paceMultiplier,
        rng,
      });
      if (step.typoChar && autoCorrectMistakes) {
        elapsedMs += step.correctionPauseMs + step.recoveryPauseMs + step.delayMs;
      } else if (!step.typoChar) {
        correctChars += 1;
        elapsedMs += step.delayMs;
      } else {
        elapsedMs += step.delayMs;
      }
      idx += 1;
    }
    const actualWpm = (correctChars / 5) / (elapsedMs / 60_000);
    assert.ok(
      Math.abs(actualWpm - 115.2) <= 2.5,
      `expected ~115.20 WPM (autoCorrect=${autoCorrectMistakes}), got ${actualWpm.toFixed(2)}`
    );
  }
});
