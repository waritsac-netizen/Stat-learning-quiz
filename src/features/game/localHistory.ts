import type {Difficulty, GameMode, TopicSelection} from '../../types/game';
import type {UnifiedSessionSummary} from './sessionSummary';

export const LOCAL_HISTORY_STORAGE_KEY = 'ie311_recent_sessions_v1';
export const MAX_LOCAL_HISTORY_ITEMS = 15;

export type LocalCloudSaveStatus =
  | 'pending'
  | 'saved'
  | 'not_configured'
  | 'error'
  | 'skipped';

export interface LocalSessionHistoryEntry {
  sessionId: string;
  studentId: string;
  mode: GameMode;
  topicSelection: TopicSelection;
  difficulty: Difficulty;
  questionCount: number;
  score: number;
  maxPossibleScore: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  timedOutCount: number;
  hintCount: number;
  bestStreak: number;
  durationSeconds: number;
  topicStats: {
    central_tendency: {total: number; correct: number; accuracy: number};
    variability: {total: number; correct: number; accuracy: number};
  };
  completedAtIso: string;
  cloudSaveStatus: LocalCloudSaveStatus;
}

export interface LocalLearningInsights {
  sessionCount: number;
  averageAccuracy: number;
  bestScore: number;
  totalQuestionsPracticed: number;
  centralTendencyAccuracy: number | null;
  variabilityAccuracy: number | null;
}

function getSafeStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) {
    return storage;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function isValidHistoryEntry(raw: unknown): raw is LocalSessionHistoryEntry {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.sessionId === 'string' &&
    typeof obj.studentId === 'string' &&
    (obj.mode === 'calculation' || obj.mode === 'concept') &&
    typeof obj.score === 'number' &&
    typeof obj.accuracy === 'number' &&
    typeof obj.questionCount === 'number' &&
    typeof obj.completedAtIso === 'string'
  );
}

export function loadLocalSessionHistory(
  storage?: Storage | null,
): LocalSessionHistoryEntry[] {
  const target = getSafeStorage(storage);
  if (!target) {
    return [];
  }

  try {
    const raw = target.getItem(LOCAL_HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidHistoryEntry).slice(0, MAX_LOCAL_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function createLocalHistoryEntry(
  summary: UnifiedSessionSummary,
  sessionId: string,
  cloudSaveStatus: LocalCloudSaveStatus = 'pending',
): LocalSessionHistoryEntry {
  return {
    sessionId,
    studentId: summary.studentId,
    mode: summary.config.mode,
    topicSelection: summary.config.topic,
    difficulty: summary.config.difficulty,
    questionCount: summary.totalQuestions,
    score: summary.score,
    maxPossibleScore: summary.maxPossibleScore,
    accuracy: summary.accuracy,
    correctCount: summary.correctCount,
    incorrectCount: summary.incorrectCount,
    timedOutCount: summary.timedOutCount,
    hintCount: summary.hintCount,
    bestStreak: summary.bestStreak,
    durationSeconds: summary.durationSeconds,
    topicStats: {
      central_tendency: {...summary.topicStats.central_tendency},
      variability: {...summary.topicStats.variability},
    },
    completedAtIso: summary.completedAt ?? new Date().toISOString(),
    cloudSaveStatus,
  };
}

export function saveLocalSessionEntry(
  entry: LocalSessionHistoryEntry,
  storage?: Storage | null,
): LocalSessionHistoryEntry[] {
  const target = getSafeStorage(storage);
  const existing = loadLocalSessionHistory(target);
  const deduped = existing.filter((item) => item.sessionId !== entry.sessionId);
  const updated = [entry, ...deduped].slice(0, MAX_LOCAL_HISTORY_ITEMS);

  if (target) {
    try {
      target.setItem(LOCAL_HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return updated;
}

export function updateLocalSessionCloudStatus(
  sessionId: string,
  cloudSaveStatus: LocalCloudSaveStatus,
  storage?: Storage | null,
): LocalSessionHistoryEntry[] {
  const target = getSafeStorage(storage);
  const existing = loadLocalSessionHistory(target);
  const updated = existing.map((item) =>
    item.sessionId === sessionId ? {...item, cloudSaveStatus} : item,
  );

  if (target) {
    try {
      target.setItem(LOCAL_HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return updated;
}

export function clearLocalSessionHistory(storage?: Storage | null): void {
  const target = getSafeStorage(storage);
  if (!target) {
    return;
  }
  try {
    target.removeItem(LOCAL_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function computeLocalLearningInsights(
  entries: readonly LocalSessionHistoryEntry[],
): LocalLearningInsights {
  if (entries.length === 0) {
    return {
      sessionCount: 0,
      averageAccuracy: 0,
      bestScore: 0,
      totalQuestionsPracticed: 0,
      centralTendencyAccuracy: null,
      variabilityAccuracy: null,
    };
  }

  let accuracySum = 0;
  let bestScore = 0;
  let totalQuestionsPracticed = 0;
  let ctTotal = 0;
  let ctCorrect = 0;
  let varTotal = 0;
  let varCorrect = 0;

  for (const entry of entries) {
    accuracySum += entry.accuracy;
    if (entry.score > bestScore) {
      bestScore = entry.score;
    }
    totalQuestionsPracticed += entry.questionCount;
    ctTotal += entry.topicStats?.central_tendency?.total ?? 0;
    ctCorrect += entry.topicStats?.central_tendency?.correct ?? 0;
    varTotal += entry.topicStats?.variability?.total ?? 0;
    varCorrect += entry.topicStats?.variability?.correct ?? 0;
  }

  return {
    sessionCount: entries.length,
    averageAccuracy: Math.round(accuracySum / entries.length),
    bestScore,
    totalQuestionsPracticed,
    centralTendencyAccuracy:
      ctTotal > 0 ? Math.round((ctCorrect / ctTotal) * 100) : null,
    variabilityAccuracy:
      varTotal > 0 ? Math.round((varCorrect / varTotal) * 100) : null,
  };
}
