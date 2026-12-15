import type {
  NumericAnswerCheckResult,
  NumericInputParseResult,
  StatisticsErrorCode,
  StatisticsScope,
} from './types';

export const NUMERIC_ANSWER_TOLERANCE = 0.05;

export class StatisticsValidationError extends Error {
  public readonly code: StatisticsErrorCode;

  constructor(code: StatisticsErrorCode, message: string) {
    super(message);
    this.name = 'StatisticsValidationError';
    this.code = code;
  }
}

export function assertValidDataset(
  values: readonly number[],
  options?: {
    minLength?: number;
    contextLabel?: string;
    minLengthCode?: StatisticsErrorCode;
  },
): number[] {
  const contextLabel = options?.contextLabel ?? 'Dataset';

  if (!Array.isArray(values) || values.length === 0) {
    throw new StatisticsValidationError(
      'EMPTY_DATASET',
      `${contextLabel} must not be empty.`,
    );
  }

  const normalized: number[] = [];
  for (let i = 0; i < values.length; i += 1) {
    const item = values[i];
    if (typeof item !== 'number' || !Number.isFinite(item)) {
      throw new StatisticsValidationError(
        'NON_FINITE_VALUE',
        `${contextLabel} must contain only finite numbers (invalid value at index ${i}).`,
      );
    }
    normalized.push(Object.is(item, -0) ? 0 : item);
  }

  const minLength = options?.minLength ?? 1;
  if (normalized.length < minLength) {
    const code = options?.minLengthCode ?? 'INVALID_SAMPLE_SIZE';
    throw new StatisticsValidationError(
      code,
      `${contextLabel} requires at least ${minLength} observations (received ${normalized.length}).`,
    );
  }

  return normalized;
}

export function assertValidScope(scope: StatisticsScope): StatisticsScope {
  if (scope !== 'population' && scope !== 'sample') {
    throw new StatisticsValidationError(
      'INVALID_SCOPE',
      'Explicit statistics scope ("population" or "sample") is required.',
    );
  }
  return scope;
}

/**
 * Normalizes and validates numeric user input.
 * Accepts finite decimal strings or numbers.
 * Rejects empty input, commas, NaN, Infinity, and malformed text.
 */
export function normalizeAndParseNumericInput(
  rawInput: string | number,
): NumericInputParseResult {
  if (typeof rawInput === 'number') {
    if (!Number.isFinite(rawInput)) {
      return {
        isValid: false,
        value: null,
        normalizedInput: '',
        errorMessage: 'ค่าตัวเลขต้องเป็นจำนวนจริงที่จำกัด (ไม่ใช่ NaN หรือ Infinity)',
      };
    }
    const normalizedNum = Object.is(rawInput, -0) ? 0 : rawInput;
    return {
      isValid: true,
      value: normalizedNum,
      normalizedInput: String(normalizedNum),
      errorMessage: null,
    };
  }

  if (typeof rawInput !== 'string') {
    return {
      isValid: false,
      value: null,
      normalizedInput: '',
      errorMessage: 'รูปแบบคำตอบตัวเลขไม่ถูกต้อง',
    };
  }

  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      value: null,
      normalizedInput: '',
      errorMessage: 'กรุณากรอกคำตอบเป็นตัวเลข',
    };
  }

  if (trimmed.includes(',')) {
    return {
      isValid: false,
      value: null,
      normalizedInput: trimmed,
      errorMessage: 'กรุณาใช้จุดทศนิยม (.) แทนเครื่องหมายจุลภาค (,)',
    };
  }

  // Allow standard optional sign with integer or decimal notation (e.g. 12, -3.5, .5, -.5, +4.00)
  const decimalPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
  if (!decimalPattern.test(trimmed)) {
    return {
      isValid: false,
      value: null,
      normalizedInput: trimmed,
      errorMessage: 'กรุณากรอกเฉพาะตัวเลขที่ถูกต้อง (เช่น 12 หรือ -3.25)',
    };
  }

  let normalizedString = trimmed;
  if (normalizedString.startsWith('+')) {
    normalizedString = normalizedString.slice(1);
  }
  if (normalizedString.startsWith('.')) {
    normalizedString = `0${normalizedString}`;
  } else if (normalizedString.startsWith('-.')) {
    normalizedString = `-0${normalizedString.slice(1)}`;
  }

  const parsed = Number(normalizedString);
  if (!Number.isFinite(parsed)) {
    return {
      isValid: false,
      value: null,
      normalizedInput: normalizedString,
      errorMessage: 'ค่าตัวเลขที่กรอกไม่อยู่ในช่วงที่คำนวณได้',
    };
  }

  const safeValue = Object.is(parsed, -0) ? 0 : parsed;
  return {
    isValid: true,
    value: safeValue,
    normalizedInput: safeValue === 0 ? '0' : normalizedString,
    errorMessage: null,
  };
}

