import type {GameConfig} from '../../types/game';
import type {
  CalculationQuestion,
  ConceptQuestion,
  QuestionTopic,
} from '../questions/types';
import {
  calculateQuestionAwardedScore,
  calculateStreakMetrics,
  SCORING_CONFIG,
  type QuestionOutcome,
} from './scoring';

export interface UnifiedTopicStat {
  topic: QuestionTopic;
  total: number;
  correct: number;
  accuracy: number;
}

export type UnifiedQuestionReviewItem =
  | {
      kind: 'calculation';
      questionId: string;
      question: CalculationQuestion;
      outcome: QuestionOutcome;
      earnedPoints: number;
      hintUsed: boolean;
      submittedDisplay: string;
      expectedDisplay: string;
      timeTakenSeconds: number;
    }
  | {
      kind: 'concept';
      questionId: string;
      question: ConceptQuestion;
      outcome: QuestionOutcome;
      earnedPoints: number;
      hintUsed: boolean;
      submittedDisplay: string;
      expectedDisplay: string;
      timeTakenSeconds: number;
    };

/**
 * Complete unified session summary ready for UI rendering and Module 7 Firestore submission.
 */
export interface UnifiedSessionSummary {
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
  durationSeconds: number;
  topicStats: Record<QuestionTopic, UnifiedTopicStat>;
  strengths: UnifiedTopicStat[];
  areasToReview: UnifiedTopicStat[];
  items: UnifiedQuestionReviewItem[];
  startedAt: string | null;
  completedAt: string | null;
}

export function buildUnifiedSessionSummary(params: {
  studentId: string;
  config: GameConfig;
  items: UnifiedQuestionReviewItem[];
  startedAt?: string | null;
  completedAt?: string | null;
}): UnifiedSessionSummary {
  const {studentId, config, items, startedAt = null, completedAt = null} = params;
  const totalQuestions = items.length;

  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let timedOutCount = 0;
  let hintCount = 0;
  let durationSeconds = 0;

  const topicCounts: Record<QuestionTopic, {total: number; correct: number}> = {
    central_tendency: {total: 0, correct: 0},
    variability: {total: 0, correct: 0},
  };

  const outcomes: QuestionOutcome[] = [];

  for (const item of items) {
    const recalculatedPoints = calculateQuestionAwardedScore(
      item.outcome,
      item.hintUsed,
    );
    score += recalculatedPoints;
    durationSeconds += Math.max(0, item.timeTakenSeconds);
    outcomes.push(item.outcome);

    if (item.hintUsed) {
      hintCount += 1;
    }

    const topic = item.question.topic;
    topicCounts[topic].total += 1;

    if (item.outcome === 'correct') {
      correctCount += 1;
      topicCounts[topic].correct += 1;
    } else if (item.outcome === 'incorrect') {
      incorrectCount += 1;
    } else {
      timedOutCount += 1;
    }
  }

  const {bestStreak} = calculateStreakMetrics(outcomes);
  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const topicStats: Record<QuestionTopic, UnifiedTopicStat> = {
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
  };

  const activeTopics = Object.values(topicStats).filter((stat) => stat.total > 0);
  const strengths = activeTopics.filter((stat) => stat.accuracy >= 70);
  const areasToReview = activeTopics.filter((stat) => stat.accuracy < 70);

  return {
    studentId,
    config,
    totalQuestions,
    score,
    maxPossibleScore: totalQuestions * SCORING_CONFIG.maxPointsPerQuestion,
    accuracy,
    correctCount,
    incorrectCount,
    timedOutCount,
    hintCount,
    bestStreak,
    durationSeconds,
    topicStats,
    strengths,
    areasToReview,
    items,
    startedAt,
    completedAt,
  };
}
