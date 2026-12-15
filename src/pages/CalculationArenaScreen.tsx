import {
  AlertCircle,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eraser,
  Lightbulb,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {type FormEvent, useEffect, useMemo, useState} from 'react';
import {CalculationSolutionPanel} from '../components/CalculationSolutionPanel';
import {
  advanceCalculationQuestion,
  applyHintToSession,
  createCalculationArenaSession,
  submitCalculationAnswer,
  tickCalculationTimer,
  toUnifiedCalculationSummary,
} from '../features/game/calculationSession';
import {
  getDifficultyLabel,
  getTopicLabel,
} from '../features/game/constants';
import {
  calculateAvailableQuestionPoints,
  calculateHintPenalty,
} from '../features/game/scoring';
import type {UnifiedSessionSummary} from '../features/game/sessionSummary';
import {sortAscending} from '../lib/statistics/index';
import type {GameConfig} from '../types/game';

interface CalculationArenaScreenProps {
  studentId: string;
  config: GameConfig;
  sessionInstanceKey: number;
  onExitToSetup: () => void;
  onSessionComplete: (summary: UnifiedSessionSummary) => void;
}

function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CalculationArenaScreen({
  studentId,
  config,
  sessionInstanceKey,
  onExitToSetup,
  onSessionComplete,
}: CalculationArenaScreenProps) {
  const [session, setSession] = useState(() =>
    createCalculationArenaSession({studentId, config}),
  );
  const [rawInput, setRawInput] = useState('');
  const [noModeSelected, setNoModeSelected] = useState(false);
  const [showSortedData, setShowSortedData] = useState(false);
  const [scratchpadText, setScratchpadText] = useState('');
  const [confirmExit, setConfirmExit] = useState(false);

  // Re-initialize session if user explicitly starts a fresh game instance
  useEffect(() => {
    setSession(createCalculationArenaSession({studentId, config}));
    setRawInput('');
    setNoModeSelected(false);
    setShowSortedData(false);
    setScratchpadText('');
    setConfirmExit(false);
  }, [sessionInstanceKey, studentId, config]);

  // Live 1-second countdown timer while current question is in_progress
  useEffect(() => {
    if (session.questionState !== 'in_progress') {
      return;
    }

    const intervalId = window.setInterval(() => {
      setSession((prev) => tickCalculationTimer(prev));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [session.questionState, session.currentIndex]);

  const currentQuestion = session.questions[session.currentIndex] ?? null;

  const displayedDataset = useMemo(() => {
    if (!currentQuestion) {
      return [];
    }
    return showSortedData
      ? sortAscending(currentQuestion.dataset)
      : currentQuestion.dataset;
  }, [currentQuestion, showSortedData]);

  // Recoverable error / empty state if question generation failed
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
                ไม่สามารถเริ่มเซสชัน Calculation Arena ได้
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {session.generationError ??
                  'ไม่พบโจทย์คำถามสำหรับเซสชันนี้ ตัวจับเวลายังไม่เริ่มทำงาน'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSession(createCalculationArenaSession({studentId, config}))
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>ลองสร้างโจทย์ใหม่</span>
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
  const isLowTime = isInProgress && session.timeRemainingSeconds <= 20;

  const handleUseHint = () => {
    setSession((prev) => applyHintToSession(prev));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isInProgress) {
      return;
    }
    setSession((prev) =>
      submitCalculationAnswer(prev, {
        rawInput,
        noModeSelected,
      }),
    );
  };

  const handleNext = () => {
    const nextState = advanceCalculationQuestion(session);
    if (nextState.questionState === 'session_completed') {
      onSessionComplete(toUnifiedCalculationSummary(nextState));
      return;
    }
    setSession(nextState);
    setRawInput('');
    setNoModeSelected(false);
    setShowSortedData(false);
    setScratchpadText('');
  };

  const isModeQuestion = currentQuestion.expectedAnswer.kind === 'mode';

  return (
    <section
      aria-labelledby="arena-question-heading"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      {/* Game Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Student ID:{' '}
                <strong className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                  {studentId}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Calculation Arena</span>
              <span aria-hidden="true">·</span>
              <span>{getTopicLabel(config.topic)}</span>
              <span aria-hidden="true">·</span>
              <span>{getDifficultyLabel(config.difficulty)}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <h1
                id="arena-question-heading"
                className="font-display text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100 sm:text-2xl"
              >
                ข้อที่ {session.currentIndex + 1} / {session.questions.length}
              </h1>
              <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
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
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            {/* Countdown Timer */}
            <div
              className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 ${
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
              <div>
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
                    {formatTimerClock(session.timeRemainingSeconds)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {session.questionState === 'timed_out'
                      ? 'หมดเวลา'
                      : isLowTime
                        ? 'ใกล้หมดเวลา'
                        : isInProgress
                          ? 'กำลังนับถอยหลัง'
                          : 'หยุดเวลา'}
                  </span>
                </div>
              </div>
            </div>

            {!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 whitespace-nowrap transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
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

        {/* Timer Progress Bar */}
        <div className="mt-4">
          <div
            role="progressbar"
            aria-label="เวลาที่เหลือสำหรับข้อปัจจุบัน"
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
        </div>
      </div>

      {/* Main Two-Column Problem Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Question, Dataset, Input, Feedback & Solution */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            {/* Question Prompt */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {currentQuestion.topic === 'central_tendency'
                    ? 'Central Tendency'
                    : 'Variability'}
                  {' · '}
                  {currentQuestion.solutionMetadata.formulaName}
                </span>
                <span className="font-mono-tabular">
                  คะแนนเต็มข้อนี้: {availablePoints} คะแนน
                </span>
              </div>

              <h2 className="mt-2.5 text-base leading-relaxed font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">
                {currentQuestion.prompt}
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {currentQuestion.instructions}
              </p>
            </div>

            {/* Dataset Display Area + Sort Helper */}
            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ชุดข้อมูล (n = {currentQuestion.dataset.length})
                  {showSortedData ? ' · เรียงจากน้อยไปมากแล้ว' : ' · ลำดับเดิม'}
                </span>

                <button
                  type="button"
                  onClick={() => setShowSortedData((prev) => !prev)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowDownUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {showSortedData
                      ? 'แสดงลำดับเดิม'
                      : 'เรียงข้อมูลน้อย → มาก'}
                  </span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                {displayedDataset.map((value, idx) => (
                  <span
                    key={`${idx}-${value}`}
                    className="font-mono-tabular inline-flex min-w-[44px] items-center justify-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-base font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {value}
                  </span>
                ))}
              </div>
            </div>

            {/* Revealed Hint */}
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
                    <p className="mt-1 text-sm leading-relaxed">
                      {currentQuestion.hint}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Answer Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <label
                htmlFor="calculation-answer-input"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                คำตอบของคุณ
              </label>

              {isModeQuestion && (
                <div className="mt-3">
                  <button
                    type="button"
                    disabled={!isInProgress}
                    aria-pressed={noModeSelected}
                    onClick={() => {
                      setNoModeSelected((prev) => !prev);
                      if (session.inputError) {
                        setSession((prev) => ({...prev, inputError: null}));
                      }
                    }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      !isInProgress
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer'
                    } ${
                      noModeSelected
                        ? 'border-sky-600 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-950/40 dark:text-sky-200'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>
                      {noModeSelected
                        ? '✓ เลือกแล้ว: ไม่มีฐานนิยม (No mode)'
                        : 'ไม่มีฐานนิยม (No mode)'}
                    </span>
                  </button>
                </div>
              )}

              <div className="mt-3">
                <input
                  id="calculation-answer-input"
                  type="text"
                  inputMode={isModeQuestion ? 'text' : 'decimal'}
                  autoComplete="off"
                  disabled={!isInProgress || (isModeQuestion && noModeSelected)}
                  value={isModeQuestion && noModeSelected ? 'No mode' : rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    if (session.inputError) {
                      setSession((prev) => ({...prev, inputError: null}));
                    }
                  }}
                  placeholder={
                    isModeQuestion
                      ? 'กรอกค่าฐานนิยม เช่น 7 หรือ 4, 9 (คั่นด้วยจุลภาค)'
                      : 'กรอกตัวเลข เช่น 12 หรือ 4.25 (ทศนิยมไม่เกิน 2 ตำแหน่ง)'
                  }
                  aria-invalid={session.inputError ? 'true' : 'false'}
                  className={`font-mono-tabular min-h-[48px] w-full rounded-lg border px-4 py-3 text-base placeholder:font-sans focus:outline-none focus:ring-2 ${
                    !isInProgress || (isModeQuestion && noModeSelected)
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500'
                      : session.inputError
                        ? 'border-red-500 bg-white text-slate-900 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500 dark:bg-slate-950 dark:text-slate-100'
                        : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-sky-600 focus:bg-white focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:ring-sky-400/20'
                  }`}
                />

                {session.inputError && (
                  <p
                    role="alert"
                    className="mt-2 flex items-start gap-2 text-sm font-medium text-red-600 dark:text-red-400"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{session.inputError}</span>
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              {isInProgress && (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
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
                    <span>ส่งคำตอบ (Submit)</span>
                  </button>
                </div>
              )}
            </form>

            {/* Feedback & Step-by-Step Solution after submit or timeout */}
            {isResolved && session.lastRecord && (
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <div
                  role="status"
                  className={`flex items-start justify-between gap-3 rounded-xl border p-4 ${
                    session.lastRecord.outcome === 'correct'
                      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-red-300 bg-red-50/80 text-red-900 dark:border-red-800/70 dark:bg-red-950/30 dark:text-red-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {session.lastRecord.outcome === 'correct' ? (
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
                        {session.lastRecord.outcome === 'correct'
                          ? `ตอบถูกต้อง (+${session.lastRecord.earnedPoints} คะแนน)`
                          : session.lastRecord.outcome === 'timed_out'
                            ? 'หมดเวลาสำหรับข้อนี้ (0 คะแนน)'
                            : 'คำตอบยังไม่ถูกต้อง (0 คะแนน)'}
                      </p>
                      <p className="mt-1 text-xs opacity-90">
                        คำตอบที่ส่ง:{' '}
                        <span className="font-mono-tabular font-semibold">
                          {session.lastRecord.submittedDisplay}
                        </span>{' '}
                        · คำตอบที่ถูกต้อง:{' '}
                        <span className="font-mono-tabular font-semibold">
                          {session.lastRecord.expectedDisplay}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <CalculationSolutionPanel
                  question={currentQuestion}
                  expectedDisplay={session.lastRecord.expectedDisplay}
                />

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
          </div>
        </div>

        {/* Right Column: Ephemeral Digital Scratchpad */}
        <div className="lg:col-span-5">
          <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="arena-scratchpad"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                กระดาษทด (Scratchpad)
              </label>
              <button
                type="button"
                onClick={() => setScratchpadText('')}
                disabled={scratchpadText.length === 0}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>ล้างกระดาษทด</span>
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              ใช้สำหรับทดเลขและจดขั้นตอนคำนวณชั่วคราว (ไม่บันทึกข้อมูล)
            </p>

            <textarea
              id="arena-scratchpad"
              value={scratchpadText}
              onChange={(e) => setScratchpadText(e.target.value)}
              rows={12}
              placeholder="จดลำดับข้อมูล ผลรวม หรือค่าเบี่ยงเบนที่ทดระหว่างคำนวณที่นี่..."
              className="font-mono-tabular mt-3 min-h-[240px] w-full flex-1 resize-y rounded-lg border border-slate-300 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-950 dark:focus:ring-sky-400/20"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
