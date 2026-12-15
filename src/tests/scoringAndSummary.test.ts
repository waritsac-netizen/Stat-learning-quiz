import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {formatExpectedAnswerForDisplay} from '../features/game/answerChecker';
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
import {
  calculateQuestionAwardedScore,
  calculateStreakMetrics,
  SCORING_CONFIG,
} from '../features/game/scoring';
import type {ConceptOptionLabel} from '../features/questions/types';
import type {GameConfig} from '../types/game';

function findWrongOption(correct: ConceptOptionLabel): ConceptOptionLabel {
  const all: ConceptOptionLabel[] = ['A', 'B', 'C', 'D'];
  return all.find((opt) => opt !== correct) ?? 'A';
}

describe('Module 6 — Unified Solution & Scoring System', () => {
  it('applies exact Module 6 scoring rules across correct, hint, incorrect, and timeout', () => {
    assert.equal(SCORING_CONFIG.maxPointsPerQuestion, 100);
    assert.equal(SCORING_CONFIG.hintPenaltyPoints, 10);

    // Correct without hint -> 100
    assert.equal(calculateQuestionAwardedScore('correct', false), 100);
    // Correct with hint -> 90 (100 - 10)
    assert.equal(calculateQuestionAwardedScore('correct', true), 90);
    // Incorrect without/with hint -> 0 (never negative)
    assert.equal(calculateQuestionAwardedScore('incorrect', false), 0);
    assert.equal(calculateQuestionAwardedScore('incorrect', true), 0);
    // Timed out without/with hint -> 0 (never negative)
    assert.equal(calculateQuestionAwardedScore('timed_out', false), 0);
    assert.equal(calculateQuestionAwardedScore('timed_out', true), 0);
    // Custom maxPoints scales 10% penalty and never drops below 0
    assert.equal(calculateQuestionAwardedScore('correct', true, 5), 4);
    assert.equal(calculateQuestionAwardedScore('correct', true, 0), 0);
  });

  it('tracks incrementing streaks and resets on incorrect or timed_out', () => {
    const metrics = calculateStreakMetrics([
      'correct',
      'correct',
      'correct',
      'incorrect',
      'correct',
      'timed_out',
      'correct',
      'correct',
    ]);
    assert.equal(metrics.bestStreak, 3);
    assert.equal(metrics.currentStreak, 2);

    const allMiss = calculateStreakMetrics(['incorrect', 'timed_out']);
    assert.equal(allMiss.bestStreak, 0);
    assert.equal(allMiss.currentStreak, 0);
  });

  it('produces complete UnifiedSessionSummary for Concept & Intuition Blitz with scoring, streak, hints, and explanations', () => {
    const config: GameConfig = {
      mode: 'concept',
      topic: 'mixed',
      difficulty: 'intermediate',
      questionCount: 5,
    };

    let session = createConceptBlitzSession({
      studentId: '66010123',
      config,
      seed: 601,
      startedAt: '2026-12-15T12:00:00.000Z',
    });

    // Q1: correct without hint -> +100, streak 1
    for (let t = 0; t < 6; t += 1) session = tickConceptTimer(session);
    session = selectConceptOption(session, session.questions[0].correctOption);
    session = submitConceptAnswer(session);
    assert.equal(session.score, 100);
    assert.equal(session.currentStreak, 1);
    session = advanceConceptQuestion(session);

    // Q2: correct with hint -> +90, streak 2
    for (let t = 0; t < 10; t += 1) session = tickConceptTimer(session);
    session = applyConceptHint(session);
    session = selectConceptOption(session, session.questions[1].correctOption);
    session = submitConceptAnswer(session);
    assert.equal(session.score, 190);
    assert.equal(session.currentStreak, 2);
    session = advanceConceptQuestion(session);

    // Q3: incorrect with hint -> +0, streak resets to 0
    for (let t = 0; t < 8; t += 1) session = tickConceptTimer(session);
    session = applyConceptHint(session);
    session = selectConceptOption(
      session,
      findWrongOption(session.questions[2].correctOption),
    );
    session = submitConceptAnswer(session);
    assert.equal(session.score, 190);
    assert.equal(session.currentStreak, 0);
    assert.equal(session.bestStreak, 2);
    session = advanceConceptQuestion(session);

    // Q4: timed out -> +0, streak stays 0
    for (let t = 0; t < 40; t += 1) session = tickConceptTimer(session);
    assert.equal(session.questionState, 'timed_out');
    session = advanceConceptQuestion(session);

    // Q5: correct without hint -> +100, streak 1
    for (let t = 0; t < 4; t += 1) session = tickConceptTimer(session);
    session = selectConceptOption(session, session.questions[4].correctOption);
    session = submitConceptAnswer(session);
    session = advanceConceptQuestion(session, '2026-12-15T12:01:08.000Z');

    assert.equal(session.questionState, 'session_completed');
    const summary = buildConceptSessionSummary(session);

    assert.equal(summary.studentId, '66010123');
    assert.equal(summary.totalQuestions, 5);
    assert.equal(summary.score, 290);
    assert.equal(summary.maxPossibleScore, 500);
    assert.equal(summary.correctCount, 3);
    assert.equal(summary.incorrectCount, 1);
    assert.equal(summary.timedOutCount, 1);
    assert.equal(summary.accuracy, 60);
    assert.equal(summary.hintCount, 2);
    assert.equal(summary.bestStreak, 2);
    assert.equal(summary.durationSeconds, 6 + 10 + 8 + 40 + 4);
    assert.equal(summary.startedAt, '2026-12-15T12:00:00.000Z');
    assert.equal(summary.completedAt, '2026-12-15T12:01:08.000Z');
    assert.equal(
      summary.topicStats.central_tendency.total +
        summary.topicStats.variability.total,
      5,
    );
    assert.equal(
      summary.strengths.length + summary.areasToReview.length,
      (summary.topicStats.central_tendency.total > 0 ? 1 : 0) +
        (summary.topicStats.variability.total > 0 ? 1 : 0),
    );
    assert.equal(summary.items.length, 5);
    assert.equal(summary.items[0].kind, 'concept');
    if (summary.items[0].kind === 'concept') {
      assert.ok(summary.items[0].question.explanation.length > 0);
    }
  });

  it('produces complete UnifiedSessionSummary for Calculation Arena with step-by-step metadata and timestamps', () => {
    const config: GameConfig = {
      mode: 'calculation',
      topic: 'variability',
      difficulty: 'basic',
      questionCount: 5,
    };

    let session = createCalculationArenaSession({
      studentId: '66010456',
      config,
      seed: 602,
      startedAt: '2026-12-15T13:00:00.000Z',
    });

    for (let i = 0; i < session.questions.length; i += 1) {
      const q = session.questions[i];
      if (i === 0) {
        // Correct with hint -> 90 points
        for (let t = 0; t < 15; t += 1) session = tickCalculationTimer(session);
        session = applyHintToSession(session);
        const sub =
          q.expectedAnswer.kind === 'mode' && q.expectedAnswer.status === 'no_mode'
            ? {rawInput: '', noModeSelected: true}
            : {rawInput: formatExpectedAnswerForDisplay(q), noModeSelected: false};
        session = submitCalculationAnswer(session, sub);
      } else if (i === 1 || i === 2) {
        // Correct without hint -> 100 points each
        for (let t = 0; t < 10; t += 1) session = tickCalculationTimer(session);
        const sub =
          q.expectedAnswer.kind === 'mode' && q.expectedAnswer.status === 'no_mode'
            ? {rawInput: '', noModeSelected: true}
            : {rawInput: formatExpectedAnswerForDisplay(q), noModeSelected: false};
        session = submitCalculationAnswer(session, sub);
      } else if (i === 3) {
        // Incorrect with hint -> 0 points
        session = applyHintToSession(session);
        session = submitCalculationAnswer(session, {
          rawInput: '-99999',
          noModeSelected: false,
        });
      } else {
        // Timed out -> 0 points
        for (let t = 0; t < 120; t += 1) session = tickCalculationTimer(session);
      }

      session = advanceCalculationQuestion(
        session,
        i === session.questions.length - 1 ? '2026-12-15T13:03:00.000Z' : undefined,
      );
    }

    const summary = toUnifiedCalculationSummary(session);
    assert.equal(summary.studentId, '66010456');
    assert.equal(summary.score, 290);
    assert.equal(summary.maxPossibleScore, 500);
    assert.equal(summary.correctCount, 3);
    assert.equal(summary.incorrectCount, 1);
    assert.equal(summary.timedOutCount, 1);
    assert.equal(summary.accuracy, 60);
    assert.equal(summary.hintCount, 2);
    assert.equal(summary.bestStreak, 3);
    assert.equal(summary.durationSeconds, 15 + 10 + 10 + 0 + 120);
    assert.equal(summary.startedAt, '2026-12-15T13:00:00.000Z');
    assert.equal(summary.completedAt, '2026-12-15T13:03:00.000Z');
    assert.equal(summary.topicStats.variability.total, 5);
    assert.equal(summary.topicStats.variability.accuracy, 60);
    assert.equal(summary.areasToReview.length, 1);
    assert.equal(summary.areasToReview[0].topic, 'variability');
    assert.equal(summary.items[0].kind, 'calculation');
    if (summary.items[0].kind === 'calculation') {
      assert.ok(summary.items[0].question.solutionMetadata.formulaName.length > 0);
      assert.ok(
        summary.items[0].question.solutionMetadata.formulaExpression.length > 0,
      );
      assert.ok(summary.items[0].question.solutionMetadata.engineResult);
    }
  });
});
