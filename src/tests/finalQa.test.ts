import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {evaluateCalculationSubmission, formatExpectedAnswerForDisplay} from '../features/game/answerChecker';
import {
  advanceCalculationQuestion,
  applyHintToSession,
  createCalculationArenaSession,
  submitCalculationAnswer,
  tickCalculationTimer,
  toUnifiedCalculationSummary,
} from '../features/game/calculationSession';
import {
  advanceConceptQuestion,
  applyConceptHint,
  buildConceptSessionSummary,
  createConceptBlitzSession,
  selectConceptOption,
  submitConceptAnswer,
  tickConceptTimer,
} from '../features/game/conceptSession';
import {validateGameConfig} from '../features/game/constants';
import {resolveFirebaseConfig} from '../lib/firebase/config';
import {
  buildGameSubmissionPayload,
  validateGameSubmissionPayload,
} from '../lib/firebase/submissionPayload';
import {sortAscending} from '../lib/statistics/index';
import {validateStudentId} from '../lib/validation/studentId';
import type {Difficulty, GameConfig, QuestionCount, TopicSelection} from '../types/game';

describe('Module 8 — Final End-to-End QA Audit', () => {
  it('validates Student ID trimming, rejects empty/malformed IDs, and accepts all Game Setup combinations', () => {
    assert.equal(validateStudentId('').isValid, false);
    assert.equal(validateStudentId('   ').isValid, false);
    assert.equal(validateStudentId('6601 0001').isValid, false);

    const trimmed = validateStudentId('  66010999  ');
    assert.equal(trimmed.isValid, true);
    assert.equal(trimmed.normalizedValue, '66010999');

    const topics: TopicSelection[] = ['central_tendency', 'variability', 'mixed'];
    const difficulties: Difficulty[] = ['basic', 'intermediate', 'advanced'];
    const counts: QuestionCount[] = [5, 10];

    for (const mode of ['calculation', 'concept'] as const) {
      for (const topic of topics) {
        for (const difficulty of difficulties) {
          for (const questionCount of counts) {
            const config: GameConfig = {mode, topic, difficulty, questionCount};
            assert.equal(validateGameConfig(config).isValid, true);
          }
        }
      }
    }
  });

  it('completes a full 10-question Calculation Arena session without mutating datasets, enforcing mode decimal limits, and emitting valid Firestore payload', () => {
    const config: GameConfig = {
      mode: 'calculation',
      topic: 'mixed',
      difficulty: 'advanced',
      questionCount: 10,
    };
    let session = createCalculationArenaSession({
      studentId: '66010999',
      config,
      seed: 8081,
    });
    assert.equal(session.questions.length, 10);
    assert.equal(session.timeLimitSeconds, 120);

    // Ensure sortAscending never mutates dataset
    const originalCopy = [...session.questions[0].dataset];
    const sorted = sortAscending(session.questions[0].dataset);
    assert.deepEqual(session.questions[0].dataset, originalCopy);
    assert.equal(sorted.length, originalCopy.length);

    // Verify mode rejects > 2 decimal places
    const modeQ = session.questions.find((q) => q.expectedAnswer.kind === 'mode');
    if (modeQ) {
      const decimalCheck = evaluateCalculationSubmission(modeQ, {
        rawInput: '4.123',
        noModeSelected: false,
      });
      assert.equal(decimalCheck.isValid, false);
    }

    for (let i = 0; i < session.questions.length; i += 1) {
      const q = session.questions[i];
      if (i < 6) {
        if (i === 0) session = applyHintToSession(session);
        const sub =
          q.expectedAnswer.kind === 'mode' && q.expectedAnswer.status === 'no_mode'
            ? {rawInput: '', noModeSelected: true}
            : {rawInput: formatExpectedAnswerForDisplay(q), noModeSelected: false};
        session = submitCalculationAnswer(session, sub);
      } else if (i < 8) {
        session = submitCalculationAnswer(session, {
          rawInput: '-99999',
          noModeSelected: false,
        });
      } else {
        for (let s = 0; s < 120; s += 1) {
          session = tickCalculationTimer(session);
        }
      }
      session = advanceCalculationQuestion(session);
    }

    const summary = toUnifiedCalculationSummary(session);
    assert.equal(summary.totalQuestions, 10);
    assert.equal(summary.correctCount, 6);
    assert.equal(summary.incorrectCount, 2);
    assert.equal(summary.timedOutCount, 2);
    assert.equal(summary.accuracy, 60); // 6 / 10 including timeouts
    assert.equal(summary.score, 590); // 5 * 100 + 1 * 90
    assert.equal(summary.bestStreak, 6);

    const payload = buildGameSubmissionPayload(summary, 'qa_session_calc_10');
    assert.equal(validateGameSubmissionPayload(payload).isValid, true);
  });

  it('completes a full 10-question Concept Blitz session and supports env-only Netlify Firebase resolution without applet config', () => {
    const config: GameConfig = {
      mode: 'concept',
      topic: 'variability',
      difficulty: 'intermediate',
      questionCount: 10,
    };
    let session = createConceptBlitzSession({
      studentId: '66010888',
      config,
      seed: 8082,
    });
    assert.equal(session.questions.length, 10);
    assert.equal(session.timeLimitSeconds, 40);

    for (let i = 0; i < session.questions.length; i += 1) {
      const q = session.questions[i];
      assert.equal(q.options.length, 4);
      assert.ok(q.explanation.length > 0);
      if (i === 0) {
        session = applyConceptHint(session);
      }
      if (i < 7) {
        session = selectConceptOption(session, q.correctOption);
        session = submitConceptAnswer(session);
      } else {
        for (let s = 0; s < 40; s += 1) {
          session = tickConceptTimer(session);
        }
      }
      session = advanceConceptQuestion(session);
    }

    const summary = buildConceptSessionSummary(session);
    assert.equal(summary.correctCount, 7);
    assert.equal(summary.timedOutCount, 3);
    assert.equal(summary.accuracy, 70);
    assert.equal(summary.score, 690);

    const payload = buildGameSubmissionPayload(summary, 'qa_session_concept_10');
    assert.equal(validateGameSubmissionPayload(payload).isValid, true);

    const netlifyEnvOnly = resolveFirebaseConfig(
      {
        VITE_FIREBASE_API_KEY: 'netlify-api-key',
        VITE_FIREBASE_PROJECT_ID: 'ie311-prod-app',
        VITE_FIREBASE_APP_ID: '1:999:web:netlify',
      },
      null,
    );
    assert.equal(netlifyEnvOnly.isConfigured, true);
    assert.equal(netlifyEnvOnly.source, 'env');
    assert.equal(netlifyEnvOnly.config?.firestoreDatabaseId, undefined);
  });
});
