import {calculateCountAndSum, calculateMode} from '../../lib/statistics/index';
import type {ModeStatus} from '../../lib/statistics/index';
import type {RandomSource} from './random';

export interface UniqueDatasetOptions {
  requireIntegerMean?: boolean;
}

/**
 * Generates a shuffled array of strictly unique integers within [minVal, maxVal].
 * Prevents accidental duplicate ties in non-mode questions.
 */
export function generateUniqueDataset(
  rng: RandomSource,
  size: number,
  minVal: number,
  maxVal: number,
  options?: UniqueDatasetOptions,
): number[] {
  if (size < 5 || size > 9) {
    throw new Error(`Dataset size must be between 5 and 9 (received ${size}).`);
  }
  const availableSpan = maxVal - minVal + 1;
  if (availableSpan < size + 2) {
    throw new Error('Value range is too narrow to sample unique integers safely.');
  }

  const chosen = new Set<number>();
  const targetInitial = options?.requireIntegerMean ? size - 1 : size;

  while (chosen.size < targetInitial) {
    chosen.add(rng.int(minVal, maxVal));
  }

  const values = Array.from(chosen);

  if (options?.requireIntegerMean) {
    const {sum} = calculateCountAndSum(values);
    const remainder = ((sum % size) + size) % size;
    const neededMod = (size - remainder) % size;

    // Find an unused integer congruent to neededMod (mod size) near the range.
    const candidates: number[] = [];
    for (let v = minVal; v <= maxVal + size; v += 1) {
      if (((v % size) + size) % size === neededMod && !chosen.has(v)) {
        candidates.push(v);
      }
    }

    if (candidates.length > 0) {
      values.push(rng.pick(candidates));
    } else {
      let fallback = maxVal + 1;
      while (chosen.has(fallback) || ((fallback % size) + size) % size !== neededMod) {
        fallback += 1;
      }
      values.push(fallback);
    }
  }

  return rng.shuffle(values);
}

/**
 * Generates an integer dataset with a deliberate Mode classification
 * verified via Module 2's calculateMode engine.
 */
export function generateModeDataset(
  rng: RandomSource,
  targetStatus: ModeStatus,
  size: number,
  minVal: number = 1,
  maxVal: number = 25,
): number[] {
  if (size < 5 || size > 9) {
    throw new Error(`Dataset size must be between 5 and 9 (received ${size}).`);
  }

  for (let attempt = 0; attempt < 25; attempt += 1) {
    let dataset: number[] = [];

    if (targetStatus === 'no_mode') {
      dataset = generateUniqueDataset(rng, size, minVal, maxVal);
    } else if (targetStatus === 'single_mode') {
      const modeRepeat = size >= 7 ? rng.pick([2, 3]) : 2;
      const distinctCount = size - modeRepeat + 1;
      const baseDistinct = generateUniqueDataset(rng, Math.max(5, distinctCount), minVal, maxVal).slice(
        0,
        distinctCount,
      );
      const modeValue = baseDistinct[0];
      dataset = [...baseDistinct];
      for (let i = 1; i < modeRepeat; i += 1) {
        dataset.push(modeValue);
      }
    } else {
      // multiple_modes: 2 modes (or 3 modes if size >= 8) each occurring twice
      const modeCount = size >= 8 && rng.next() > 0.5 ? 3 : 2;
      const repeatPerMode = 2;
      const fillerCount = size - modeCount * repeatPerMode;
      const distinctNeeded = modeCount + Math.max(0, fillerCount);
      const distinctPool = generateUniqueDataset(
        rng,
        Math.max(5, distinctNeeded),
        minVal,
        maxVal,
      ).slice(0, distinctNeeded);

      dataset = [];
      for (let m = 0; m < modeCount; m += 1) {
        for (let r = 0; r < repeatPerMode; r += 1) {
          dataset.push(distinctPool[m]);
        }
      }
      for (let f = modeCount; f < distinctNeeded; f += 1) {
        dataset.push(distinctPool[f]);
      }
    }

    const shuffled = rng.shuffle(dataset);
    const modeResult = calculateMode(shuffled);
    if (modeResult.status === targetStatus && shuffled.length === size) {
      return shuffled;
    }
  }

  throw new Error(`Failed to generate valid "${targetStatus}" dataset of size ${size}.`);
}

/**
 * Generates a dataset of 5-9 integers containing one clear high or low outlier
 * alongside a tight cluster of unique integers.
 */
export function generateOutlierDataset(
  rng: RandomSource,
  size: number,
  clusterMin: number = 10,
  clusterMax: number = 24,
): number[] {
  if (size < 5 || size > 9) {
    throw new Error(`Dataset size must be between 5 and 9 (received ${size}).`);
  }

  const cluster = generateUniqueDataset(rng, size - 1, clusterMin, clusterMax);
  const highOutlier = rng.next() >= 0.3;
  const outlier = highOutlier
    ? clusterMax + rng.int(28, 52)
    : Math.max(1, clusterMin - rng.int(8, 12));

  const combined = [...cluster, outlier];
  // Ensure outlier is strictly distinct from cluster
  if (new Set(combined).size !== combined.length) {
    return generateOutlierDataset(rng, size, clusterMin, clusterMax);
  }
  return rng.shuffle(combined);
}
