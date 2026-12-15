import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  clearLocalSessionHistory,
  computeLocalLearningInsights,
  createLocalHistoryEntry,
  loadLocalSessionHistory,
  saveLocalSessionEntry,
  updateLocalSessionCloudStatus,
} from '../features/game/localHistory';
import type {UnifiedSessionSummary} from '../features/game/sessionSummary';
import {resolveFirebaseConfig} from '../lib/firebase/config';
import {
  buildFirestoreErrorInfo,
  formatFirestoreFailureMessage,
  OperationType,
} from '../lib/firebase/errorHandling';
import {
  buildGameSubmissionPayload,
  generateSessionId,
  validateGameSubmissionPayload,
} from '../lib/firebase/submissionPayload';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function createSampleSummary(
  overrides: Partial<UnifiedSessionSummary> = {},
): UnifiedSessionSummary {
  return {
    studentId: '66010001',
    config: {
      mode: 'calculation',
      topic: 'mixed',
      difficulty: 'intermediate',
      questionCount: 5,
    },
    totalQuestions: 5,
    score: 390,
    maxPossibleScore: 500,
    accuracy: 80,
    correctCount: 4,
    incorrectCount: 1,
    timedOutCount: 0,
    hintCount: 1,
    bestStreak: 3,
    durationSeconds: 185,
    topicStats: {
      central_tendency: {
        topic: 'central_tendency',
        total: 3,
        correct: 3,
        accuracy: 100,
      },
      variability: {topic: 'variability', total: 2, correct: 1, accuracy: 50},
    },
    strengths: [{topic: 'central_tendency', total: 3, correct: 3, accuracy: 100}],
    areasToReview: [{topic: 'variability', total: 2, correct: 1, accuracy: 50}],
    items: [],
    startedAt: '2026-12-15T10:00:00.000Z',
    completedAt: '2026-12-15T10:03:05.000Z',
    ...overrides,
  };
}

