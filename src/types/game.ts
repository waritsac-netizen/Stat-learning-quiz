export type GameMode = 'calculation' | 'concept';

export type TopicSelection = 'central_tendency' | 'variability' | 'mixed';

export type Difficulty = 'basic' | 'intermediate' | 'advanced';

export type QuestionCount = 5 | 10;

export type ScreenId = 'welcome' | 'setup' | 'game' | 'summary';

export type ThemeMode = 'light' | 'dark';

export interface GameConfig {
  mode: GameMode;
  topic: TopicSelection;
  difficulty: Difficulty;
  questionCount: QuestionCount;
}

export interface ValidationResult {
  isValid: boolean;
  normalizedValue: string;
  errorMessage: string | null;
}
