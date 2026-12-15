import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  CONCEPT_TEMPLATES,
  generateCalculationQuestion,
  generateConceptQuestion,
  generateQuestionSession,
  validateCalculationQuestion,
  validateConceptQuestion,
  type CalculationMeasure,
  type CalculationQuestion,
  type ConceptQuestion,
} from '../features/questions/index';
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
  type ModeStatus,
} from '../lib/statistics/index';
import type {Difficulty, TopicSelection} from '../types/game';

const ALL_MEASURES: CalculationMeasure[] = [
  'mean',
  'median',
  'mode',
  'range',
  'population_variance',
  'sample_variance',
  'population_sd',
  'sample_sd',
  'q1',
  'q3',
  'iqr',
  'siqr',
];

const ALL_TOPICS: TopicSelection[] = ['central_tendency', 'variability', 'mixed'];
const ALL_DIFFICULTIES: Difficulty[] = ['basic', 'intermediate', 'advanced'];

function recheckCalculationAgainstEngine(q: CalculationQuestion): void {
  assert.ok(q.dataset.length >= 5 && q.dataset.length <= 9);
  assert.ok(q.dataset.every((v) => Number.isFinite(v)));

  switch (q.measure) {
    case 'mean': {
      const expected = calculateMean(q.dataset).mean;
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'median': {
      const expected = calculateMedian(q.dataset).median;
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'mode': {
      const expected = calculateMode(q.dataset);
      assert.equal(q.expectedAnswer.kind, 'mode');
      assert.equal(q.expectedAnswer.status, expected.status);
      assert.deepEqual(q.expectedAnswer.modes, expected.modes);
      break;
    }
    case 'range': {
      const expected = calculateRange(q.dataset).range;
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'population_variance': {
      const expected = calculateVariance(q.dataset, 'population').variance;
      assert.equal(q.scope, 'population');
      assert.match(q.prompt, /Population|ประชากร/i);
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'sample_variance': {
      const expected = calculateVariance(q.dataset, 'sample').variance;
      assert.equal(q.scope, 'sample');
      assert.ok(q.dataset.length >= 2);
      assert.match(q.prompt, /Sample|ตัวอย่าง/i);
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'population_sd': {
      const expected = calculateStandardDeviation(
        q.dataset,
        'population',
      ).standardDeviation;
      assert.equal(q.scope, 'population');
      assert.match(q.prompt, /Population|ประชากร/i);
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'sample_sd': {
      const expected = calculateStandardDeviation(
        q.dataset,
        'sample',
      ).standardDeviation;
      assert.equal(q.scope, 'sample');
      assert.ok(q.dataset.length >= 2);
      assert.match(q.prompt, /Sample|ตัวอย่าง/i);
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'q1': {
      const expected = calculateQuartiles(q.dataset).q1;
      assert.match(
        `${q.instructions} ${q.solutionMetadata.conventionNote ?? ''}`,
        /Median of Halves/i,
      );
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'q3': {
      const expected = calculateQuartiles(q.dataset).q3;
      assert.match(
        `${q.instructions} ${q.solutionMetadata.conventionNote ?? ''}`,
        /Median of Halves/i,
      );
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'iqr': {
      const expected = calculateIqr(q.dataset).iqr;
      assert.match(
        `${q.instructions} ${q.solutionMetadata.conventionNote ?? ''}`,
        /Median of Halves/i,
      );
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
    case 'siqr': {
      const expected = calculateSiqr(q.dataset).siqr;
      assert.match(
        `${q.instructions} ${q.solutionMetadata.conventionNote ?? ''}`,
        /Median of Halves/i,
      );
      assert.equal(q.expectedAnswer.kind, 'scalar');
      assert.ok(Math.abs(q.expectedAnswer.value - expected) <= 1e-12);
      break;
    }
  }
}

describe('Module 3 — Question Generator', () => {
  it('generates and independently validates all 12 calculation question template families', () => {
    for (let idx = 0; idx < ALL_MEASURES.length; idx += 1) {
      const measure = ALL_MEASURES[idx];
      const topic =
        measure === 'mean' || measure === 'median' || measure === 'mode'
          ? 'central_tendency'
          : 'variability';

      for (const difficulty of ALL_DIFFICULTIES) {
        const question = generateCalculationQuestion({
          topic,
          difficulty,
          measure,
          seed: 1000 + idx * 17 + difficulty.length,
        });

        const validation = validateCalculationQuestion(question);
        assert.equal(
          validation.isValid,
          true,
          `Validation failed for ${measure} (${difficulty}): ${validation.errors.join('; ')}`,
        );
        recheckCalculationAgainstEngine(question);
      }
    }
  });

  it('deliberately generates No Mode, Single Mode, and Multiple Modes calculation questions', () => {
    const modeStatuses: ModeStatus[] = [
      'no_mode',
      'single_mode',
      'multiple_modes',
    ];

    for (const status of modeStatuses) {
      const question = generateCalculationQuestion({
        topic: 'central_tendency',
        difficulty: status === 'multiple_modes' ? 'advanced' : 'intermediate',
        measure: 'mode',
        forcedModeStatus: status,
        seed: 4242 + status.length,
      });

      assert.equal(question.expectedAnswer.kind, 'mode');
      assert.equal(question.expectedAnswer.status, status);
      assert.match(question.instructions, /No mode/i);

      const recomputed = calculateMode(question.dataset);
      assert.equal(recomputed.status, status);
      assert.deepEqual(question.expectedAnswer.modes, recomputed.modes);
      assert.equal(validateCalculationQuestion(question).isValid, true);
    }
  });

  it('generates validated batches across every topic and difficulty in both modes', () => {
    for (const topic of ALL_TOPICS) {
      for (const difficulty of ALL_DIFFICULTIES) {
        const calcBatch = generateQuestionSession({
          mode: 'calculation',
          topic,
          difficulty,
          count: 10,
          seed: 555 + topic.length * 10 + difficulty.length,
        }) as CalculationQuestion[];

        assert.equal(calcBatch.length, 10);
        const calcSignatures = new Set<string>();

        for (const q of calcBatch) {
          assert.equal(q.mode, 'calculation');
          assert.equal(validateCalculationQuestion(q).isValid, true);
          recheckCalculationAgainstEngine(q);
          calcSignatures.add(
            `${q.measure}:${[...q.dataset].sort((a, b) => a - b).join(',')}`,
          );
        }
        assert.equal(
          calcSignatures.size,
          10,
          `Expected 10 unique calculation questions for ${topic}/${difficulty}`,
        );

        const conceptBatch = generateQuestionSession({
          mode: 'concept',
          topic,
          difficulty,
          count: 5,
          seed: 777 + topic.length * 10 + difficulty.length,
        }) as ConceptQuestion[];

        assert.equal(conceptBatch.length, 5);
        const prompts = new Set<string>();

        for (const q of conceptBatch) {
          assert.equal(q.mode, 'concept');
          const validation = validateConceptQuestion(q);
          assert.equal(
            validation.isValid,
            true,
            `Concept validation failed: ${validation.errors.join('; ')}`,
          );
          assert.equal(q.options.length, 4);
          assert.ok(['A', 'B', 'C', 'D'].includes(q.correctOption));
          assert.ok(q.explanation.length > 0);
          prompts.add(q.prompt);
        }
        assert.equal(prompts.size, 5);
      }
    }
  });

  it('validates every conceptual question template across all 7 required categories', () => {
    const categoriesSeen = new Set<string>();

    for (let i = 0; i < CONCEPT_TEMPLATES.length; i += 1) {
      const tpl = CONCEPT_TEMPLATES[i];
      const question = generateConceptQuestion({
        topic: tpl.topic,
        difficulty: tpl.difficulty,
        templateId: tpl.templateId,
        seed: 9000 + i,
      });

      const validation = validateConceptQuestion(question);
      assert.equal(
        validation.isValid,
        true,
        `Template ${tpl.templateId} invalid: ${validation.errors.join('; ')}`,
      );
      categoriesSeen.add(question.conceptCategory);
    }

    const expectedCategories = [
      'definition',
      'interpretation',
      'outlier_sensitivity',
      'spread',
      'measure_relationship',
      'sample_vs_population',
      'dataset_interpretation',
    ];
    for (const cat of expectedCategories) {
      assert.ok(
        categoriesSeen.has(cat),
        `Missing concept category coverage: ${cat}`,
      );
    }
  });

  it('produces reproducible question sessions when given the same seed', () => {
    const calcA = generateQuestionSession({
      mode: 'calculation',
      topic: 'mixed',
      difficulty: 'intermediate',
      count: 10,
      seed: 20260311,
    });
    const calcB = generateQuestionSession({
      mode: 'calculation',
      topic: 'mixed',
      difficulty: 'intermediate',
      count: 10,
      seed: 20260311,
    });
    assert.deepEqual(calcA, calcB);

    const conceptA = generateQuestionSession({
      mode: 'concept',
      topic: 'mixed',
      difficulty: 'advanced',
      count: 10,
      seed: 20260311,
    });
    const conceptB = generateQuestionSession({
      mode: 'concept',
      topic: 'mixed',
      difficulty: 'advanced',
      count: 10,
      seed: 20260311,
    });
    assert.deepEqual(conceptA, conceptB);
  });

  it('rejects invalid calculation and concept questions in generator validation', () => {
    const validCalc = generateCalculationQuestion({
      topic: 'variability',
      difficulty: 'intermediate',
      measure: 'sample_variance',
      seed: 1234,
    });

    // 1. Mismatched expected answer
    const tamperedAnswer: CalculationQuestion = {
      ...validCalc,
      expectedAnswer: {kind: 'scalar', value: -9999},
    };
    assert.equal(validateCalculationQuestion(tamperedAnswer).isValid, false);

    // 2. Implicit or missing Population/Sample scope
    const missingScope: CalculationQuestion = {
      ...validCalc,
      scope: null,
    };
    assert.equal(validateCalculationQuestion(missingScope).isValid, false);

    // 3. Sample statistic with fewer than 2 observations
    const tooSmallSample: CalculationQuestion = {
      ...validCalc,
      dataset: [10],
    };
    assert.equal(validateCalculationQuestion(tooSmallSample).isValid, false);

    // 4. Quartile question missing Median of Halves convention note
    const validQuartile = generateCalculationQuestion({
      topic: 'variability',
      difficulty: 'basic',
      measure: 'q1',
      seed: 3333,
    });
    const missingConvention: CalculationQuestion = {
      ...validQuartile,
      instructions: 'คำนวณ Q1',
      solutionMetadata: {
        ...validQuartile.solutionMetadata,
        conventionNote: null,
      },
    };
    assert.equal(validateCalculationQuestion(missingConvention).isValid, false);

    // 5. Invalid concept question (duplicate options & invalid correctOption)
    const validConcept = generateConceptQuestion({
      topic: 'central_tendency',
      difficulty: 'basic',
      seed: 77,
    });
    const duplicateOptionConcept: ConceptQuestion = {
      ...validConcept,
      options: [
        validConcept.options[0],
        {label: 'B', text: validConcept.options[0].text},
        validConcept.options[2],
        validConcept.options[3],
      ],
    };
    assert.equal(
      validateConceptQuestion(duplicateOptionConcept).isValid,
      false,
    );

    const invalidLabelConcept = {
      ...validConcept,
      correctOption: 'E',
    } as unknown as ConceptQuestion;
    assert.equal(validateConceptQuestion(invalidLabelConcept).isValid, false);
  });
});
