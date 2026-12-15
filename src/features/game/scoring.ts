export const SCORING_CONFIG = {
  maxPointsPerQuestion: 100,
  hintPenaltyPoints: 10,
  hintPenaltyRate: 0.1,
  calculationTimeLimitSeconds: 120,
  conceptTimeLimitSeconds: 40,
} as const;

export type QuestionOutcome = 'correct' | 'incorrect' | 'timed_out';

export function calculateHintPenalty(
  maxPoints: number = SCORING_CONFIG.maxPointsPerQuestion,
): number {
  return Math.round(maxPoints * SCORING_CONFIG.hintPenaltyRate);
}

export function calculateAvailableQuestionPoints(
  hintUsed: boolean,
  maxPoints: number = SCORING_CONFIG.maxPointsPerQuestion,
): number {
  if (!hintUsed) {
    return maxPoints;
  }
  const penalty = calculateHintPenalty(maxPoints);
  return Math.max(0, maxPoints - penalty);
}

/**
 * Unified Module 6 scoring rule:
 * - Correct answer: 100 points (90 if hint was used; never below 0).
 * - Incorrect answer: 0 points.
 * - Timed out: 0 points.
 */
export function calculateQuestionAwardedScore(
  outcome: QuestionOutcome,
  hintUsed: boolean,
  maxPoints: number = SCORING_CONFIG.maxPointsPerQuestion,
): number {
  if (outcome !== 'correct') {
    return 0;
  }
  return calculateAvailableQuestionPoints(hintUsed, maxPoints);
}

export interface StreakMetrics {
  currentStreak: number;
  bestStreak: number;
}

export function calculateStreakMetrics(
  outcomes: readonly QuestionOutcome[],
): StreakMetrics {
  let currentStreak = 0;
  let bestStreak = 0;

  for (const outcome of outcomes) {
    if (outcome === 'correct') {
      currentStreak += 1;
      if (currentStreak > bestStreak) {
        bestStreak = currentStreak;
      }
    } else {
      currentStreak = 0;
    }
  }

  return {currentStreak, bestStreak};
}
