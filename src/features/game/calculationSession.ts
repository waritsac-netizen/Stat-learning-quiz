import type {GameConfig} from '../../types/game';
import {
  generateQuestionSession,
  type CalculationQuestion,
  type QuestionTopic,
} from '../questions/index';
import {
  evaluateCalculationSubmission,
  formatExpectedAnswerForDisplay,
  type CalculationSubmission,
} from './answerChecker';
import {
  calculateQuestionAwardedScore,
  SCORING_CONFIG,
  type QuestionOutcome,
} from './scoring';
import {
  buildUnifiedSessionSummary,
  type UnifiedQuestionReviewItem,
  type UnifiedSessionSummary,
} from './sessionSummary';

export type QuestionLifecycleState =
  | 'in_progress'
  | 'answered'
  | 'timed_out'
  | 'session_completed';

export type {QuestionOutcome};

export interface CalculationQuestionRecord {
  question: CalculationQuestion;
  outcome: QuestionOutcome;
  earnedPoints: number;
  hintUsed: boolean;
  submittedDisplay: string;
  expectedDisplay: string;
  timeSpentSeconds: number;
}

export interface TopicPerformanceStat {
  topic: QuestionTopic;
  total: number;
  correct: number;
  accuracy: number;
}

export interface CalculationSessionSummary {
  studentId: string;
  config: GameConfig;
  totalQuestions: number;
  score: number;
  maxPossibleScore: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  timedOutCount: number;
  hintCount: number;
  bestStreak: number;
  totalDurationSeconds: number;
  topicStats: Record<QuestionTopic, TopicPerformanceStat>;
  records: CalculationQuestionRecord[];
}

export interface CalculationArenaState {
  studentId: string;
  config: GameConfig;
  questions: CalculationQuestion[];
  currentIndex: number;
  questionState: QuestionLifecycleState;
  timeLimitSeconds: number;
  timeRemainingSeconds: number;
  hintUsed: boolean;
  score: number;
  currentStreak: number;
  bestStreak: number;
  hintCount: number;
  records: CalculationQuestionRecord[];
  lastRecord: CalculationQuestionRecord | null;
  inputError: string | null;
  startedAt: string;
  completedAt: string | null;
  generationError: string | null;
}

export function createCalculationArenaSession(params: {
  studentId: string;
  config: GameConfig;
  seed?: number;
  startedAt?: string;
}): CalculationArenaState {
  const {studentId, config, seed, startedAt} = params;
  const timeLimitSeconds = SCORING_CONFIG.calculationTimeLimitSeconds;
  const sessionStart = startedAt ?? new Date().toISOString();

  try {
    const generated = generateQuestionSession({
      mode: 'calculation',
      topic: config.topic,
      difficulty: config.difficulty,
      count: config.questionCount,
      seed,
    }) as CalculationQuestion[];

    if (!generated || generated.length === 0) {
      return {
        studentId,
        config,
        questions: [],
        currentIndex: 0,
        questionState: 'session_completed',
        timeLimitSeconds,
        timeRemainingSeconds: timeLimitSeconds,
        hintUsed: false,
        score: 0,
        currentStreak: 0,
        bestStreak: 0,
        hintCount: 0,
        records: [],
        lastRecord: null,
        inputError: null,
        startedAt: sessionStart,
        completedAt: sessionStart,
        generationError: 'ไม่สามารถสร้างชุดคำถามได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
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
      hintUsed: false,
      score: 0,
      currentStreak: 0,
      bestStreak: 0,
      hintCount: 0,
      records: [],
      lastRecord: null,
      inputError: null,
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
      hintUsed: false,
      score: 0,
      currentStreak: 0,
      bestStreak: 0,
      hintCount: 0,
      records: [],
      lastRecord: null,
      inputError: null,
      startedAt: sessionStart,
      completedAt: sessionStart,
      generationError:
        error instanceof Error
          ? error.message
          : 'เกิดข้อผิดพลาดในการสร้างโจทย์คำนวณ',
    };
  }
}

export function applyHintToSession(
  state: CalculationArenaState,
): CalculationArenaState {
  if (state.questionState !== 'in_progress' || state.hintUsed) {
    return state;
  }
  return {
    ...state,
    hintUsed: true,
    hintCount: state.hintCount + 1,
  };
}

export function submitCalculationAnswer(
  state: CalculationArenaState,
  submission: CalculationSubmission,
): CalculationArenaState {
  if (state.questionState !== 'in_progress') {
    return state;
  }

  const currentQuestion = state.questions[state.currentIndex];
  if (!currentQuestion) {
    return state;
  }

  const evaluation = evaluateCalculationSubmission(currentQuestion, submission);
  if (!evaluation.isValid) {
    return {
      ...state,
      inputError: evaluation.errorMessage,
    };
  }

  const outcome: QuestionOutcome = evaluation.isCorrect
    ? 'correct'
    : 'incorrect';
  const earnedPoints = calculateQuestionAwardedScore(outcome, state.hintUsed);
  const nextStreak = evaluation.isCorrect ? state.currentStreak + 1 : 0;
  const nextBestStreak = Math.max(state.bestStreak, nextStreak);
  const timeSpentSeconds = Math.max(
    0,
    state.timeLimitSeconds - state.timeRemainingSeconds,
  );

  const record: CalculationQuestionRecord = {
    question: currentQuestion,
    outcome,
    earnedPoints,
    hintUsed: state.hintUsed,
    submittedDisplay: evaluation.submittedDisplay,
    expectedDisplay: evaluation.expectedDisplay,
    timeSpentSeconds,
  };

  return {
    ...state,
    questionState: 'answered',
    score: state.score + earnedPoints,
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    records: [...state.records, record],
    lastRecord: record,
    inputError: null,
  };
}

export function tickCalculationTimer(
  state: CalculationArenaState,
): CalculationArenaState {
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

  const record: CalculationQuestionRecord = {
    question: currentQuestion,
    outcome: 'timed_out',
    earnedPoints: 0,
    hintUsed: state.hintUsed,
    submittedDisplay: 'หมดเวลา',
    expectedDisplay: formatExpectedAnswerForDisplay(currentQuestion),
    timeSpentSeconds: state.timeLimitSeconds,
  };

  return {
    ...state,
    questionState: 'timed_out',
    timeRemainingSeconds: 0,
    currentStreak: 0,
    records: [...state.records, record],
    lastRecord: record,
    inputError: null,
  };
}

export function advanceCalculationQuestion(
  state: CalculationArenaState,
  completedAt?: string,
): CalculationArenaState {
  if (state.questionState !== 'answered' && state.questionState !== 'timed_out') {
    return state;
  }

  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.questions.length) {
    return {
      ...state,
      questionState: 'session_completed',
      completedAt: completedAt ?? new Date().toISOString(),
      inputError: null,
    };
  }

  return {
    ...state,
    currentIndex: nextIndex,
    questionState: 'in_progress',
    timeRemainingSeconds: state.timeLimitSeconds,
    hintUsed: false,
    lastRecord: null,
    inputError: null,
  };
}

