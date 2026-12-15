import {AlertCircle, ArrowLeft, ArrowRight, Check} from 'lucide-react';
import {useState} from 'react';
import {
  DIFFICULTY_OPTIONS,
  GAME_MODE_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  TOPIC_OPTIONS,
  validateGameConfig,
} from '../features/game/constants';
import type {
  Difficulty,
  GameConfig,
  GameMode,
  QuestionCount,
  TopicSelection,
} from '../types/game';

interface GameSetupScreenProps {
  studentId: string;
  config: GameConfig;
  onUpdateConfig: (nextConfig: GameConfig) => void;
  onStartGame: () => void;
  onBackToWelcome: () => void;
}

export function GameSetupScreen({
  studentId,
  config,
  onUpdateConfig,
  onStartGame,
  onBackToWelcome,
}: GameSetupScreenProps) {
  const [setupError, setSetupError] = useState<string | null>(null);

  const handleSelectMode = (mode: GameMode) => {
    setSetupError(null);
    onUpdateConfig({...config, mode});
  };

  const handleSelectTopic = (topic: TopicSelection) => {
    setSetupError(null);
    onUpdateConfig({...config, topic});
  };

  const handleSelectDifficulty = (difficulty: Difficulty) => {
    setSetupError(null);
    onUpdateConfig({...config, difficulty});
  };

  const handleSelectQuestionCount = (questionCount: QuestionCount) => {
    setSetupError(null);
    onUpdateConfig({...config, questionCount});
  };

  const handleStart = () => {
    const validation = validateGameConfig(config);
    if (!validation.isValid) {
      setSetupError(validation.errorMessage);
      return;
    }
    setSetupError(null);
    onStartGame();
  };

  return (
    <section
      aria-labelledby="setup-heading"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      {/* Header & Session Student ID */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>ขั้นตอนที่ 2 จาก 2</span>
            <span aria-hidden="true">·</span>
            <span>
              Student ID:{' '}
              <strong className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                {studentId}
              </strong>
            </span>
          </div>
          <h1
            id="setup-heading"
            className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl"
          >
            ตั้งค่าการฝึกฝน (Game Setup)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            เลือกรูปแบบเกม หัวข้อสถิติ ระดับความยาก และจำนวนข้อที่ต้องการฝึก
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToWelcome}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>เปลี่ยนรหัสนักศึกษา</span>
        </button>
      </div>

      {setupError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{setupError}</span>
        </div>
      )}

      <div className="mt-8 space-y-8">
        {/* 1. Game Mode */}
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            1. รูปแบบเกม (Game Mode)
          </legend>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {GAME_MODE_OPTIONS.map((option) => {
              const selected = config.mode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectMode(option.value)}
                  className={`group flex min-h-[112px] cursor-pointer flex-col justify-between rounded-xl border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    selected
                      ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div>
                      <span className="font-display block text-base font-semibold text-slate-900 dark:text-slate-100">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-xs font-medium text-sky-700 dark:text-sky-400">
                        {option.englishLabel}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        selected
                          ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                          : 'border-slate-300 bg-transparent dark:border-slate-700'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {option.description}
                    </p>
                    {option.detail && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {option.detail}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 2. Topic Selection */}
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            2. หัวข้อสถิติ (Topic Selection)
          </legend>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {TOPIC_OPTIONS.map((option) => {
              const selected = config.topic === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectTopic(option.value)}
                  className={`flex min-h-[96px] cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    selected
                      ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div>
                      <span className="font-display block text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                        {option.englishLabel}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 3. Difficulty & 4. Question Count */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <fieldset className="lg:col-span-7">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3. ระดับความยาก (Difficulty)
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {DIFFICULTY_OPTIONS.map((option) => {
                const selected = config.difficulty === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectDifficulty(option.value)}
                    className={`flex min-h-[88px] cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      selected
                        ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {option.title}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {option.englishLabel}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                        {option.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="lg:col-span-5">
            <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              4. จำนวนคำถาม (Number of Questions)
            </legend>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {QUESTION_COUNT_OPTIONS.map((option) => {
                const selected = config.questionCount === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectQuestionCount(option.value)}
                    className={`flex min-h-[88px] cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      selected
                        ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-display font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-100">
                        {option.englishLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                        {option.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Summary bar & Start Game CTA */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 dark:border-slate-800 sm:flex-row sm:items-center">
          <div className="text-sm text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-200">
              ค่าที่เลือก:
            </span>{' '}
            <span>
              {GAME_MODE_OPTIONS.find((m) => m.value === config.mode)?.title}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {TOPIC_OPTIONS.find((t) => t.value === config.topic)?.title}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {DIFFICULTY_OPTIONS.find((d) => d.value === config.difficulty)?.title}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{config.questionCount} ข้อ</span>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 active:bg-sky-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto"
          >
            <span>Start Game · เริ่มเกม</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
