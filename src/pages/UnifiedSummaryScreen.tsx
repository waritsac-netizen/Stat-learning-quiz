import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudOff,
  Home,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {useState} from 'react';
import {CalculationSolutionPanel} from '../components/CalculationSolutionPanel';
import {ConceptSolutionPanel} from '../components/ConceptSolutionPanel';
import {LocalLearningDashboardPanel} from '../components/LocalLearningDashboardPanel';
import {
  getDifficultyLabel,
  getModeLabel,
  getTopicLabel,
} from '../features/game/constants';
import type {LocalSessionHistoryEntry} from '../features/game/localHistory';
import type {UnifiedSessionSummary} from '../features/game/sessionSummary';

export interface CloudSaveUiState {
  status: 'idle' | 'saving' | 'saved' | 'not_configured' | 'error';
  sessionId: string | null;
  message: string | null;
}

interface UnifiedSummaryScreenProps {
  summary: UnifiedSessionSummary | null;
  cloudSaveState: CloudSaveUiState;
  localHistory: readonly LocalSessionHistoryEntry[];
  onRetryCloudSave: () => void;
  onClearLocalHistory: () => void;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
  onBackToWelcome: () => void;
}

export function UnifiedSummaryScreen({
  summary,
  cloudSaveState,
  localHistory,
  onRetryCloudSave,
  onClearLocalHistory,
  onPlayAgain,
  onBackToSetup,
  onBackToWelcome,
}: UnifiedSummaryScreenProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (questionId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  if (!summary) {
    return (
      <section
        aria-labelledby="empty-dashboard-heading"
        className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1
            id="empty-dashboard-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl"
          >
            สรุปผลการเรียนรู้ (Learning Summary)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            ยังไม่มีเซสชันที่เพิ่งจบในรอบนี้ เริ่มเล่นเกมเพื่อดูคะแนน เฉลยละเอียด และบันทึกผลสรุป
          </p>
        </div>

        <LocalLearningDashboardPanel
          entries={localHistory}
          onClearHistory={onClearLocalHistory}
        />

        <div className="mt-6 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onBackToWelcome}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>กลับหน้าแรก</span>
          </button>

          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ไปหน้าตั้งค่าเกมเพื่อเริ่มฝึก</span>
          </button>
        </div>
      </section>
    );
  }

  const activeTopics = [
    {
      key: 'central_tendency' as const,
      title: 'Central Tendency',
      subtitle: 'Mean, Median, Mode',
      stat: summary.topicStats.central_tendency,
    },
    {
      key: 'variability' as const,
      title: 'Variability',
      subtitle: 'Range, Variance, SD, Quartiles, IQR, SIQR',
      stat: summary.topicStats.variability,
    },
  ].filter((item) => item.stat.total > 0);

  return (
    <section
      aria-labelledby="unified-summary-heading"
      className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Student ID:{' '}
            <strong className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
              {summary.studentId}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>{getModeLabel(summary.config.mode)}</span>
          <span aria-hidden="true">·</span>
          <span>{getTopicLabel(summary.config.topic)}</span>
          <span aria-hidden="true">·</span>
          <span>{getDifficultyLabel(summary.config.difficulty)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{summary.totalQuestions} ข้อ</span>
        </div>

        <h1
          id="unified-summary-heading"
          className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl"
        >
          สรุปผลการฝึกฝน (Session Summary)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          สรุปคะแนน ความแม่นยำ สถิติต่อเนื่อง เฉลยละเอียด และสถานะการบันทึกผลเซสชัน
        </p>
      </div>

      {/* Firestore Submission Status Banner */}
      {cloudSaveState.status !== 'idle' && (
        <div className="mt-6" role="status" aria-live="polite">
          {cloudSaveState.status === 'saving' && (
            <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/30 dark:text-sky-200">
              <Loader2
                className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-sky-600 dark:text-sky-400"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">
                  {cloudSaveState.message ??
                    'กำลังบันทึกสรุปผลเซสชันไปยังฐานข้อมูลกลาง (Cloud Firestore)...'}
                </p>
              </div>
            </div>
          )}

          {cloudSaveState.status === 'saved' && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {cloudSaveState.message ??
                    'บันทึกสรุปผลเซสชันไปยัง Cloud Firestore เรียบร้อยแล้ว'}
                </p>
                {cloudSaveState.sessionId && (
                  <p className="mt-0.5 text-xs opacity-90">
                    Session Ref:{' '}
                    <span className="font-mono-tabular">{cloudSaveState.sessionId}</span>{' '}
                    (ส่งเฉพาะค่าสรุปผลแบบ Create-only · ไม่บันทึกข้อความกระดาษทดหรือข้อมูลส่วนตัว)
                  </p>
                )}
              </div>
            </div>
          )}

          {cloudSaveState.status === 'not_configured' && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              <CloudOff
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  Result not saved to shared database (โหมดแสดงผลในเครื่อง)
                </p>
                <p className="mt-0.5 text-xs opacity-90">
                  {cloudSaveState.message}
                </p>
              </div>
            </div>
          )}

          {cloudSaveState.status === 'error' && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-900 dark:border-red-800/70 dark:bg-red-950/30 dark:text-red-200 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    Result not saved to shared database
                  </p>
                  <p className="mt-0.5 text-xs opacity-90">
                    {cloudSaveState.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onRetryCloudSave}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-50 dark:border-red-700 dark:bg-slate-900 dark:text-red-200 dark:hover:bg-red-950/50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ลองส่งอีกครั้ง</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Key Metrics */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            คะแนนรวม (Total Score)
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {summary.score}
            </span>
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              / {summary.maxPossibleScore}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            ใช้คำใบ้ {summary.hintCount} ครั้ง
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ความแม่นยำ (Accuracy)
          </p>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {summary.accuracy}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.correctCount} จาก {summary.totalQuestions} ข้อ
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ตอบถูก (Correct)
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {summary.correctCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">ข้อ</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ผิด / หมดเวลา
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-bold text-red-700 dark:text-red-400">
              {summary.incorrectCount + summary.timedOutCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({summary.timedOutCount} หมดเวลา)
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ตอบถูกต่อเนื่องสูงสุด (Best Streak)
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">
              {summary.bestStreak}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ข้อ · {summary.durationSeconds} วินาที
            </span>
          </div>
        </div>
      </div>

      {/* Topic Performance & Strengths / Areas to Review */}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          ผลแยกตามหัวข้อ (Topic Performance)
        </h2>

        <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {activeTopics.map((item) => (
            <div key={item.key} className="py-4">
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.subtitle}
                  </p>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.stat.correct} / {item.stat.total} ข้อ ({item.stat.accuracy}%)
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={`${item.title} ${item.stat.accuracy}%`}
                aria-valuenow={item.stat.accuracy}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-sky-600 dark:bg-sky-500"
                  style={{width: `${item.stat.accuracy}%`}}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              จุดแข็งในเซสชันนี้ (Strengths)
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              {summary.strengths.length > 0
                ? summary.strengths
                    .map((s) =>
                      `${s.topic === 'central_tendency' ? 'Central Tendency' : 'Variability'} (${s.accuracy}%)`,
                    )
                    .join(', ')
                : 'ยังไม่มีหัวข้อที่ได้ความแม่นยำตั้งแต่ 70% ขึ้นไป'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              หัวข้อที่ควรทบทวนเพิ่มเติม (Topics to Review)
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              {summary.areasToReview.length > 0
                ? summary.areasToReview
                    .map((s) =>
                      `${s.topic === 'central_tendency' ? 'Central Tendency' : 'Variability'} (${s.accuracy}%)`,
                    )
                    .join(', ')
                : 'ทำได้ดีในทุกหัวข้อที่ฝึกในรอบนี้'}
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Current Session Question Review with Step-by-Step Solutions */}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          ทบทวนคำตอบและเฉลยรายข้อ (Question Review &amp; Solutions)
        </h2>

        <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {summary.items.map((item, idx) => {
            const isExpanded = Boolean(expandedIds[item.questionId]);
            const title =
              item.kind === 'calculation'
                ? item.question.solutionMetadata.formulaName
                : item.question.prompt;

            return (
              <div key={item.questionId} className="py-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-2.5">
                    {item.outcome === 'correct' ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : item.outcome === 'timed_out' ? (
                      <Clock
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                        aria-hidden="true"
                      />
                    )}

                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        ข้อ {idx + 1}. {title}
                      </p>
                      {item.kind === 'calculation' && (
                        <p className="font-mono-tabular mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          ชุดข้อมูล: [{item.question.dataset.join(', ')}]
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        ส่ง:{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.submittedDisplay}
                        </span>{' '}
                        · เฉลย:{' '}
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {item.expectedDisplay}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="text-left text-xs text-slate-600 dark:text-slate-400 sm:text-right">
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        +{item.earnedPoints} คะแนน
                      </span>
                      <span>
                        {item.hintUsed ? ' (ใช้คำใบ้)' : ''} ·{' '}
                        {item.timeTakenSeconds} วินาที
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(item.questionId)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <span>{isExpanded ? 'ซ่อนเฉลย' : 'ดูเฉลยละเอียด'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3">
                    {item.kind === 'calculation' ? (
                      <CalculationSolutionPanel
                        question={item.question}
                        expectedDisplay={item.expectedDisplay}
                      />
                    ) : (
                      <ConceptSolutionPanel question={item.question} />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* V1 Local-Only Learning Summary Dashboard */}
      <LocalLearningDashboardPanel
        entries={localHistory}
        onClearHistory={onClearLocalHistory}
      />

      {/* V1 Security & Identity Boundary Disclosure */}
      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <p>
          Student ID เป็นรหัสที่กรอกด้วยตนเองและไม่ได้ผ่านการยืนยันตัวตน (No Login in V1) · การเชื่อมต่อ Cloud Firestore ส่งเฉพาะสรุปผลคะแนนและสถิติรายหัวข้อแบบ Create-only โดยไม่อ่านข้อมูลย้อนหลังจากคลาวด์
        </p>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onBackToWelcome}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>กลับหน้าแรก</span>
        </button>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span>เปลี่ยนการตั้งค่า</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>เล่น {getModeLabel(summary.config.mode)} อีกรอบ</span>
          </button>
        </div>
      </div>
    </section>
  );
}
