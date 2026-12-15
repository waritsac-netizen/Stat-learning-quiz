import {
  calculateIqr,
  calculateMean,
  calculateMedian,
  calculateMode,
  calculateQuartiles,
  calculateRange,
  calculateSiqr,
  calculateStandardDeviation,
  calculateVariance,
} from '../../lib/statistics/index';
import type {
  CalculationQuestion,
  ConceptOptionLabel,
  ConceptQuestion,
  QuestionValidationResult,
} from './types';

const VALID_OPTION_LABELS: readonly ConceptOptionLabel[] = ['A', 'B', 'C', 'D'];
const SCALAR_RECHECK_EPSILON = 1e-12;

export function validateCalculationQuestion(
  question: CalculationQuestion,
): QuestionValidationResult {
  const errors: string[] = [];

  if (!question.id || question.id.trim().length === 0) {
    errors.push('Calculation question must have a non-empty id.');
  }
  if (!question.prompt || question.prompt.trim().length === 0) {
    errors.push('Calculation question must have a non-empty prompt.');
  }
  if (!question.hint || question.hint.trim().length === 0) {
    errors.push('Calculation question must have a non-empty hint.');
  }
  if (!Array.isArray(question.dataset) || question.dataset.length === 0) {
    errors.push('Dataset must be a non-empty array.');
    return {isValid: false, errors};
  }

  for (let i = 0; i < question.dataset.length; i += 1) {
    if (
      typeof question.dataset[i] !== 'number' ||
      !Number.isFinite(question.dataset[i])
    ) {
      errors.push(`Dataset contains non-finite value at index ${i}.`);
    }
  }

  if (
    (question.measure === 'sample_variance' ||
      question.measure === 'sample_sd' ||
      question.measure === 'q1' ||
      question.measure === 'q3' ||
      question.measure === 'iqr' ||
      question.measure === 'siqr') &&
    question.dataset.length < 2
  ) {
    errors.push(
      `Measure "${question.measure}" requires at least 2 observations.`,
    );
  }

  // Explicit Population / Sample check for Variance & SD
  if (
    question.measure === 'population_variance' ||
    question.measure === 'population_sd'
  ) {
    if (question.scope !== 'population') {
      errors.push(
        `Measure "${question.measure}" must specify scope="population".`,
      );
    }
    if (
      !/population|ประชากร/i.test(question.prompt)
    ) {
      errors.push(
        `Question prompt for "${question.measure}" must explicitly state Population.`,
      );
    }
  }

  if (
    question.measure === 'sample_variance' ||
    question.measure === 'sample_sd'
  ) {
    if (question.scope !== 'sample') {
      errors.push(
        `Measure "${question.measure}" must specify scope="sample".`,
      );
    }
    if (
      !/sample|ตัวอย่าง/i.test(question.prompt)
    ) {
      errors.push(
        `Question prompt for "${question.measure}" must explicitly state Sample.`,
      );
    }
  }

  // Quartile convention check
  if (
    question.measure === 'q1' ||
    question.measure === 'q3' ||
    question.measure === 'iqr' ||
    question.measure === 'siqr'
  ) {
    const combinedGuidance = `${question.instructions ?? ''} ${question.solutionMetadata.conventionNote ?? ''}`;
    if (!/Median of Halves/i.test(combinedGuidance)) {
      errors.push(
        `Quartile question "${question.measure}" must state the Median of Halves convention.`,
      );
    }
  }

  if (errors.length > 0) {
    return {isValid: false, errors};
  }

  // Recalculate expected answer via Module 2 single source of truth
  try {
    switch (question.measure) {
      case 'mean': {
        const res = calculateMean(question.dataset);
        verifyScalarExpected(question, res.mean, errors);
        break;
      }
      case 'median': {
        const res = calculateMedian(question.dataset);
        verifyScalarExpected(question, res.median, errors);
        break;
      }
      case 'mode': {
        const res = calculateMode(question.dataset);
        if (question.expectedAnswer.kind !== 'mode') {
          errors.push('Mode question expectedAnswer must have kind="mode".');
        } else {
          if (question.expectedAnswer.status !== res.status) {
            errors.push(
              `Mode status mismatch: expected "${res.status}", got "${question.expectedAnswer.status}".`,
            );
          }
          if (
            question.expectedAnswer.modes.length !== res.modes.length ||
            question.expectedAnswer.modes.some((v, idx) => v !== res.modes[idx])
          ) {
            errors.push(
              `Mode values mismatch: expected [${res.modes.join(', ')}], got [${question.expectedAnswer.modes.join(', ')}].`,
            );
          }
          if (res.status === 'no_mode' && question.expectedAnswer.modes.length !== 0) {
            errors.push('No-mode question must have an empty modes array.');
          }
          if (res.status === 'single_mode' && question.expectedAnswer.modes.length !== 1) {
            errors.push('Single-mode question must have exactly 1 mode value.');
          }
          if (res.status === 'multiple_modes' && question.expectedAnswer.modes.length < 2) {
            errors.push('Multiple-modes question must have at least 2 mode values.');
          }
        }
        break;
      }
      case 'range': {
        const res = calculateRange(question.dataset);
        verifyScalarExpected(question, res.range, errors);
        break;
      }
      case 'population_variance': {
        const res = calculateVariance(question.dataset, 'population');
        verifyScalarExpected(question, res.variance, errors);
        break;
      }
      case 'sample_variance': {
        const res = calculateVariance(question.dataset, 'sample');
        verifyScalarExpected(question, res.variance, errors);
        break;
      }
      case 'population_sd': {
        const res = calculateStandardDeviation(question.dataset, 'population');
        verifyScalarExpected(question, res.standardDeviation, errors);
        break;
      }
      case 'sample_sd': {
        const res = calculateStandardDeviation(question.dataset, 'sample');
        verifyScalarExpected(question, res.standardDeviation, errors);
        break;
      }
      case 'q1': {
        const res = calculateQuartiles(question.dataset);
        verifyScalarExpected(question, res.q1, errors);
        break;
      }
      case 'q3': {
        const res = calculateQuartiles(question.dataset);
        verifyScalarExpected(question, res.q3, errors);
        break;
      }
      case 'iqr': {
        const res = calculateIqr(question.dataset);
        verifyScalarExpected(question, res.iqr, errors);
        break;
      }
      case 'siqr': {
        const res = calculateSiqr(question.dataset);
        verifyScalarExpected(question, res.siqr, errors);
        break;
      }
    }
  } catch (error) {
    errors.push(
      error instanceof Error
        ? `Calculation engine error: ${error.message}`
        : 'Unknown calculation engine error.',
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

function verifyScalarExpected(
  question: CalculationQuestion,
  recomputedValue: number,
  errors: string[],
): void {
  if (!Number.isFinite(recomputedValue)) {
    errors.push('Recomputed statistical value is not finite.');
    return;
  }
  if (question.expectedAnswer.kind !== 'scalar') {
    errors.push(
      `Scalar measure "${question.measure}" must have expectedAnswer.kind="scalar".`,
    );
    return;
  }
  if (!Number.isFinite(question.expectedAnswer.value)) {
    errors.push('Expected scalar answer is not finite.');
    return;
  }
  if (
    Math.abs(question.expectedAnswer.value - recomputedValue) >
    SCALAR_RECHECK_EPSILON
  ) {
    errors.push(
      `Expected answer ${question.expectedAnswer.value} does not match Module 2 output ${recomputedValue}.`,
    );
  }
}

export function validateConceptQuestion(
  question: ConceptQuestion,
): QuestionValidationResult {
  const errors: string[] = [];

  if (!question.id || question.id.trim().length === 0) {
    errors.push('Concept question must have a non-empty id.');
  }
  if (!question.templateId || question.templateId.trim().length === 0) {
    errors.push('Concept question must have a non-empty templateId.');
  }
  if (!question.prompt || question.prompt.trim().length === 0) {
    errors.push('Concept question must have a non-empty prompt.');
  }
  if (!question.explanation || question.explanation.trim().length === 0) {
    errors.push('Concept question must have a non-empty explanation.');
  }
  if (!question.hint || question.hint.trim().length === 0) {
    errors.push('Concept question must have a non-empty hint.');
  }

  if (!Array.isArray(question.options) || question.options.length !== 4) {
    errors.push('Concept question must have exactly 4 options.');
    return {isValid: false, errors};
  }

  const seenLabels = new Set<ConceptOptionLabel>();
  const seenTexts = new Set<string>();

  for (let i = 0; i < question.options.length; i += 1) {
    const opt = question.options[i];
    const expectedLabel = VALID_OPTION_LABELS[i];
    if (opt.label !== expectedLabel) {
      errors.push(
        `Option at index ${i} must have label "${expectedLabel}", got "${opt.label}".`,
      );
    }
    seenLabels.add(opt.label);

    const normalizedText = opt.text.trim();
    if (normalizedText.length === 0) {
      errors.push(`Option ${opt.label} must not be empty.`);
    } else if (seenTexts.has(normalizedText)) {
      errors.push(`Duplicate option text detected: "${normalizedText}".`);
    } else {
      seenTexts.add(normalizedText);
    }
  }

  if (seenLabels.size !== 4) {
    errors.push('Concept question must contain unique labels A, B, C, and D.');
  }

  const matchingCorrectOptions = question.options.filter(
    (opt) => opt.label === question.correctOption,
  );
  if (
    !VALID_OPTION_LABELS.includes(question.correctOption) ||
    matchingCorrectOptions.length !== 1
  ) {
    errors.push(
      `Invalid correctOption "${String(question.correctOption)}". Must match exactly one of A, B, C, D.`,
    );
  }

  if (question.dataset !== undefined) {
    if (!Array.isArray(question.dataset) || question.dataset.length === 0) {
      errors.push('Optional concept question dataset must be non-empty.');
    } else if (
      question.dataset.some((v) => typeof v !== 'number' || !Number.isFinite(v))
    ) {
      errors.push('Concept question dataset contains non-finite values.');
    }
  }

  // Ensure Sample/Population questions explicitly state Sample or Population
  if (question.conceptCategory === 'sample_vs_population') {
    if (
      !/sample|population|ตัวอย่าง|ประชากร/i.test(question.prompt)
    ) {
      errors.push(
        'Sample vs Population concept question must explicitly mention Sample or Population.',
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
