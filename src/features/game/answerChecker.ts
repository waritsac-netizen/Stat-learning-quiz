import type {CalculationQuestion} from '../questions/types';
import {
  checkNumericAnswer,
  formatStatisticForDisplay,
  normalizeAndParseNumericInput,
} from '../../lib/statistics/index';

export interface CalculationSubmission {
  rawInput: string;
  noModeSelected: boolean;
}

export interface CalculationEvaluationResult {
  isValid: boolean;
  isCorrect: boolean;
  submittedDisplay: string;
  expectedDisplay: string;
  errorMessage: string | null;
}

function countDecimalPlaces(normalizedNumericString: string): number {
  const dotIndex = normalizedNumericString.indexOf('.');
  if (dotIndex === -1) {
    return 0;
  }
  return normalizedNumericString.length - dotIndex - 1;
}

export function formatExpectedAnswerForDisplay(
  question: CalculationQuestion,
): string {
  if (question.expectedAnswer.kind === 'scalar') {
    return formatStatisticForDisplay(question.expectedAnswer.value, 2);
  }
  if (question.expectedAnswer.status === 'no_mode') {
    return 'No mode (ไม่มีฐานนิยม)';
  }
  return question.expectedAnswer.modes
    .map((m) => formatStatisticForDisplay(m, 2))
    .join(', ');
}

/**
 * Validates and evaluates a student's Calculation Arena submission
 * using Module 2's statistics validation and tolerance engine as single source of truth.
 */
export function evaluateCalculationSubmission(
  question: CalculationQuestion,
  submission: CalculationSubmission,
): CalculationEvaluationResult {
  const expectedDisplay = formatExpectedAnswerForDisplay(question);

  if (question.expectedAnswer.kind === 'scalar') {
    const parsed = normalizeAndParseNumericInput(submission.rawInput);
    if (!parsed.isValid || parsed.value === null) {
      return {
        isValid: false,
        isCorrect: false,
        submittedDisplay: '',
        expectedDisplay,
        errorMessage: parsed.errorMessage ?? 'กรุณากรอกคำตอบเป็นตัวเลขที่ถูกต้อง',
      };
    }

    if (countDecimalPlaces(parsed.normalizedInput) > 2) {
      return {
        isValid: false,
        isCorrect: false,
        submittedDisplay: parsed.normalizedInput,
        expectedDisplay,
        errorMessage: 'กรุณากรอกคำตอบทศนิยมไม่เกิน 2 ตำแหน่ง',
      };
    }

    const check = checkNumericAnswer(
      parsed.value,
      question.expectedAnswer.value,
      question.tolerance,
    );

    return {
      isValid: check.isValid,
      isCorrect: check.isCorrect,
      submittedDisplay: formatStatisticForDisplay(parsed.value, 2),
      expectedDisplay,
      errorMessage: check.errorMessage,
    };
  }

  // Mode question evaluation (supports no_mode, single_mode, multiple_modes)
  if (submission.noModeSelected) {
    const isCorrect = question.expectedAnswer.status === 'no_mode';
    return {
      isValid: true,
      isCorrect,
      submittedDisplay: 'No mode (ไม่มีฐานนิยม)',
      expectedDisplay,
      errorMessage: null,
    };
  }

  const trimmed = submission.rawInput.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      isCorrect: false,
      submittedDisplay: '',
      expectedDisplay,
      errorMessage:
        'กรุณากรอกค่าฐานนิยม (คั่นด้วยจุลภาคหากมีหลายค่า) หรือเลือก "ไม่มีฐานนิยม (No mode)"',
    };
  }

  if (/^no[\s_-]*mode$/i.test(trimmed) || trimmed === 'ไม่มีฐานนิยม') {
    const isCorrect = question.expectedAnswer.status === 'no_mode';
    return {
      isValid: true,
      isCorrect,
      submittedDisplay: 'No mode (ไม่มีฐานนิยม)',
      expectedDisplay,
      errorMessage: null,
    };
  }

  const tokens = trimmed.split(',').map((token) => token.trim());
  if (tokens.some((token) => token.length === 0)) {
    return {
      isValid: false,
      isCorrect: false,
      submittedDisplay: trimmed,
      expectedDisplay,
      errorMessage:
        'รูปแบบรายการค่าฐานนิยมไม่ถูกต้อง กรุณาคั่นตัวเลขด้วยเครื่องหมายจุลภาค (เช่น 4, 9)',
    };
  }

  const parsedValues: number[] = [];
  for (const token of tokens) {
    const parsed = normalizeAndParseNumericInput(token);
    if (!parsed.isValid || parsed.value === null) {
      return {
        isValid: false,
        isCorrect: false,
        submittedDisplay: trimmed,
        expectedDisplay,
        errorMessage: `ค่า "${token}" ไม่ใช่ตัวเลขที่ถูกต้อง`,
      };
    }
    if (countDecimalPlaces(parsed.normalizedInput) > 2) {
      return {
        isValid: false,
        isCorrect: false,
        submittedDisplay: trimmed,
        expectedDisplay,
        errorMessage: 'กรุณากรอกคำตอบทศนิยมไม่เกิน 2 ตำแหน่ง',
      };
    }
    parsedValues.push(parsed.value);
  }

  const uniqueSortedSubmitted = Array.from(new Set(parsedValues)).sort(
    (a, b) => a - b,
  );
  const expectedModes = [...question.expectedAnswer.modes].sort((a, b) => a - b);

  const isCorrect =
    question.expectedAnswer.status !== 'no_mode' &&
    uniqueSortedSubmitted.length === expectedModes.length &&
    uniqueSortedSubmitted.every((val, idx) =>
      checkNumericAnswer(val, expectedModes[idx], question.tolerance).isCorrect,
    );

  return {
    isValid: true,
    isCorrect,
    submittedDisplay: uniqueSortedSubmitted
      .map((val) => formatStatisticForDisplay(val, 2))
      .join(', '),
    expectedDisplay,
    errorMessage: null,
  };
}