export function buildCalculationSessionSummary(
  state: CalculationArenaState,
): CalculationSessionSummary {
  const totalQuestions = state.questions.length;
  let correctCount = 0;
  let incorrectCount = 0;
  let timedOutCount = 0;
  let totalDurationSeconds = 0;

  const topicCounts: Record<QuestionTopic, {total: number; correct: number}> = {
    central_tendency: {total: 0, correct: 0},
    variability: {total: 0, correct: 0},
  };

  for (const record of state.records) {
    totalDurationSeconds += record.timeSpentSeconds;
    const topic = record.question.topic;
    topicCounts[topic].total += 1;

    if (record.outcome === 'correct') {
      correctCount += 1;
      topicCounts[topic].correct += 1;
    } else if (record.outcome === 'incorrect') {
      incorrectCount += 1;
    } else {
      timedOutCount += 1;
    }
  }

  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    studentId: state.studentId,
    config: state.config,
    totalQuestions,
    score: state.score,
    maxPossibleScore: totalQuestions * SCORING_CONFIG.maxPointsPerQuestion,
    accuracy,
    correctCount,
    incorrectCount,
    timedOutCount,
    hintCount: state.hintCount,
    bestStreak: state.bestStreak,
    totalDurationSeconds,
    topicStats: {
      central_tendency: {
        topic: 'central_tendency',
        total: topicCounts.central_tendency.total,
        correct: topicCounts.central_tendency.correct,
        accuracy:
          topicCounts.central_tendency.total > 0
            ? Math.round(
                (topicCounts.central_tendency.correct /
                  topicCounts.central_tendency.total) *
                  100,
              )
            : 0,
      },
      variability: {
        topic: 'variability',
        total: topicCounts.variability.total,
        correct: topicCounts.variability.correct,
        accuracy:
          topicCounts.variability.total > 0
            ? Math.round(
                (topicCounts.variability.correct /
                  topicCounts.variability.total) *
                  100,
              )
            : 0,
      },
    },
    records: state.records,
  };
}

export function toUnifiedCalculationSummary(
  state: CalculationArenaState,
): UnifiedSessionSummary {
  const items: UnifiedQuestionReviewItem[] = state.records.map((rec) => ({
    kind: 'calculation',
    questionId: rec.question.id,
    question: rec.question,
    outcome: rec.outcome,
    earnedPoints: rec.earnedPoints,
    hintUsed: rec.hintUsed,
    submittedDisplay: rec.submittedDisplay,
    expectedDisplay: rec.expectedDisplay,
    timeTakenSeconds: rec.timeSpentSeconds,
  }));

  return buildUnifiedSessionSummary({
    studentId: state.studentId,
    config: state.config,
    items,
    startedAt: state.startedAt,
    completedAt: state.completedAt ?? new Date().toISOString(),
  });
}