/**
 * Checks whether a submitted numeric value falls within absolute tolerance of the expected value.
 * Accounts for IEEE-754 binary floating-point representation error so exact boundary differences
 * (such as |10.05 - 10| === 0.05) are accepted while values just beyond tolerance are rejected.
 */
export function isWithinNumericTolerance(
  submitted: number,
  expected: number,
  tolerance: number = NUMERIC_ANSWER_TOLERANCE,
): boolean {
  if (!Number.isFinite(submitted) || !Number.isFinite(expected)) {
    return false;
  }
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new StatisticsValidationError(
      'INVALID_TOLERANCE',
      'Tolerance must be a finite non-negative number.',
    );
  }

  const absoluteDifference = Math.abs(submitted - expected);
  const floatEpsilonMargin = Math.max(
    1e-12,
    Number.EPSILON * Math.max(1, Math.abs(submitted), Math.abs(expected)) * 16,
  );

  return absoluteDifference <= tolerance + floatEpsilonMargin;
}

export function checkNumericAnswer(
  rawInput: string | number,
  expectedValue: number,
  tolerance: number = NUMERIC_ANSWER_TOLERANCE,
): NumericAnswerCheckResult {
  if (!Number.isFinite(expectedValue)) {
    throw new StatisticsValidationError(
      'NON_FINITE_VALUE',
      'Expected numeric answer must be a finite number.',
    );
  }
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new StatisticsValidationError(
      'INVALID_TOLERANCE',
      'Tolerance must be a finite non-negative number.',
    );
  }

  const parsed = normalizeAndParseNumericInput(rawInput);
  if (!parsed.isValid || parsed.value === null) {
    return {
      isValid: false,
      isCorrect: false,
      submittedValue: null,
      expectedValue,
      absoluteDifference: null,
      tolerance,
      errorMessage: parsed.errorMessage,
    };
  }

  const absoluteDifference = Math.abs(parsed.value - expectedValue);
  const isCorrect = isWithinNumericTolerance(
    parsed.value,
    expectedValue,
    tolerance,
  );

  return {
    isValid: true,
    isCorrect,
    submittedValue: parsed.value,
    expectedValue,
    absoluteDifference,
    tolerance,
    errorMessage: null,
  };
}

/**
 * Rounds a number strictly for display purposes without mutating internal precision.
 * Preserves exact integers without unnecessary trailing decimal zeros.
 */
export function formatStatisticForDisplay(
  value: number,
  decimalPlaces: number = 2,
): string {
  if (!Number.isFinite(value)) {
    throw new StatisticsValidationError(
      'NON_FINITE_VALUE',
      'Display value must be finite.',
    );
  }
  const factor = 10 ** decimalPlaces;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  const safeRounded = Object.is(rounded, -0) ? 0 : rounded;

  if (Number.isInteger(safeRounded)) {
    return String(safeRounded);
  }
  return safeRounded.toFixed(decimalPlaces).replace(/\.?0+$/, '');
}
