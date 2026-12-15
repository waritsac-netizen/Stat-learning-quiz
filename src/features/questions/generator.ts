import type {ModeStatus} from '../../lib/statistics/index';
import type {Difficulty, TopicSelection} from '../../types/game';
import {
  buildCalculationQuestionFromEngine,
  getCalculationMeasuresFor,
} from './calculationTemplates';
import {
  CONCEPT_TEMPLATES,
  getConceptTemplatesFor,
  materializeConceptQuestion,
  type ConceptTemplateDefinition,
} from './conceptTemplates';
import {createRandomSource, type RandomSource} from './random';
import type {
  CalculationMeasure,
  CalculationQuestion,
  ConceptQuestion,
  GeneratedQuestion,
  QuestionGeneratorOptions,
  QuestionTopic,
} from './types';
import {
  validateCalculationQuestion,
  validateConceptQuestion,
} from './validator';

const MAX_GENERATION_ATTEMPTS = 20;

function resolveTopicsForSession(
  topicSelection: TopicSelection,
  count: number,
  rng: RandomSource,
): QuestionTopic[] {
  if (topicSelection === 'central_tendency' || topicSelection === 'variability') {
    return Array.from({length: count}, () => topicSelection);
  }

  // Mixed: balance Central Tendency and Variability across the session
  const topics: QuestionTopic[] = [];
  for (let i = 0; i < count; i += 1) {
    topics.push(i % 2 === 0 ? 'central_tendency' : 'variability');
  }
  return rng.shuffle(topics);
}

function getCalculationSignature(question: CalculationQuestion): string {
  const sortedKey = [...question.dataset].sort((a, b) => a - b).join(',');
  return `${question.measure}:${sortedKey}`;
}

export function generateCalculationQuestion(options: {
  topic: TopicSelection;
  difficulty: Difficulty;
  seed?: number;
  measure?: CalculationMeasure;
  forcedModeStatus?: ModeStatus;
  rng?: RandomSource;
  questionId?: string;
}): CalculationQuestion {
  const rng = options.rng ?? createRandomSource(options.seed);
  const resolvedTopic: QuestionTopic =
    options.topic === 'mixed'
      ? rng.pick(['central_tendency', 'variability'])
      : options.topic;

  const availableMeasures = getCalculationMeasuresFor(
    resolvedTopic,
    options.difficulty,
  );
  const selectedMeasure = options.measure ?? rng.pick(availableMeasures);
  const id = options.questionId ?? `calc_${selectedMeasure}_${rng.int(100000, 999999)}`;

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = buildCalculationQuestionFromEngine({
      id,
      measure: selectedMeasure,
      difficulty: options.difficulty,
      rng,
      forcedModeStatus: options.forcedModeStatus,
    });

    const validation = validateCalculationQuestion(candidate);
    if (validation.isValid) {
      return candidate;
    }
  }

  throw new Error(
    `Failed to generate a valid calculation question for measure "${selectedMeasure}" (${options.difficulty}).`,
  );
}

export function generateConceptQuestion(options: {
  topic: TopicSelection;
  difficulty: Difficulty;
  seed?: number;
  templateId?: string;
  rng?: RandomSource;
  questionId?: string;
}): ConceptQuestion {
  const rng = options.rng ?? createRandomSource(options.seed);

  let template: ConceptTemplateDefinition | undefined;
  if (options.templateId) {
    template = CONCEPT_TEMPLATES.find((t) => t.templateId === options.templateId);
    if (!template) {
      throw new Error(`Unknown concept template "${options.templateId}".`);
    }
  } else {
    const resolvedTopic: QuestionTopic =
      options.topic === 'mixed'
        ? rng.pick(['central_tendency', 'variability'])
        : options.topic;
    const pool = getConceptTemplatesFor(resolvedTopic, options.difficulty);
    template = rng.pick(pool);
  }

  const id =
    options.questionId ?? `concept_${template.templateId}_${rng.int(100000, 999999)}`;

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = materializeConceptQuestion(id, template, rng);
    const validation = validateConceptQuestion(candidate);
    if (validation.isValid) {
      return candidate;
    }
  }

  throw new Error(
    `Failed to generate a valid concept question from template "${template.templateId}".`,
  );
}

/**
 * Generates a validated, deduplicated session of questions for either
 * Calculation Arena or Concept & Intuition Blitz.
 * Uses seeded PRNG when `seed` is provided; uses Math.random during live play.
 */
