import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {type FormEvent, useCallback, useEffect, useState} from 'react';
import {ConceptSolutionPanel} from '../components/ConceptSolutionPanel';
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
  getDifficultyLabel,
  getTopicLabel,
} from '../features/game/constants';
import {
  calculateAvailableQuestionPoints,
  calculateHintPenalty,
} from '../features/game/scoring';
import type {UnifiedSessionSummary} from '../features/game/sessionSummary';
import type {ConceptOptionLabel} from '../features/questions/types';
import {useIntervalTick} from '../hooks/useIntervalTick';
import type {GameConfig} from '../types/game';

interface ConceptBlitzScreenProps {
  studentId: string;
  config: GameConfig;
  sessionInstanceKey: number;
  onExitToSetup: () => void;
  onSessionComplete: (summary: UnifiedSessionSummary) => void;
}

function formatBlitzClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ConceptBlitzScreen({
  studentId,
  config,
  sessionInstanceKey,
  onExitToSetup,
  onSessionComplete,
}: ConceptBlitzScreenProps) {
  const [session, setSession] = useState(() =>
    createConceptBlitzSession({studentId, config}),
  );
  const [confirmExit, setConfirmExit] = useState(false);

  // Re-initialize fresh session when Game Setup starts a new session
  useEffect(() => {
    setSession(createConceptBlitzSession({studentId, config}));
    setConfirmExit(false);
  }, [sessionInstanceKey, studentId, config]);

  const handleTimerTick = useCallback(() => {
    setSession((prev) => tickConceptTimer(prev));
  }, []);

  useIntervalTick(session.questionState === 'in_progress', handleTimerTick);

  const currentQuestion = session.questions[session.currentIndex] ?? null;

  if (session.generationError || !currentQuestion) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/60 dark:bg-slate-900 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
              aria-hidden="true"
            />
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                ไม่สามารถเริ่มเซสชัน Concept &amp; Intuition Blitz ได้
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {session.generationError ??
                  'ไม่พบโจทย์คำถามสำหรับเซสชันนี้ ตัวจับเวลายังไม่เริ่มทำงาน'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSession(createConceptBlitzSession({studentId, config}))
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>ลองสร้างชุดคำถามใหม่</span>
                </button>
                <button
                  type="button"
                  onClick={onExitToSetup}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>กลับไปตั้งค่าเกม</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isInProgress = session.questionState === 'in_progress';
  const isResolved =
    session.questionState === 'answered' ||
    session.questionState === 'timed_out';
  const isFinalQuestion = session.currentIndex === session.questions.length - 1;
  const availablePoints = calculateAvailableQuestionPoints(session.hintUsed);
  const hintPenalty = calculateHintPenalty();
  const timePercent = Math.round(
    (session.timeRemainingSeconds / session.timeLimitSeconds) * 100,
  );
  const isLowTime = isInProgress && session.timeRemainingSeconds <= 10;

  const handleSelectOption = (label: ConceptOptionLabel) => {
    setSession((prev) => selectConceptOption(prev, label));
  };

  const handleUseHint = () => {
    setSession((prev) => applyConceptHint(prev));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSession((prev) => submitConceptAnswer(prev));
  };

  const handleNext = () => {
    const nextState = advanceConceptQuestion(session);
    if (nextState.questionState === 'session_completed') {
      onSessionComplete(buildConceptSessionSummary(nextState));
      return;
    }
    setSession(nextState);
  };

  const hintText =
    currentQuestion.hint && currentQuestion.hint.trim().length > 0
      ? currentQuestion.hint
      : 'ไม่มีคำใบ้เพิ่มเติมสำหรับคำถามข้อนี้';

  return (
    <section
      aria-labelledby="blitz-heading"
      className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      {/* Distinct Focused Header with Score & Streak */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Student ID:{' '}
                <strong className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                  {studentId}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>{getTopicLabel(config.topic)}</span>
              <span aria-hidden="true">·</span>
              <span>{getDifficultyLabel(config.difficulty)}</span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <h1
                id="blitz-heading"
                className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl"
              >
                Concept &amp; Intuition Blitz
              </h1>
              <span className="font-mono-tabular text-sm font-semibold text-sky-700 dark:text-sky-400">
                ข้อที่ {session.currentIndex + 1} / {session.questions.length}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
              <span>
                คะแนน:{' '}
                <strong className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                  {session.score}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                |
              </span>
              <span>
                ต่อเนื่อง:{' '}
                <strong className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                  {session.currentStreak}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            {/* 40-second Countdown Timer */}
            <div
              className={`flex items-center gap-2.5 rounded-lg border px-4 py-2 ${
                session.questionState === 'timed_out'
                  ? 'border-red-300 bg-red-50 dark:border-red-800/70 dark:bg-red-950/30'
                  : isLowTime
                    ? 'border-amber-300 bg-amber-50 dark:border-amber-800/70 dark:bg-amber-950/30'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
              }`}
            >
              <Clock
                className={`h-4 w-4 shrink-0 ${
                  session.questionState === 'timed_out'
                    ? 'text-red-600 dark:text-red-400'
                    : isLowTime
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
                aria-hidden="true"
              />
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-mono-tabular text-lg font-bold ${
                    session.questionState === 'timed_out'
                      ? 'text-red-700 dark:text-red-300'
                      : isLowTime
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {formatBlitzClock(session.timeRemainingSeconds)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {session.questionState === 'timed_out'
                    ? 'หมดเวลา'
                    : isLowTime
                      ? 'ใกล้หมดเวลา'
                      : isInProgress
                        ? '40 วินาที/ข้อ'
                        : 'หยุดเวลา'}
                </span>
              </div>
            </div>

            {!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 whitespace-nowrap transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>ออกจากเกม</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-950">
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  ยืนยันออก?
                </span>
                <button
                  type="button"
                  onClick={onExitToSetup}
                  className="cursor-pointer rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  ออก
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="cursor-pointer rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  ทำต่อ
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Timer & Progress Bar */}
        <div className="mt-4 space-y-2">
          <div
            role="progressbar"
            aria-label="เวลาที่เหลือสำหรับคำถามข้อนี้"
            aria-valuenow={session.timeRemainingSeconds}
            aria-valuemin={0}
            aria-valuemax={session.timeLimitSeconds}
            className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                session.questionState === 'timed_out'
                  ? 'bg-red-600 dark:bg-red-500'
                  : isLowTime
                    ? 'bg-amber-500'
                    : 'bg-sky-600 dark:bg-sky-500'
              }`}
              style={{width: `${timePercent}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              หัวข้อ:{' '}
              {currentQuestion.topic === 'central_tendency'
                ? 'Central Tendency'
                : 'Variability'}
            </span>
            <span className="font-mono-tabular">
              คะแนนเต็มข้อนี้: {availablePoints} คะแนน
            </span>
          </div>
        </div>
      </div>

      {/* Focused Question & Options Card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-8"
      >
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            เลือกคำตอบที่ถูกต้องที่สุดเพียง 1 ข้อ แล้วกดส่งคำตอบ
          </p>
          <h2 className="mt-2.5 text-lg leading-relaxed font-semibold text-slate-900 dark:text-slate-100 sm:text-xl">
            {currentQuestion.prompt}
          </h2>
        </div>

        {/* Hint Display with -10 penalty disclosure */}
        {session.hintUsed && (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <Lightbulb
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold">
                  คำใบ้ (หัก {hintPenalty} คะแนนสำหรับข้อนี้)
                </p>
                <p className="mt-0.5 leading-relaxed">{hintText}</p>
              </div>
            </div>
          </div>
        )}

        {/* Four Multiple-Choice Option Cards */}
        <fieldset className="mt-6">
          <legend className="sr-only">ตัวเลือกคำตอบ A ถึง D</legend>
          <div role="radiogroup" className="grid grid-cols-1 gap-3">
            {currentQuestion.options.map((option) => {
              const isSelected = session.selectedOption === option.label;
              const isCorrectOption =
                isResolved && option.label === currentQuestion.correctOption;
              const isWrongSelected =
                isResolved &&
                isSelected &&
                option.label !== currentQuestion.correctOption;

              let cardClasses =
                'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700 dark:hover:bg-slate-800/60';
              let badgeClasses =
                'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';

              if (isResolved) {
                if (isCorrectOption) {
                  cardClasses =
                    'border-emerald-500 bg-emerald-50/80 dark:border-emerald-600 dark:bg-emerald-950/30';
                  badgeClasses =
                    'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950';
                } else if (isWrongSelected) {
                  cardClasses =
                    'border-red-400 bg-red-50/80 dark:border-red-700 dark:bg-red-950/30';
                  badgeClasses =
                    'border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-500 dark:text-white';
                } else {
                  cardClasses =
                    'border-slate-200 bg-slate-50/50 opacity-75 dark:border-slate-800 dark:bg-slate-950/40';
                }
              } else if (isSelected) {
                cardClasses =
                  'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30';
                badgeClasses =
                  'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950';
              }

              return (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!isInProgress}
                  onClick={() => handleSelectOption(option.label)}
                  className={`flex min-h-[60px] w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    isInProgress ? 'cursor-pointer' : 'cursor-default'
                  } ${cardClasses}`}
                >
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <span
                      className={`font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition-colors ${badgeClasses}`}
                    >
                      {option.label}
                    </span>
                    <span className="text-sm leading-relaxed font-medium text-slate-900 dark:text-slate-100 sm:text-base">
                      {option.text}
                    </span>
                  </div>

                  <span className="shrink-0 text-xs font-semibold">
                    {isResolved && isCorrectOption && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">คำตอบที่ถูก</span>
                      </span>
                    )}
                    {isResolved && isWrongSelected && (
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">ที่เลือก</span>
                      </span>
                    )}
                    {!isResolved && isSelected && (
                      <Check
                        className="h-4 w-4 text-sky-600 dark:text-sky-400"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {session.selectionError && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 text-sm font-medium text-red-600 dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{session.selectionError}</span>
          </p>
        )}

        {isInProgress && (
          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row">
            <button
              type="button"
              disabled={session.hintUsed}
              onClick={handleUseHint}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                session.hintUsed
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500'
                  : 'cursor-pointer border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {session.hintUsed
                  ? `ใช้คำใบ้แล้ว (-${hintPenalty} คะแนน)`
                  : `ขอคำใบ้ (Hint · -${hintPenalty} คะแนน)`}
              </span>
            </button>

            <button
              type="submit"
              className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 active:bg-sky-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>ส่งคำตอบ (Submit Answer)</span>
            </button>
          </div>
        )}

        {/* Scored Feedback & Detailed Concept Solution Panel */}
        {isResolved && session.lastResult && (
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border p-4 ${
                session.lastResult.outcome === 'correct'
                  ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-red-300 bg-red-50/80 text-red-900 dark:border-red-800/70 dark:bg-red-950/30 dark:text-red-200'
              }`}
            >
              {session.lastResult.outcome === 'correct' ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="text-sm font-semibold">
                  {session.lastResult.outcome === 'correct'
                    ? `ตอบถูกต้อง (+${session.lastResult.earnedPoints} คะแนน)`
                    : session.lastResult.outcome === 'timed_out'
                      ? 'หมดเวลาสำหรับข้อนี้ (0 คะแนน)'
                      : 'คำตอบยังไม่ถูกต้อง (0 คะแนน)'}
                </p>
                <p className="mt-1 text-xs opacity-90">
                  ใช้เวลา {session.lastResult.timeTakenSeconds} วินาที
                  {session.lastResult.hintUsed ? ' · ใช้คำใบ้' : ''}
                </p>
              </div>
            </div>

            <ConceptSolutionPanel question={currentQuestion} />

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white sm:w-auto"
              >
                <span>
                  {isFinalQuestion
                    ? 'ดูสรุปผลการฝึกฝน (View Summary)'
                    : 'ข้อถัดไป (Next Question)'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
