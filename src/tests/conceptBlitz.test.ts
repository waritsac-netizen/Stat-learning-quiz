import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  advanceConceptQuestion,
  applyConceptHint,
  buildConceptSessionRecord,
  createConceptBlitzSession,
  selectConceptOption,
  submitConceptAnswer,
  tickConceptTimer,
} from '../features/game/conceptSession';
import {SCORING_CONFIG} from '../features/game/scoring';
import type {ConceptOptionLabel} from '../features/questions/types';
import type {GameConfig} from '../types/game';

const BASE_CONCEPT_CONFIG_5: GameConfig = {
  mode: 'concept',
  topic: 'central_tendency',
  difficulty: 'basic',
  questionCount: 5,
};

const BASE_CONCEPT_CONFIG_10: GameConfig = {
  mode: 'concept',
  topic: 'mixed',
  difficulty: 'intermediate',
  questionCount: 10,
};

function findWrongOption(correct: ConceptOptionLabel): ConceptOptionLabel {
  const all: ConceptOptionLabel[] = ['A', 'B', 'C', 'D'];
  return all.find((opt) => opt !== correct) ?? 'A';
}

describe('Module 5 — Concept & Intuition Blitz', () => {
  it('1–3. initializes 5 and 10 question sessions from Game Setup with 4 options (A–D) per question and 40s timer', () => {
    const session5 = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_5,
      seed: 1001,
      startedAt: '2026-12-15T10:00:00.000Z',
    });

    assert.equal(session5.generationError, null);
    assert.equal(session5.questions.length, 5);
    assert.equal(session5.timeLimitSeconds, SCORING_CONFIG.conceptTimeLimitSeconds);
    assert.equal(session5.timeRemainingSeconds, 40);
    assert.equal(session5.questionState, 'in_progress');
    for (const q of session5.questions) {
      assert.equal(q.options.length, 4);
      assert.deepEqual(
        q.options.map((o) => o.label),
        ['A', 'B', 'C', 'D'],
      );
    }

    const session10 = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_10,
      seed: 1002,
    });
    assert.equal(session10.generationError, null);
    assert.equal(session10.questions.length, 10);
  });

  it('4–8. allows selecting and changing option before submit, detects correct/incorrect, and rejects empty submit', () => {
    let session = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_5,
      seed: 2002,
    });

    // Submitting without an answer must not submit or stop the timer
    session = submitConceptAnswer(session);
    assert.equal(session.questionState, 'in_progress');
    assert.ok(session.selectionError);
    assert.equal(session.results.length, 0);

    const q1 = session.questions[0];
    const wrong = findWrongOption(q1.correctOption);

    // Select wrong option first, then change to correct option before submitting
    session = selectConceptOption(session, wrong);
    assert.equal(session.selectedOption, wrong);
    assert.equal(session.selectionError, null);

    session = selectConceptOption(session, q1.correctOption);
    assert.equal(session.selectedOption, q1.correctOption);

    // Submit correct answer
    session = submitConceptAnswer(session);
    assert.equal(session.questionState, 'answered');
    assert.equal(session.lastResult?.outcome, 'correct');
    assert.equal(session.lastResult?.selectedOption, q1.correctOption);
    assert.equal(session.lastResult?.correctOption, q1.correctOption);

    // Next question -> submit incorrect answer
    session = advanceConceptQuestion(session);
    const q2 = session.questions[1];
    const wrongQ2 = findWrongOption(q2.correctOption);
    session = selectConceptOption(session, wrongQ2);
    session = submitConceptAnswer(session);
    assert.equal(session.questionState, 'answered');
    assert.equal(session.lastResult?.outcome, 'incorrect');
    assert.equal(session.lastResult?.selectedOption, wrongQ2);
    assert.equal(session.lastResult?.correctOption, q2.correctOption);
  });

  it('9–10. counts down 40s timer, handles timeout without negative time, and prevents duplicate submissions', () => {
    let session = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_5,
      seed: 3003,
    });

    // Tick 39 times -> 1 second remaining
    for (let s = 0; s < 39; s += 1) {
      session = tickConceptTimer(session);
    }
    assert.equal(session.timeRemainingSeconds, 1);
    assert.equal(session.questionState, 'in_progress');

    // 40th tick -> timeout
    session = tickConceptTimer(session);
    assert.equal(session.timeRemainingSeconds, 0);
    assert.equal(session.questionState, 'timed_out');
    assert.equal(session.results.length, 1);
    assert.equal(session.results[0].outcome, 'timed_out');
    assert.equal(session.results[0].completionStatus, 'timed_out');
    assert.equal(session.results[0].timeTakenSeconds, 40);

    // Extra ticks never produce negative time or duplicate records
    session = tickConceptTimer(session);
    assert.equal(session.timeRemainingSeconds, 0);
    assert.equal(session.results.length, 1);

    // Changing selection or submitting after timeout is blocked
    session = selectConceptOption(session, 'A');
    session = submitConceptAnswer(session);
    assert.equal(session.questionState, 'timed_out');
    assert.equal(session.results.length, 1);

    // On next question, duplicate submission after answered is also blocked
    session = advanceConceptQuestion(session);
    const q2 = session.questions[1];
    session = selectConceptOption(session, q2.correctOption);
    session = submitConceptAnswer(session);
    assert.equal(session.results.length, 2);

    session = submitConceptAnswer(session);
    assert.equal(session.results.length, 2);
  });

  it('11–12. allows hint only once per question and Next Question resets timer, selection, and hint state', () => {
    let session = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_5,
      seed: 4004,
    });

    for (let s = 0; s < 12; s += 1) {
      session = tickConceptTimer(session);
    }
    assert.equal(session.timeRemainingSeconds, 28);

    session = applyConceptHint(session);
    assert.equal(session.hintUsed, true);
    // Calling hint again does not alter state
    const afterSecondHint = applyConceptHint(session);
    assert.equal(afterSecondHint, session);

    const q1 = session.questions[0];
    session = selectConceptOption(session, q1.correctOption);
    session = submitConceptAnswer(session);
    assert.equal(session.results[0].hintUsed, true);
    assert.equal(session.results[0].timeTakenSeconds, 12);

    // Advance to Q2 -> timer, selection, and hint must reset cleanly
    session = advanceConceptQuestion(session);
    assert.equal(session.currentIndex, 1);
    assert.equal(session.questionState, 'in_progress');
    assert.equal(session.timeRemainingSeconds, 40);
    assert.equal(session.selectedOption, null);
    assert.equal(session.hintUsed, false);
  });

  it('13–14. completes session after final question and preserves full session results for Module 6', () => {
    let session = createConceptBlitzSession({
      studentId: '66010001',
      config: BASE_CONCEPT_CONFIG_5,
      seed: 5005,
      startedAt: '2026-12-15T10:00:00.000Z',
    });

    for (let i = 0; i < session.questions.length; i += 1) {
      for (let t = 0; t < 5; t += 1) {
        session = tickConceptTimer(session);
      }
      const q = session.questions[i];
      if (i % 2 === 0) {
        session = applyConceptHint(session);
      }
      const chosen =
        i < 3 ? q.correctOption : findWrongOption(q.correctOption);
      session = selectConceptOption(session, chosen);
      session = submitConceptAnswer(session);
      session = advanceConceptQuestion(session, '2026-12-15T10:02:30.000Z');
    }

    assert.equal(session.questionState, 'session_completed');
    assert.equal(session.completedAt, '2026-12-15T10:02:30.000Z');

    const record = buildConceptSessionRecord(session);
    assert.equal(record.studentId, '66010001');
    assert.equal(record.mode, 'concept');
    assert.equal(record.topicSelection, 'central_tendency');
    assert.equal(record.difficulty, 'basic');
    assert.equal(record.questionCount, 5);
    assert.equal(record.startedAt, '2026-12-15T10:00:00.000Z');
    assert.equal(record.completedAt, '2026-12-15T10:02:30.000Z');
    assert.equal(record.questionResults.length, 5);

    assert.equal(record.questionResults[0].outcome, 'correct');
    assert.equal(record.questionResults[0].hintUsed, true);
    assert.equal(record.questionResults[0].timeTakenSeconds, 5);
    assert.equal(record.questionResults[0].completionStatus, 'completed');
    assert.equal(record.questionResults[3].outcome, 'incorrect');
  });
});