export function generateQuestionSession(
  options: QuestionGeneratorOptions,
): GeneratedQuestion[] {
  if (!Number.isInteger(options.count) || options.count < 1) {
    throw new Error(
      `Question count must be a positive integer (received ${options.count}).`,
    );
  }

  const rng = createRandomSource(options.seed);
  const topicSequence = resolveTopicsForSession(
    options.topic,
    options.count,
    rng,
  );

  if (options.mode === 'calculation') {
    const usedSignatures = new Set<string>();
    const measureCursor: Record<QuestionTopic, CalculationMeasure[]> = {
      central_tendency: rng.shuffle(
        getCalculationMeasuresFor('central_tendency', options.difficulty),
      ),
      variability: rng.shuffle(
        getCalculationMeasuresFor('variability', options.difficulty),
      ),
    };
    const indexByTopic: Record<QuestionTopic, number> = {
      central_tendency: 0,
      variability: 0,
    };

    const modeCycle: ModeStatus[] = rng.shuffle([
      'no_mode',
      'single_mode',
      'multiple_modes',
    ]);
    let modeCycleIndex = 0;

    const questions: CalculationQuestion[] = [];

    for (let i = 0; i < topicSequence.length; i += 1) {
      const topic = topicSequence[i];
      const pool = measureCursor[topic];
      const measure = pool[indexByTopic[topic] % pool.length];
      indexByTopic[topic] += 1;

      let forcedModeStatus: ModeStatus | undefined;
      if (measure === 'mode') {
        forcedModeStatus = modeCycle[modeCycleIndex % modeCycle.length];
        modeCycleIndex += 1;
      }

      let generated: CalculationQuestion | null = null;
      for (let retry = 0; retry < MAX_GENERATION_ATTEMPTS; retry += 1) {
        const candidate = generateCalculationQuestion({
          topic,
          difficulty: options.difficulty,
          measure,
          forcedModeStatus,
          rng,
          questionId: `q${i + 1}_calc_${measure}`,
        });
        const signature = getCalculationSignature(candidate);
        if (!usedSignatures.has(signature)) {
          usedSignatures.add(signature);
          generated = candidate;
          break;
        }
      }

      if (!generated) {
        throw new Error(
          `Could not generate unique calculation question at index ${i}.`,
        );
      }
      questions.push(generated);
    }

    return questions;
  }

  // Concept mode
  const usedTemplateIds = new Set<string>();
  const usedPromptSignatures = new Set<string>();
  const questions: ConceptQuestion[] = [];

  for (let i = 0; i < topicSequence.length; i += 1) {
    const topic = topicSequence[i];

    // Prefer unused templates in the exact (topic, difficulty) bucket
    let candidates = getConceptTemplatesFor(topic, options.difficulty).filter(
      (t) => !usedTemplateIds.has(t.templateId),
    );

    // If session length exceeds distinct templates in one bucket, prefer dynamic dataset templates
    // or other difficulties within the same topic without repeating exact prompts.
    if (candidates.length === 0) {
      const sameTopicTemplates = CONCEPT_TEMPLATES.filter(
        (t) => t.topic === topic && !usedTemplateIds.has(t.templateId),
      );
      candidates =
        sameTopicTemplates.length > 0
          ? sameTopicTemplates
          : getConceptTemplatesFor(topic, options.difficulty);
    }

    const shuffledCandidates = rng.shuffle(candidates);
    let generated: ConceptQuestion | null = null;

    for (const candidateTemplate of shuffledCandidates) {
      const candidate = generateConceptQuestion({
        topic,
        difficulty: options.difficulty,
        templateId: candidateTemplate.templateId,
        rng,
        questionId: `q${i + 1}_concept_${candidateTemplate.templateId}`,
      });

      if (!usedPromptSignatures.has(candidate.prompt)) {
        usedTemplateIds.add(candidateTemplate.templateId);
        usedPromptSignatures.add(candidate.prompt);
        generated = candidate;
        break;
      }
    }

    if (!generated) {
      const fallbackTemplate = shuffledCandidates[0];
      generated = generateConceptQuestion({
        topic,
        difficulty: options.difficulty,
        templateId: fallbackTemplate.templateId,
        rng,
        questionId: `q${i + 1}_concept_${fallbackTemplate.templateId}`,
      });
    }

    questions.push(generated);
  }

  return questions;
}
