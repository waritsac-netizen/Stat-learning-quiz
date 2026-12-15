export type StatisticsScope = 'population' | 'sample';

export type ModeStatus = 'no_mode' | 'single_mode' | 'multiple_modes';

export type StatisticsErrorCode =
  | 'EMPTY_DATASET'
  | 'NON_FINITE_VALUE'
  | 'INVALID_SAMPLE_SIZE'
  | 'INVALID_QUARTILE_SAMPLE_SIZE'
  | 'INVALID_SCOPE'
  | 'INVALID_TOLERANCE';

export interface CountAndSumResult {
  count: number;
  sum: number;
  values: number[];
}

export interface MeanResult {
  mean: number;
  sum: number;
  count: number;
}

export interface MedianResult {
  median: number;
  sortedValues: number[];
  count: number;
  isEven: boolean;
  middleIndices: number[];
  middleValues: number[];
}

export interface ModeFrequencyEntry {
  value: number;
  frequency: number;
}

export interface ModeResult {
  status: ModeStatus;
  modes: number[];
  maxFrequency: number;
  frequencies: ModeFrequencyEntry[];
  sortedValues: number[];
  count: number;
}

export interface RangeResult {
  range: number;
  min: number;
  max: number;
  sortedValues: number[];
  count: number;
}

export interface DeviationTerm {
  value: number;
  deviation: number;
  squaredDeviation: number;
}

export interface VarianceResult {
  scope: StatisticsScope;
  variance: number;
  mean: number;
  sumOfSquaredDeviations: number;
  denominator: number;
  count: number;
  deviations: DeviationTerm[];
}

export interface StandardDeviationResult {
  scope: StatisticsScope;
  standardDeviation: number;
  variance: number;
  mean: number;
  sumOfSquaredDeviations: number;
  denominator: number;
  count: number;
  deviations: DeviationTerm[];
}

export interface QuartilesResult {
  method: 'median_of_halves';
  q1: number;
  q2: number;
  q3: number;
  sortedValues: number[];
  count: number;
  isEven: boolean;
  lowerHalf: number[];
  upperHalf: number[];
  lowerHalfMedianIndices: number[];
  upperHalfMedianIndices: number[];
}

export interface IqrResult {
  iqr: number;
  q1: number;
  q3: number;
  quartiles: QuartilesResult;
}

export interface SiqrResult {
  siqr: number;
  iqr: number;
  q1: number;
  q3: number;
  quartiles: QuartilesResult;
}

export interface NumericInputParseResult {
  isValid: boolean;
  value: number | null;
  normalizedInput: string;
  errorMessage: string | null;
}

export interface NumericAnswerCheckResult {
  isValid: boolean;
  isCorrect: boolean;
  submittedValue: number | null;
  expectedValue: number;
  absoluteDifference: number | null;
  tolerance: number;
  errorMessage: string | null;
}

export interface ModeAnswerCheckResult {
  isValid: boolean;
  isCorrect: boolean;
  expectedStatus: ModeStatus;
  expectedModes: number[];
  submittedModes: number[] | null;
  errorMessage: string | null;
}
