import type {Difficulty, GameConfig, TopicSelection} from '../../types/game';
import {
  generateQuestionSession,
  type ConceptOptionLabel,
  type ConceptQuestion,
  type QuestionTopic,
} from '../questions/index';
import {
  calculateQuestionAwardedScore,
  SCORING_CONFIG,
} from './scoring';
import {
  buildUnifiedSessionSummary,
  type UnifiedQuestionReviewItem,
  type UnifiedSessionSummary,
} from './sessionSummary';

export type ConceptQuestionState =
  | 'in_progress'
  | 'answered'
  | 'timed_out'
  | 'session_completed';

export type ConceptOutcome = 'correct' | 'incorrect' | 'timed_out';

export type QuestionCompletionStatus = 'completed' | 'timed_out';

export interface ConceptQuestionResult {
  questionId: string;
  question: ConceptQuestion;
  topic: QuestionTopic;
  difficulty: Difficulty;
  selectedOption: ConceptOptionLabel | null;
  correctOption: ConceptOptionLabel;
  outcome: ConceptOutcome;
  earnedPoints: number;
  timeTakenSeconds: number;
  hintUsed: boolean;
  completionStatus: QuestionCompletionStatus;
}

export interface ConceptSessionRecord {
  studentId: string;
  mode: 'concept';
  topicSelection: TopicSelection;
  difficulty: Difficulty;
  questionCount: number;
  questionResults: ConceptQuestionResult[];
  startedAt: string;
  completedAt: string | null;
}

export interface ConceptBlitzState {
  studentId: string;
  config: GameConfig;
  questions: ConceptQuestion[];
  currentIndex: number;
  questionState: ConceptQuestionState;
  timeLimitSeconds: number;
  timeRemainingSeconds: number;
  selectedOption: ConceptOptionLabel | null;
  hintUsed: boolean;
  score: number;
  currentStreak: number;
  bestStreak: number;
  hintCount: number;
  selectionError: string | null;
  results: ConceptQuestionResult[];
  lastResult: ConceptQuestionResult | null;
  startedAt: string;
  completedAt: string | null;
  generationError: string | null;
}

