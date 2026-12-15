import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  calculateCountAndSum,
  calculateIqr,
  calculateMean,
  calculateMedian,
  calculateMode,
  calculateQuartiles,
  calculateRange,
  calculateSiqr,
  calculateStandardDeviation,
  calculateVariance,
  checkNumericAnswer,
  formatStatisticForDisplay,
  isWithinNumericTolerance,
  normalizeAndParseNumericInput,
  NUMERIC_ANSWER_TOLERANCE,
  sortAscending,
  StatisticsValidationError,
  type StatisticsScope,
} from '../lib/statistics/index';

describe('Statistical Calculation Engine', () => {
  it('1. computes median with an odd number of values', () => {
    const result = calculateMedian([18, 4, 12, 7, 25]);
    assert.deepEqual(result.sortedValues, [4, 7, 12, 18, 25]);
    assert.equal(result.isEven, false);
    assert.equal(result.median, 12);
    assert.deepEqual(result.middleIndices, [2]);
    assert.deepEqual(result.middleValues, [12]);
  });

  it('2. computes median with an even number of values', () => {
    const result = calculateMedian([20, 5, 14, 10]);
    assert.deepEqual(result.sortedValues, [5, 10, 14, 20]);
    assert.equal(result.isEven, true);
    assert.equal(result.median, 12);
    assert.deepEqual(result.middleIndices, [1, 2]);
    assert.deepEqual(result.middleValues, [10, 14]);
  });

  it('3. sortAscending does not mutate the original input array', () => {
    const original = [42, 7, 19, 3, 28];
    const snapshot = [...original];
    const sorted = sortAscending(original);

    assert.deepEqual(sorted, [3, 7, 19, 28, 42]);
    assert.deepEqual(original, snapshot);
    assert.notEqual(sorted, original);
  });

  it('4. detects no mode when every value occurs once', () => {
    const result = calculateMode([10, 3, 8, 15, 21]);
    assert.equal(result.status, 'no_mode');
    assert.deepEqual(result.modes, []);
    assert.equal(result.maxFrequency, 1);
  });

  it('5. detects a single mode with intermediate frequency details', () => {
    const result = calculateMode([9, 4, 7, 4, 12, 4, 9]);
    assert.equal(result.status, 'single_mode');
    assert.deepEqual(result.modes, [4]);
    assert.equal(result.maxFrequency, 3);
  });

  it('6. detects multiple modes sorted ascending', () => {
    const result = calculateMode([15, 6, 15, 2, 6, 9]);
    assert.equal(result.status, 'multiple_modes');
    assert.deepEqual(result.modes, [6, 15]);
    assert.equal(result.maxFrequency, 2);
  });

  it('7. computes range, count, sum, and mean accurately', () => {
    const data = [12, 4, 9, 15, 10];
    const countSum = calculateCountAndSum(data);
    assert.equal(countSum.count, 5);
    assert.equal(countSum.sum, 50);

    const meanResult = calculateMean(data);
    assert.equal(meanResult.mean, 10);

    const rangeResult = calculateRange(data);
    assert.equal(rangeResult.min, 4);
    assert.equal(rangeResult.max, 15);
    assert.equal(rangeResult.range, 11);
  });

  it('8. computes population variance and standard deviation using denominator N', () => {
    // Values: [2, 4, 4, 4, 5, 5, 7, 9] -> mean = 5, sumSqDev = 32, N = 8
    // Population variance = 32 / 8 = 4, Population SD = 2
    const data = [2, 4, 4, 4, 5, 5, 7, 9];
    const varianceResult = calculateVariance(data, 'population');
    const sdResult = calculateStandardDeviation(data, 'population');

    assert.equal(varianceResult.scope, 'population');
    assert.equal(varianceResult.mean, 5);
    assert.equal(varianceResult.sumOfSquaredDeviations, 32);
    assert.equal(varianceResult.denominator, 8);
    assert.equal(varianceResult.variance, 4);

    assert.equal(sdResult.scope, 'population');
    assert.equal(sdResult.variance, 4);
    assert.equal(sdResult.standardDeviation, 2);
  });

  it('9. computes sample variance and standard deviation using denominator n - 1', () => {
    // Values: [10, 12, 23, 23, 16, 23, 21, 16] -> mean = 18, sumSqDev = 192, n = 8
    // Sample variance = 192 / 7 = 27.428571428571427, Sample SD = sqrt(192 / 7)
    const data = [10, 12, 23, 23, 16, 23, 21, 16];
    const varianceResult = calculateVariance(data, 'sample');
    const sdResult = calculateStandardDeviation(data, 'sample');

    const expectedVariance = 192 / 7;
    const expectedSd = Math.sqrt(expectedVariance);

    assert.equal(varianceResult.scope, 'sample');
    assert.equal(varianceResult.mean, 18);
    assert.equal(varianceResult.sumOfSquaredDeviations, 192);
    assert.equal(varianceResult.denominator, 7);
    assert.equal(varianceResult.variance, expectedVariance);

    assert.equal(sdResult.scope, 'sample');
    assert.equal(sdResult.standardDeviation, expectedSd);
  });

  it('10. computes quartiles using Median of Halves with an odd number of observations', () => {
    // Sorted: [3, 5, 7, 8, 12, 13, 14, 18, 21] (n = 9)
    // Overall median Q2 = 12 (excluded from both halves)
    // Lower half: [3, 5, 7, 8] -> Q1 = (5 + 7) / 2 = 6
    // Upper half: [13, 14, 18, 21] -> Q3 = (14 + 18) / 2 = 16
    const result = calculateQuartiles([14, 3, 18, 8, 21, 5, 12, 7, 13]);

    assert.equal(result.method, 'median_of_halves');
    assert.equal(result.isEven, false);
    assert.deepEqual(result.lowerHalf, [3, 5, 7, 8]);
    assert.deepEqual(result.upperHalf, [13, 14, 18, 21]);
    assert.equal(result.q1, 6);
    assert.equal(result.q2, 12);
    assert.equal(result.q3, 16);
    assert.deepEqual(result.lowerHalfMedianIndices, [1, 2]);
    assert.deepEqual(result.upperHalfMedianIndices, [6, 7]);
  });

  it('11. computes quartiles using Median of Halves with an even number of observations', () => {
    // Sorted: [6, 7, 15, 36, 39, 40, 41, 42, 43, 47] (n = 10)
    // Lower half: [6, 7, 15, 36, 39] -> Q1 = 15
    // Upper half: [40, 41, 42, 43, 47] -> Q3 = 42
    // Q2 = (39 + 40) / 2 = 39.5
    const result = calculateQuartiles([40, 7, 43, 15, 6, 47, 36, 42, 39, 41]);

    assert.equal(result.method, 'median_of_halves');
    assert.equal(result.isEven, true);
    assert.deepEqual(result.lowerHalf, [6, 7, 15, 36, 39]);
    assert.deepEqual(result.upperHalf, [40, 41, 42, 43, 47]);
    assert.equal(result.q1, 15);
    assert.equal(result.q2, 39.5);
    assert.equal(result.q3, 42);
    assert.deepEqual(result.lowerHalfMedianIndices, [2]);
    assert.deepEqual(result.upperHalfMedianIndices, [7]);
  });

  it('12. computes IQR and SIQR from Median of Halves quartiles', () => {
    // Using odd n=7: [1, 2, 3, 4, 5, 6, 7]
    // Lower half: [1, 2, 3] -> Q1 = 2; Upper half: [5, 6, 7] -> Q3 = 6
    // IQR = 6 - 2 = 4; SIQR = 4 / 2 = 2
    const data = [7, 1, 5, 3, 2, 6, 4];
    const iqrResult = calculateIqr(data);
    const siqrResult = calculateSiqr(data);

    assert.equal(iqrResult.q1, 2);
    assert.equal(iqrResult.q3, 6);
    assert.equal(iqrResult.iqr, 4);

    assert.equal(siqrResult.iqr, 4);
    assert.equal(siqrResult.siqr, 2);
  });

  it('13. numeric tolerance accepts exact boundary difference of 0.05', () => {
    assert.equal(NUMERIC_ANSWER_TOLERANCE, 0.05);
    assert.equal(isWithinNumericTolerance(10.05, 10), true);
    assert.equal(isWithinNumericTolerance(9.95, 10), true);
    assert.equal(isWithinNumericTolerance(1.05, 1), true);

    const upperCheck = checkNumericAnswer('10.05', 10);
    assert.equal(upperCheck.isValid, true);
    assert.equal(upperCheck.isCorrect, true);

    const lowerCheck = checkNumericAnswer('9.95', 10);
    assert.equal(lowerCheck.isValid, true);
    assert.equal(lowerCheck.isCorrect, true);
  });

  it('14. numeric tolerance rejects values just beyond 0.05', () => {
    assert.equal(isWithinNumericTolerance(10.0501, 10), false);
    assert.equal(isWithinNumericTolerance(9.9499, 10), false);
    assert.equal(isWithinNumericTolerance(10.051, 10), false);

    const upperCheck = checkNumericAnswer('10.0501', 10);
    assert.equal(upperCheck.isValid, true);
    assert.equal(upperCheck.isCorrect, false);

    const lowerCheck = checkNumericAnswer('9.9499', 10);
    assert.equal(lowerCheck.isValid, true);
    assert.equal(lowerCheck.isCorrect, false);
  });

  it('15. rejects invalid numeric input and normalizes valid numeric strings', () => {
    const invalidInputs = [
      '',
      '   ',
      'abc',
      '12.3.4',
      '1,25',
      'NaN',
      'Infinity',
      '-Infinity',
      '15px',
      '1e500',
    ];

    for (const raw of invalidInputs) {
      const parsed = normalizeAndParseNumericInput(raw);
      assert.equal(parsed.isValid, false, `Expected "${raw}" to be invalid`);
      assert.equal(parsed.value, null);
      assert.ok(parsed.errorMessage);

      const checked = checkNumericAnswer(raw, 10);
      assert.equal(checked.isValid, false);
      assert.equal(checked.isCorrect, false);
    }

    assert.equal(normalizeAndParseNumericInput(Number.NaN).isValid, false);
    assert.equal(normalizeAndParseNumericInput(Number.POSITIVE_INFINITY).isValid, false);

    const validTrimmed = normalizeAndParseNumericInput('  -3.25  ');
    assert.equal(validTrimmed.isValid, true);
    assert.equal(validTrimmed.value, -3.25);

    const validLeadingDot = normalizeAndParseNumericInput('.5');
    assert.equal(validLeadingDot.isValid, true);
    assert.equal(validLeadingDot.value, 0.5);
    assert.equal(validLeadingDot.normalizedInput, '0.5');

    assert.equal(formatStatisticForDisplay(12.0), '12');
    assert.equal(formatStatisticForDisplay(27.4285714), '27.43');
  });

  it('16. rejects empty datasets and non-finite dataset elements', () => {
    const empty: number[] = [];

    assert.throws(
      () => calculateMean(empty),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );
    assert.throws(
      () => calculateMedian(empty),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );
    assert.throws(
      () => calculateMode(empty),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );
    assert.throws(
      () => calculateRange(empty),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );
    assert.throws(
      () => calculateVariance(empty, 'population'),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );
    assert.throws(
      () => calculateQuartiles(empty),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'EMPTY_DATASET',
    );

    assert.throws(
      () => calculateMean([1, Number.NaN, 3]),
      (err: unknown) =>
        err instanceof StatisticsValidationError &&
        err.code === 'NON_FINITE_VALUE',
    );
    assert.throws(
      () => calculateRange([1, Number.POSITIVE_INFINITY]),
      (err: unknown) =>
        err instanceof StatisticsValidationError &&
        err.code === 'NON_FINITE_VALUE',
    );
  });

  it('17. rejects sample variance/SD and quartiles when sample size is below 2, and requires explicit scope', () => {
    assert.throws(
      () => calculateVariance([42], 'sample'),
      (err: unknown) =>
        err instanceof StatisticsValidationError &&
        err.code === 'INVALID_SAMPLE_SIZE',
    );
    assert.throws(
      () => calculateStandardDeviation([42], 'sample'),
      (err: unknown) =>
        err instanceof StatisticsValidationError &&
        err.code === 'INVALID_SAMPLE_SIZE',
    );

    // Population variance/SD with n = 1 is mathematically defined (variance = 0, SD = 0)
    const singlePop = calculateVariance([42], 'population');
    assert.equal(singlePop.variance, 0);

    // Median of Halves quartiles require at least 2 observations
    assert.throws(
      () => calculateQuartiles([42]),
      (err: unknown) =>
        err instanceof StatisticsValidationError &&
        err.code === 'INVALID_QUARTILE_SAMPLE_SIZE',
    );

    // Explicit scope selector is required at runtime as well as compile time
    assert.throws(
      () => calculateVariance([1, 2, 3], undefined as unknown as StatisticsScope),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'INVALID_SCOPE',
    );
    assert.throws(
      () =>
        calculateStandardDeviation(
          [1, 2, 3],
          'invalid' as unknown as StatisticsScope,
        ),
      (err: unknown) =>
        err instanceof StatisticsValidationError && err.code === 'INVALID_SCOPE',
    );
  });
});