describe('Module 7 — Firebase Config, Minimal Submission Payload & Local History', () => {
  it('resolves Firebase config from VITE_FIREBASE_* env vars, falls back to applet config, and reports clear unconfigured error', () => {
    const envRes = resolveFirebaseConfig(
      {
        VITE_FIREBASE_API_KEY: 'test-api-key',
        VITE_FIREBASE_PROJECT_ID: 'ie311-test-proj',
        VITE_FIREBASE_APP_ID: '1:123:web:abc',
      },
      null,
    );
    assert.equal(envRes.isConfigured, true);
    assert.equal(envRes.source, 'env');
    assert.equal(envRes.config?.authDomain, 'ie311-test-proj.firebaseapp.com');

    const partialEnv = resolveFirebaseConfig(
      {
        VITE_FIREBASE_API_KEY: 'test-api-key',
        VITE_FIREBASE_PROJECT_ID: '',
        VITE_FIREBASE_APP_ID: '',
      },
      {
        apiKey: 'fallback-key',
        projectId: 'fallback-proj',
        appId: '1:1:web:fb',
      },
    );
    assert.equal(partialEnv.isConfigured, false);
    assert.ok(partialEnv.errorMessage);

    const fallbackRes = resolveFirebaseConfig(
      {},
      {
        apiKey: 'fallback-key',
        projectId: 'fallback-proj',
        appId: '1:1:web:fb',
        firestoreDatabaseId: 'named-db',
      },
    );
    assert.equal(fallbackRes.isConfigured, true);
    assert.equal(fallbackRes.source, 'applet_config');
    assert.equal(fallbackRes.config?.firestoreDatabaseId, 'named-db');

    const missingRes = resolveFirebaseConfig({}, {});
    assert.equal(missingRes.isConfigured, false);
    assert.equal(missingRes.source, 'none');
    assert.ok(missingRes.errorMessage);
  });

  it('builds a strictly minimal, validated gameSubmissions payload with zero PII, scratchpad, or question text', () => {
    const sessionId = generateSessionId();
    assert.match(sessionId, /^[a-zA-Z0-9_-]{8,64}$/);

    const summary = createSampleSummary();
    const payload = buildGameSubmissionPayload(summary, sessionId);
    const validation = validateGameSubmissionPayload(payload);

    assert.equal(validation.isValid, true);
    assert.deepEqual(validation.errors, []);

    const keys = Object.keys(payload).sort();
    assert.deepEqual(keys, [
      'accuracy',
      'appVersion',
      'correctCount',
      'difficulty',
      'durationSeconds',
      'hintCount',
      'incorrectCount',
      'mode',
      'questionCount',
      'schemaVersion',
      'score',
      'sessionId',
      'studentId',
      'timedOutCount',
      'topicSelection',
      'topicStats',
    ]);

    assert.equal('items' in payload, false);
    assert.equal('scratchpad' in payload, false);
    assert.equal('email' in payload, false);
  });

  it('rejects malformed or inconsistent submission payloads before writing to Firestore', () => {
    const valid = buildGameSubmissionPayload(
      createSampleSummary(),
      'sess_valid_123456',
    );

    const badStudent = {...valid, studentId: 'bad id with spaces!'};
    assert.equal(validateGameSubmissionPayload(badStudent).isValid, false);

    const badCounts = {...valid, correctCount: 5, incorrectCount: 2};
    assert.equal(validateGameSubmissionPayload(badCounts).isValid, false);

    const badTopicConsistency = {
      ...valid,
      topicSelection: 'central_tendency' as const,
      topicStats: {
        central_tendency: {total: 3, correct: 3, accuracy: 100},
        variability: {total: 2, correct: 1, accuracy: 50},
      },
    };
    assert.equal(validateGameSubmissionPayload(badTopicConsistency).isValid, false);
  });

  it('persists, updates cloud status, computes insights, and clears local-only session history safely', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadLocalSessionHistory(storage), []);

    const s1 = createSampleSummary({
      score: 400,
      accuracy: 80,
      topicStats: {
        central_tendency: {
          topic: 'central_tendency',
          total: 5,
          correct: 4,
          accuracy: 80,
        },
        variability: {topic: 'variability', total: 0, correct: 0, accuracy: 0},
      },
    });
    const entry1 = createLocalHistoryEntry(s1, 'sess_local_0001', 'pending');
    saveLocalSessionEntry(entry1, storage);
    updateLocalSessionCloudStatus('sess_local_0001', 'saved', storage);

    const s2 = createSampleSummary({
      score: 300,
      accuracy: 60,
      topicStats: {
        central_tendency: {
          topic: 'central_tendency',
          total: 0,
          correct: 0,
          accuracy: 0,
        },
        variability: {topic: 'variability', total: 5, correct: 3, accuracy: 60},
      },
    });
    const entry2 = createLocalHistoryEntry(s2, 'sess_local_0002', 'error');
    const history = saveLocalSessionEntry(entry2, storage);

    assert.equal(history.length, 2);
    assert.equal(history[0].sessionId, 'sess_local_0002');
    assert.equal(history[1].cloudSaveStatus, 'saved');

    const insights = computeLocalLearningInsights(history);
    assert.equal(insights.sessionCount, 2);
    assert.equal(insights.averageAccuracy, 70);
    assert.equal(insights.bestScore, 400);
    assert.equal(insights.centralTendencyAccuracy, 80);
    assert.equal(insights.variabilityAccuracy, 60);

    clearLocalSessionHistory(storage);
    assert.deepEqual(loadLocalSessionHistory(storage), []);
  });

  it('produces structured Firestore diagnostic metadata and recoverable error messages', () => {
    const diagnostic = buildFirestoreErrorInfo(
      new Error('Missing or insufficient permissions.'),
      OperationType.CREATE,
      'gameSubmissions/sess_12345678',
    );
    assert.equal(diagnostic.operationType, OperationType.CREATE);
    assert.equal(diagnostic.path, 'gameSubmissions/sess_12345678');
    assert.equal(diagnostic.authInfo.userId, null);

    assert.match(
      formatFirestoreFailureMessage(new Error('Missing or insufficient permissions.')),
      /กฎความปลอดภัยของ Firestore/,
    );
    assert.match(
      formatFirestoreFailureMessage(new Error('Failed to get document because the client is offline.')),
      /ออฟไลน์/,
    );
  });
});