export function createConceptBlitzSession(params: {
  studentId: string;
  config: GameConfig;
  seed?: number;
  startedAt?: string;
}): ConceptBlitzState {
  const {studentId, config, seed, startedAt} = params;
  const timeLimitSeconds = SCORING_CONFIG.conceptTimeLimitSeconds;
  const sessionStart = startedAt ?? new Date().toISOString();

  try {
    const generated = generateQuestionSession({
      mode: 'concept',
      topic: config.topic,
      difficulty: config.difficulty,
      count: config.questionCount,
      seed,
    }) as ConceptQuestion[];

    if (!generated || generated.length === 0) {
      return {
        studentId,
        config,
        questions: [],
        currentIndex: 0,
        questionState: 'session_completed',
        timeLimitSeconds,
        timeRemainingSeconds: timeLimitSeconds,
        selectedOption: null,
        hintUsed: false,
        score: 0,
        currentStreak: 0,
        bestStreak: 0,
        hintCount: 0,
        selectionError: null,
        results: [],
        lastResult: null,
        startedAt: sessionStart,
        completedAt: sessionStart,
        generationError: 'ไม่สามารถสร้างชุดคำถามแนวคิดได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      };
    }

    return {
      studentId,
      config,
      questions: generated,
      currentIndex: 0,
      questionState: 'in_progress',
      timeLimitSeconds,
      timeRemainingSeconds: timeLimitSeconds,
      selectedOption: null,
      hintUsed: false,
      score: 0,
      currentStreak: 0,
      bestStreak: 0,
      hintCount: 0,
      selectionError: null,
      results: [],
      lastResult: null,
      startedAt: sessionStart,
      completedAt: null,
      generationError: null,
    };
  } catch (error) {
    return {
      studentId,
      config,
      questions: [],
      currentIndex: 0,
      questionState: 'session_completed',
      timeLimitSeconds,
      timeRemainingSeconds: timeLimitSeconds,
      selectedOption: null,
      hintUsed: false,
      score: 0,
      currentStreak: 0,
      bestStreak: 0,
      hintCount: 0,
      selectionError: null,
      results: [],
      lastResult: null,
      startedAt: sessionStart,
      completedAt: sessionStart,
      generationError:
        error instanceof Error
          ? error.message
          : 'เกิดข้อผิดพลาดในการสร้างโจทย์แนวคิด',
    };
  }
}

export function selectConceptOption(
  state: ConceptBlitzState,
  option: ConceptOptionLabel,
): ConceptBlitzState {
  if (state.questionState !== 'in_progress') {
    return state;
  }

  return {
    ...state,
    selectedOption: option,
    selectionError: null,
  };
}

export function applyConceptHint(state: ConceptBlitzState): ConceptBlitzState {
  if (state.questionState !== 'in_progress' || state.hintUsed) {
    return state;
  }

  return {
    ...state,
    hintUsed: true,
    hintCount: state.hintCount + 1,
  };
}

export function submitConceptAnswer(
  state: ConceptBlitzState,
): ConceptBlitzState {
  if (state.questionState !== 'in_progress') {
    return state;
  }

  const currentQuestion = state.questions[state.currentIndex];
  if (!currentQuestion) {
    return state;
  }

  if (state.selectedOption === null) {
    return {
      ...state,
      selectionError: 'กรุณาเลือกคำตอบ (A, B, C หรือ D) ก่อนกดส่งคำตอบ',
    };
  }

  const isCorrect = state.selectedOption === currentQuestion.correctOption;
  const outcome: ConceptOutcome = isCorrect ? 'correct' : 'incorrect';
  const earnedPoints = calculateQuestionAwardedScore(outcome, state.hintUsed);
  const nextStreak = isCorrect ? state.currentStreak + 1 : 0;
  const nextBestStreak = Math.max(state.bestStreak, nextStreak);
  const timeTakenSeconds = Math.max(
    0,
    state.timeLimitSeconds - state.timeRemainingSeconds,
  );

  const result: ConceptQuestionResult = {
    questionId: currentQuestion.id,
    question: currentQuestion,
    topic: currentQuestion.topic,
    difficulty: currentQuestion.difficulty,
    selectedOption: state.selectedOption,
    correctOption: currentQuestion.correctOption,
    outcome,
    earnedPoints,
    timeTakenSeconds,
    hintUsed: state.hintUsed,
    completionStatus: 'completed',
  };

  return {
    ...state,
    questionState: 'answered',
    score: state.score + earnedPoints,
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    selectionError: null,
    results: [...state.results, result],
    lastResult: result,
  };
}

export function tickConceptTimer(
  state: ConceptBlitzState,
): ConceptBlitzState {
  if (state.questionState !== 'in_progress') {
    return state;
  }

  const nextRemaining = Math.max(0, state.timeRemainingSeconds - 1);
  if (nextRemaining > 0) {
    return {
      ...state,
      timeRemainingSeconds: nextRemaining,
    };
  }

  const currentQuestion = state.questions[state.currentIndex];
  if (!currentQuestion) {
    return state;
  }

  const result: ConceptQuestionResult = {
    questionId: currentQuestion.id,
    question: currentQuestion,
    topic: currentQuestion.topic,
    difficulty: currentQuestion.difficulty,
    selectedOption: state.selectedOption,
    correctOption: currentQuestion.correctOption,
    outcome: 'timed_out',
    earnedPoints: 0,
    timeTakenSeconds: state.timeLimitSeconds,
    hintUsed: state.hintUsed,
    completionStatus: 'timed_out',
  };

  return {
    ...state,
    questionState: 'timed_out',
    timeRemainingSeconds: 0,
    currentStreak: 0,
    selectionError: null,
    results: [...state.results, result],
    lastResult: result,
  };
}

export function advanceConceptQuestion(
  state: ConceptBlitzState,
  completedAt?: string,
): ConceptBlitzState {
  if (state.questionState !== 'answered' && state.questionState !== 'timed_out') {
    return state;
  }

  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.questions.length) {
    return {
      ...state,
      questionState: 'session_completed',
      completedAt: completedAt ?? new Date().toISOString(),
      selectionError: null,
    };
  }

  return {
    ...state,
    currentIndex: nextIndex,
    questionState: 'in_progress',
    timeRemainingSeconds: state.timeLimitSeconds,
    selectedOption: null,
    hintUsed: false,
    selectionError: null,
    lastResult: null,
  };
}

export function buildConceptSessionRecord(
  state: ConceptBlitzState,
): ConceptSessionRecord {
  return {
    studentId: state.studentId,
    mode: 'concept',
    topicSelection: state.config.topic,
    difficulty: state.config.difficulty,
    questionCount: state.config.questionCount,
    questionResults: state.results,
    startedAt: state.startedAt,
    completedAt: state.completedAt ?? new Date().toISOString(),
  };
}

function formatConceptChoiceText(
  question: ConceptQuestion,
  label: ConceptOptionLabel | null,
): string {
  if (!label) {
    return 'ไม่ได้เลือกคำตอบ';
  }
  const match = question.options.find((opt) => opt.label === label);
  return match ? `${match.label}. ${match.text}` : label;
}

export function buildConceptSessionSummary(
  state: ConceptBlitzState,
): UnifiedSessionSummary {
  const items: UnifiedQuestionReviewItem[] = state.results.map((res) => ({
    kind: 'concept',
    questionId: res.questionId,
    question: res.question,
    outcome: res.outcome,
    earnedPoints: res.earnedPoints,
    hintUsed: res.hintUsed,
    submittedDisplay:
      res.outcome === 'timed_out'
        ? res.selectedOption
          ? `หมดเวลา (เลือกค้างไว้ ${res.selectedOption})`
          : 'หมดเวลา'
        : formatConceptChoiceText(res.question, res.selectedOption),
    expectedDisplay: formatConceptChoiceText(res.question, res.correctOption),
    timeTakenSeconds: res.timeTakenSeconds,
  }));

  return buildUnifiedSessionSummary({
    studentId: state.studentId,
    config: state.config,
    items,
    startedAt: state.startedAt,
    completedAt: state.completedAt ?? new Date().toISOString(),
  });
}
