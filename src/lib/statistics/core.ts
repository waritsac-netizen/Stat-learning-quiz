import type {
  CountAndSumResult,
  MeanResult,
  MedianResult,
  ModeFrequencyEntry,
  ModeResult,
  ModeStatus,
} from './types';
import {assertValidDataset} from './validation';

/**
 * Returns a new array containing all values sorted in ascending numeric order.
 * Never mutates the original input array.
 */
export function sortAscending(values: readonly number[]): number[] {
  const validated = assertValidDataset(values, {contextLabel: 'Dataset'});
  return [...validated].sort((a, b) => a - b);
}

/**
 * Computes observation count and exact arithmetic sum.
 */
export function calculateCountAndSum(
  values: readonly number[],
): CountAndSumResult {
  const validated = assertValidDataset(values, {contextLabel: 'Dataset'});
  let sum = 0;
  for (const value of validated) {
    sum += value;
  }

  return {
    count: validated.length,
    sum,
    values: [...validated],
  };
}

/**
 * Computes the arithmetic mean: sum(x) / n.
 */
export function calculateMean(values: readonly number[]): MeanResult {
  const {count, sum} = calculateCountAndSum(values);
  return {
    mean: sum / count,
    sum,
    count,
  };
}

/**
 * Computes the median from a sorted copy of the dataset.
 * - Odd n: returns the single middle observation.
 * - Even n: returns the arithmetic average of the two middle observations.
 */
export function calculateMedian(values: readonly number[]): MedianResult {
  const sortedValues = sortAscending(values);
  const count = sortedValues.length;
  const isEven = count % 2 === 0;

  if (isEven) {
    const rightIndex = count / 2;
    const leftIndex = rightIndex - 1;
    const leftValue = sortedValues[leftIndex];
    const rightValue = sortedValues[rightIndex];
    return {
      median: (leftValue + rightValue) / 2,
      sortedValues,
      count,
      isEven: true,
      middleIndices: [leftIndex, rightIndex],
      middleValues: [leftValue, rightValue],
    };
  }

  const middleIndex = Math.floor(count / 2);
  const middleValue = sortedValues[middleIndex];
  return {
    median: middleValue,
    sortedValues,
    count,
    isEven: false,
    middleIndices: [middleIndex],
    middleValues: [middleValue],
  };
}

/**
 * Computes the mode(s) of a dataset.
 * - If every distinct value occurs only once (maxFrequency === 1), returns status "no_mode" and an empty modes array.
 * - Returns all values tied for the highest frequency (> 1), sorted ascending.
 * - Distinguishes "single_mode" vs "multiple_modes".
 */
export function calculateMode(values: readonly number[]): ModeResult {
  const sortedValues = sortAscending(values);
  const count = sortedValues.length;

  const frequencyMap = new Map<number, number>();
  for (const value of sortedValues) {
    frequencyMap.set(value, (frequencyMap.get(value) ?? 0) + 1);
  }

  const frequencies: ModeFrequencyEntry[] = [];
  let maxFrequency = 0;

  for (const [value, frequency] of frequencyMap.entries()) {
    frequencies.push({value, frequency});
    if (frequency > maxFrequency) {
      maxFrequency = frequency;
    }
  }

  let status: ModeStatus;
  let modes: number[];

  if (maxFrequency <= 1) {
    status = 'no_mode';
    modes = [];
  } else {
    modes = frequencies
      .filter((entry) => entry.frequency === maxFrequency)
      .map((entry) => entry.value);
    status = modes.length === 1 ? 'single_mode' : 'multiple_modes';
  }

  return {
    status,
    modes,
    maxFrequency,
    frequencies,
    sortedValues,
    count,
  };
}
