import {calculateMean, calculateMedian, sortAscending} from './core';
import type {
  DeviationTerm,
  IqrResult,
  QuartilesResult,
  RangeResult,
  SiqrResult,
  StandardDeviationResult,
  StatisticsScope,
  VarianceResult,
} from './types';
import {assertValidDataset, assertValidScope} from './validation';

/**
 * Computes Range = max(x) - min(x).
 */
export function calculateRange(values: readonly number[]): RangeResult {
  const sortedValues = sortAscending(values);
  const count = sortedValues.length;
  const min = sortedValues[0];
  const max = sortedValues[count - 1];

  return {
    range: max - min,
    min,
    max,
    sortedValues,
    count,
  };
}

/**
 * Computes population variance (denominator N) or sample variance (denominator n - 1).
 * Requires an explicit `scope` selector ("population" | "sample") and never defaults silently.
 * Rejects sample variance when n < 2.
 */
export function calculateVariance(
  values: readonly number[],
  scope: StatisticsScope,
): VarianceResult {
  const validScope = assertValidScope(scope);
  const minLength = validScope === 'sample' ? 2 : 1;
  const validated = assertValidDataset(values, {
    minLength,
    contextLabel:
      validScope === 'sample' ? 'Sample variance dataset' : 'Population variance dataset',
    minLengthCode: 'INVALID_SAMPLE_SIZE',
  });

  const {mean, count} = calculateMean(validated);
  const deviations: DeviationTerm[] = [];
  let sumOfSquaredDeviations = 0;

  for (const value of validated) {
    const deviation = value - mean;
    const squaredDeviation = deviation * deviation;
    sumOfSquaredDeviations += squaredDeviation;
    deviations.push({
      value,
      deviation,
      squaredDeviation,
    });
  }

  const denominator = validScope === 'population' ? count : count - 1;
  const variance = sumOfSquaredDeviations / denominator;

  return {
    scope: validScope,
    variance,
    mean,
    sumOfSquaredDeviations,
    denominator,
    count,
    deviations,
  };
}

/**
 * Computes population standard deviation (sigma) or sample standard deviation (s)
 * as the square root of the corresponding variance.
 * Requires an explicit `scope` selector ("population" | "sample") and never defaults silently.
 */
export function calculateStandardDeviation(
  values: readonly number[],
  scope: StatisticsScope,
): StandardDeviationResult {
  const validScope = assertValidScope(scope);
  const varianceResult = calculateVariance(values, validScope);

  return {
    scope: varianceResult.scope,
    standardDeviation: Math.sqrt(varianceResult.variance),
    variance: varianceResult.variance,
    mean: varianceResult.mean,
    sumOfSquaredDeviations: varianceResult.sumOfSquaredDeviations,
    denominator: varianceResult.denominator,
    count: varianceResult.count,
    deviations: varianceResult.deviations,
  };
}

/**
 * Computes Q1, Q2 (overall median), and Q3 using the Median of Halves convention:
 *
 * 1. Sort the complete dataset in ascending order.
 * 2. Compute the overall median (Q2).
 * 3. Split the sorted dataset into lower and upper halves:
 *    - When n is odd: exclude the single overall middle observation from both halves.
 *    - When n is even: divide the dataset into two equal halves of size n / 2.
 * 4. Q1 is the median of the lower half; Q3 is the median of the upper half.
 *
 * Requires at least 2 observations so both halves are non-empty.
 */
export function calculateQuartiles(
  values: readonly number[],
): QuartilesResult {
  const validated = assertValidDataset(values, {
    minLength: 2,
    contextLabel: 'Quartiles (Median of Halves) dataset',
    minLengthCode: 'INVALID_QUARTILE_SAMPLE_SIZE',
  });

  const sortedValues = sortAscending(validated);
  const count = sortedValues.length;
  const isEven = count % 2 === 0;
  const overallMedian = calculateMedian(sortedValues);

  let lowerHalf: number[];
  let upperHalf: number[];
  let upperStartIndex: number;

  if (isEven) {
    const halfSize = count / 2;
    lowerHalf = sortedValues.slice(0, halfSize);
    upperHalf = sortedValues.slice(halfSize);
    upperStartIndex = halfSize;
  } else {
    // Exclude the overall median element at Math.floor(count / 2) from both halves.
    const middleIndex = Math.floor(count / 2);
    lowerHalf = sortedValues.slice(0, middleIndex);
    upperHalf = sortedValues.slice(middleIndex + 1);
    upperStartIndex = middleIndex + 1;
  }

  const lowerMedian = calculateMedian(lowerHalf);
  const upperMedian = calculateMedian(upperHalf);

  return {
    method: 'median_of_halves',
    q1: lowerMedian.median,
    q2: overallMedian.median,
    q3: upperMedian.median,
    sortedValues,
    count,
    isEven,
    lowerHalf,
    upperHalf,
    lowerHalfMedianIndices: lowerMedian.middleIndices,
    upperHalfMedianIndices: upperMedian.middleIndices.map(
      (idx) => idx + upperStartIndex,
    ),
  };
}

/**
 * Computes the Interquartile Range: IQR = Q3 - Q1 (using Median of Halves quartiles).
 */
export function calculateIqr(values: readonly number[]): IqrResult {
  const quartiles = calculateQuartiles(values);
  return {
    iqr: quartiles.q3 - quartiles.q1,
    q1: quartiles.q1,
    q3: quartiles.q3,
    quartiles,
  };
}

/**
 * Computes the Semi-Interquartile Range: SIQR = IQR / 2 (using Median of Halves quartiles).
 */
export function calculateSiqr(values: readonly number[]): SiqrResult {
  const {iqr, q1, q3, quartiles} = calculateIqr(values);
  return {
    siqr: iqr / 2,
    iqr,
    q1,
    q3,
    quartiles,
  };
}
