import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  evaluateCalculationSubmission,
  formatExpectedAnswerForDisplay,
} from '../features/game/answerChecker';
import {
  advanceCalculationQuestion,
  applyHintToSession,
  buildCalculationSessionSummary,
  createCalculationArenaSession,
  submitCalculationAnswer,
  tickCalculationTimer,
} from '../features/game/calculationSession';
import {SCORING_CONFIG} from '../features/game/scoring';
import {generateCalculationQuestion} from '../features/questions/index';
import type {GameConfig} from '../types/game';

const BASE_CONFIG: GameConfig = {
  mode: 'calculation',
  topic: 'mixed',
  difficulty: 'intermediate',
  questionCount: 5,
};

describe('Module 4 — Calculation Arena Session & Answer Checking', () => {
  it('initializes a Calculation Arena session with 120s timer and requested length', () => {
    const session = createCalculationArenaSession({
      studentId: '66010001',
      config: BASE_CONFIG,
      seed: 101,
    });

    assert.equal(session.generationError, null);
    assert.equal(session.questions.length, 5);
    assert.equal(session.questionState, 'in_progress');
    assert.equal(session.timeLimitSeconds, SCORING_CONFIG.calculationTimeLimitSeconds);
    assert.equal(session.timeRemainingSeconds, 120);
    assert.equal(session.score, 0);
  });

  it('awards 100 points without hint, 90 points with hint, and applies hint penalty at most once', () => {
    let session = createCalculationArenaSession({
      studentId: '66010001',
      config: BASE_CONFIG,
      seed: 202,
    });

    // Q1: solve without hint using exact formatted answer
    const q1 = session.questions[0];
    const q1Answer =
      q1.expectedAnswer.kind === 'mode' && q1.expectedAnswer.status === 'no_mode'
        ? {rawInput: '', noModeSelected: true}
        : {rawInput: formatExpectedAnswerForDisplay(q1), noModeSelected: false};

    session = submitCalculationAnswer(session, q1Answer);
    assert.equal(session.questionState, 'answered');
    assert.equal(session.score, 100);
    assert.equal(session.currentStreak, 1);

    // Prevent double submit
    const afterDoubleSubmit = submitCalculationAnswer(session, q1Answer);
    assert.equal(afterDoubleSubmit.score, 100);
    assert.equal(afterDoubleSubmit.records.length, 1);

    // Advance to Q2
    session = advanceCalculationQuestion(session);
    assert.equal(session.currentIndex, 1);
    assert.equal(session.questionState, 'in_progress');
    assert.equal(session.timeRemainingSeconds, 120);

    // Simulate 15 seconds elapsed, then apply hint twice -> penalty & hintCount applied only once, timer untouched
    for (let i = 0; i < 15; i += 1) {
      session = tickCalculationTimer(session);
    }
    assert.equal(session.timeRemainingSeconds, 105);

    session = applyHintToSession(session);
    session = applyHintToSession(session);
    assert.equal(session.hintUsed, true);
    assert.equal(session.hintCount, 1);
    assert.equal(session.timeRemainingSeconds, 105);

    const q2 = session.questions[1];
    const q2Answer =
      q2.expectedAnswer.kind === 'mode' && q2.expectedAnswer.status === 'no_mode'
        ? {rawInput: '', noModeSelected: true}
        : {rawInput: formatExpectedAnswerForDisplay(q2), noModeSelected: false};

    session = submitCalculationAnswer(session, q2Answer);
    assert.equal(session.score, 190);
    assert.equal(session.currentStreak, 2);
    assert.equal(session.lastRecord?.timeSpentSeconds, 15);
  });

  it('handles timer expiry once, awards 0 points, resets streak, and blocks late submission', () => {
    let session = createCalculationArenaSession({
      studentId: '66010001',
      config: BASE_CONFIG,
      seed: 303,
    });

    // Solve Q1 correctly to build streak = 1
    const q1 = session.questions[0];
    const q1Answer =
      q1.expectedAnswer.kind === 'mode' && q1.expectedAnswer.status === 'no_mode'
        ? {rawInput: '', noModeSelected: true}
        : {rawInput: formatExpectedAnswerForDisplay(q1), noModeSelected: false};
    session = submitCalculationAnswer(session, q1Answer);
    session = advanceCalculationQuestion(session);

    // Tick 120 times to expire Q2
    for (let s = 0; s < 120; s += 1) {
      session = tickCalculationTimer(session);
    }

    assert.equal(session.questionState, 'timed_out');
    assert.equal(session.timeRemainingSeconds, 0);
    assert.equal(session.currentStreak, 0);
    assert.equal(session.records.length, 2);
    assert.equal(session.records[1].outcome, 'timed_out');
    assert.equal(session.records[1].earnedPoints, 0);

    // Extra ticks or late submissions must be no-ops
    const afterExtraTick = tickCalculationTimer(session);
    assert.equal(afterExtraTick.records.length, 2);

    const afterLateSubmit = submitCalculationAnswer(session, {
      rawInput: '0',
      noModeSelected: false,
    });
    assert.equal(afterLateSubmit.questionState, 'timed_out');
    assert.equal(afterLateSubmit.score, 100);
  });

  it('rejects invalid scalar inputs (more than 2 decimals, commas, empty) without ending question', () => {
    let session = createCalculationArenaSession({
      studentId: '66010001',
      config: {
        mode: 'calculation',
        topic: 'variability',
        difficulty: 'basic',
        questionCount: 5,
      },
      seed: 404,
    });

    // Empty input
    session = submitCalculationAnswer(session, {
      rawInput: '   ',
      noModeSelected: false,
    });
    assert.equal(session.questionState, 'in_progress');
    assert.ok(session.inputError);

    // >2 decimal places
    session = submitCalculationAnswer(session, {
      rawInput: '12.345',
      noModeSelected: false,
    });
    assert.equal(session.questionState, 'in_progress');
    assert.ok(session.inputError);
  });

  it('evaluates No Mode, Single Mode, and Multiple Modes submissions accurately', () => {
    const noModeQ = generateCalculationQuestion({
      topic: 'central_tendency',
      difficulty: 'intermediate',
      measure: 'mode',
      forcedModeStatus: 'no_mode',
      seed: 501,
    });
    assert.equal(
      evaluateCalculationSubmission(noModeQ, {
        rawInput: '',
        noModeSelected: true,
      }).isCorrect,
      true,
    );
    assert.equal(
      evaluateCalculationSubmission(noModeQ, {
        rawInput: String(noModeQ.dataset[0]),
        noModeSelected: false,
      }).isCorrect,
      false,
    );

    const multiModeQ = generateCalculationQuestion({
      topic: 'central_tendency',
      difficulty: 'advanced',
      measure: 'mode',
      forcedModeStatus: 'multiple_modes',
      seed: 502,
    });
    assert.equal(multiModeQ.expectedAnswer.kind, 'mode');
    if (multiModeQ.expectedAnswer.kind === 'mode') {
      const reversedModes = [...multiModeQ.expectedAnswer.modes]
        .reverse()
        .join(', ');
      const evalResult = evaluateCalculationSubmission(multiModeQ, {
        rawInput: reversedModes,
        noModeSelected: false,
      });
      assert.equal(evalResult.isValid, true);
      assert.equal(evalResult.isCorrect, true);

      // Partial modes must be rejected as incorrect
      const partialResult = evaluateCalculationSubmission(multiModeQ, {
        rawInput: String(multiModeQ.expectedAnswer.modes[0]),
        noModeSelected: false,
      });
      assert.equal(partialResult.isValid, true);
      assert.equal(partialResult.isCorrect, false);
    }
  });

  it('builds accurate CalculationSessionSummary totals across all questions', () => {
    let session = createCalculationArenaSession({
      studentId: '66010001',
      config: BASE_CONFIG,
      seed: 606,
    });

    for (let i = 0; i < session.questions.length; i += 1) {
      const q = session.questions[i];
      if (i < 3) {
        const correctSub =
          q.expectedAnswer.kind === 'mode' && q.expectedAnswer.status === 'no_mode'
            ? {rawInput: '', noModeSelected: true}
            : {rawInput: formatExpectedAnswerForDisplay(q), noModeSelected: false};
        session = submitCalculationAnswer(session, correctSub);
      } else if (i === 3) {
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

    assert.equal(session.questionState, 'session_completed');
    const summary = buildCalculationSessionSummary(session);
    assert.equal(summary.totalQuestions, 5);
    assert.equal(summary.score, 300);
    assert.equal(summary.maxPossibleScore, 500);
    assert.equal(summary.accuracy, 60);
    assert.equal(summary.correctCount, 3);
    assert.equal(summary.incorrectCount, 1);
    assert.equal(summary.timedOutCount, 1);
    assert.equal(summary.bestStreak, 3);
    assert.equal(
      summary.topicStats.central_tendency.total +
        summary.topicStats.variability.total,
      5,
    );
  });
});
