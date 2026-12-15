import type {
  CountAndSumResult,
  IqrResult,
  MeanResult,
  MedianResult,
  ModeResult,
  ModeStatus,
  QuartilesResult,
  RangeResult,
  SiqrResult,
  StandardDeviationResult,
  StatisticsScope,
  VarianceResult,
} from '../../lib/statistics/index';
import type {Difficulty, GameMode, TopicSelection} from '../../types/game';

export type QuestionTopic = 'central_tendency' | 'variability';

export type CalculationMeasure =
  | 'mean'
  | 'median'
  | 'mode'
  | 'range'
  | 'population_variance'
  | 'sample_variance'
  | 'population_sd'
  | 'sample_sd'
  | 'q1'
  | 'q3'
  | 'iqr'
  | 'siqr';

export type CalculationExpectedAnswer =
  | {
      kind: 'scalar';
      value: number;
    }
  | {
      kind: 'mode';
      status: ModeStatus;
      modes: number[];
    };

export type EngineCalculationResult =
  | MeanResult
  | MedianResult
  | ModeResult
  | RangeResult
  | VarianceResult
  | StandardDeviationResult
  | QuartilesResult
  | IqrResult
  | SiqrResult
  | CountAndSumResult;

export interface CalculationSolutionMetadata {
  measure: CalculationMeasure;
  scope: StatisticsScope | null;
  formulaName: string;
  formulaExpression: string;
  conventionNote: string | null;
  engineResult: EngineCalculationResult;
}

export interface CalculationQuestion {
  id: string;
  mode: 'calculation';
  dataset: number[];
  measure: CalculationMeasure;
  scope: StatisticsScope | null;
  expectedAnswer: CalculationExpectedAnswer;
  tolerance: number;
  topic: QuestionTopic;
  difficulty: Difficulty;
  prompt: string;
  instructions: string;
  hint: string;
  solutionMetadata: CalculationSolutionMetadata;
}

export type ConceptOptionLabel = 'A' | 'B' | 'C' | 'D';

export interface ConceptOption {
  label: ConceptOptionLabel;
  text: string;
}

export type ConceptCategory =
  | 'definition'
  | 'interpretation'
  | 'outlier_sensitivity'
  | 'spread'
  | 'measure_relationship'
  | 'sample_vs_population'
  | 'dataset_interpretation';

export interface ConceptQuestion {
  id: string;
  templateId: string;
  mode: 'concept';
  prompt: string;
  options: [ConceptOption, ConceptOption, ConceptOption, ConceptOption];
  correctOption: ConceptOptionLabel;
  explanation: string;
  topic: QuestionTopic;
  difficulty: Difficulty;
  conceptCategory: ConceptCategory;
  hint: string;
  dataset?: number[];
}

export type GeneratedQuestion = CalculationQuestion | ConceptQuestion;

export interface QuestionGeneratorOptions {
  mode: GameMode;
  topic: TopicSelection;
  difficulty: Difficulty;
  count: number;
  seed?: number;
}

export interface QuestionValidationResult {
  isValid: boolean;
  errors: string[];
}
