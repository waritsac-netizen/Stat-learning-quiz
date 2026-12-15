import type {UnifiedSessionSummary} from '../../features/game/sessionSummary';
import type {Difficulty, GameMode, TopicSelection} from '../../types/game';
import {STUDENT_ID_VALIDATION_CONFIG} from '../validation/studentId';

export const GAME_SUBMISSIONS_COLLECTION = 'gameSubmissions';
export const SUBMISSION_SCHEMA_VERSION = 1 as const;
export const APP_VERSION = '1.0.0';

export interface SubmissionTopicStat {
  total: number;
  correct: number;
  accuracy: number;
}

/**
 * Minimal V1 Firestore document shape (excludes completedAt serverTimestamp added at write time).
 * Matches firebase-blueprint.json & firestore.rules exactly.
 */
export interface GameSubmissionPayload {
  schemaVersion: 1;
  studentId: string;
  sessionId: string;
  mode: GameMode;
  topicSelection: TopicSelection;
  difficulty: Difficulty;
  questionCount: 5 | 10;
  correctCount: number;
  incorrectCount: number;
  timedOutCount: number;
  hintCount: number;
  score: number;
  accuracy: number;
  durationSeconds: number;
  topicStats: {
    central_tendency: SubmissionTopicStat;
    variability: SubmissionTopicStat;
  };
  appVersion: string;
}

const SESSION_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const APP_VERSION_PATTERN = /^[a-zA-Z0-9._-]{1,24}$/;

export function generateSessionId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }

  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `sess_${timePart}_${randomPart}`;
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function buildGameSubmissionPayload(
  summary: UnifiedSessionSummary,
  sessionId: string,
  appVersion: string = APP_VERSION,
): GameSubmissionPayload {
  const questionCount: 5 | 10 = summary.totalQuestions === 10 ? 10 : 5;

  const central = summary.topicStats.central_tendency;
  const variability = summary.topicStats.variability;

  const centralTotal = clampInt(central.total, 0, questionCount);
  const centralCorrect = clampInt(central.correct, 0, centralTotal);
  const centralAccuracy =
    centralTotal > 0 ? clampInt((centralCorrect / centralTotal) * 100, 0, 100) : 0;

  const varTotal = clampInt(variability.total, 0, questionCount);
  const varCorrect = clampInt(variability.correct, 0, varTotal);
  const varAccuracy =
    varTotal > 0 ? clampInt((varCorrect / varTotal) * 100, 0, 100) : 0;

  const correctCount = clampInt(summary.correctCount, 0, questionCount);
  const incorrectCount = clampInt(summary.incorrectCount, 0, questionCount);
  const timedOutCount = clampInt(summary.timedOutCount, 0, questionCount);

  return {
    schemaVersion: SUBMISSION_SCHEMA_VERSION,
    studentId: summary.studentId.trim(),
    sessionId: sessionId.trim(),
    mode: summary.config.mode,
    topicSelection: summary.config.topic,
    difficulty: summary.config.difficulty,
    questionCount,
    correctCount,
    incorrectCount,
    timedOutCount,
    hintCount: clampInt(summary.hintCount, 0, questionCount),
    score: clampInt(summary.score, 0, questionCount * 100),
    accuracy: clampInt(summary.accuracy, 0, 100),
    durationSeconds: clampInt(summary.durationSeconds, 0, 3600),
    topicStats: {
      central_tendency: {
        total: centralTotal,
        correct: centralCorrect,
        accuracy: centralAccuracy,
      },
      variability: {
        total: varTotal,
        correct: varCorrect,
        accuracy: varAccuracy,
      },
    },
    appVersion: appVersion.trim(),
  };
}

export function validateGameSubmissionPayload(payload: GameSubmissionPayload): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (payload.schemaVersion !== 1) {
    errors.push('schemaVersion must be 1');
  }

  if (
    payload.studentId.length < STUDENT_ID_VALIDATION_CONFIG.minLength ||
    payload.studentId.length > STUDENT_ID_VALIDATION_CONFIG.maxLength ||
    !STUDENT_ID_VALIDATION_CONFIG.allowedPattern.test(payload.studentId)
  ) {
    errors.push('studentId violates blueprint format constraints');
  }

  if (!SESSION_ID_PATTERN.test(payload.sessionId)) {
    errors.push('sessionId must match ^[a-zA-Z0-9_-]{8,64}$');
  }

  if (payload.questionCount !== 5 && payload.questionCount !== 10) {
    errors.push('questionCount must be 5 or 10');
  }

  if (
    payload.correctCount + payload.incorrectCount + payload.timedOutCount !==
    payload.questionCount
  ) {
    errors.push('outcome counts must sum to questionCount');
  }

  if (
    payload.topicStats.central_tendency.total +
      payload.topicStats.variability.total !==
    payload.questionCount
  ) {
    errors.push('topicStats totals must sum to questionCount');
  }

  if (
    payload.topicSelection === 'central_tendency' &&
    payload.topicStats.variability.total !== 0
  ) {
    errors.push('variability total must be 0 for central_tendency topic');
  }

  if (
    payload.topicSelection === 'variability' &&
    payload.topicStats.central_tendency.total !== 0
  ) {
    errors.push('central_tendency total must be 0 for variability topic');
  }

  if (payload.score < 0 || payload.score > payload.questionCount * 100) {
    errors.push('score out of valid range');
  }

  if (payload.accuracy < 0 || payload.accuracy > 100) {
    errors.push('accuracy out of valid range');
  }

  if (payload.durationSeconds < 0 || payload.durationSeconds > 3600) {
    errors.push('durationSeconds out of valid range');
  }

  if (!APP_VERSION_PATTERN.test(payload.appVersion)) {
    errors.push('appVersion invalid');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
