import {History, Info, Trash2} from 'lucide-react';
import {useState} from 'react';
import {
  getDifficultyLabel,
  getModeLabel,
  getTopicLabel,
} from '../features/game/constants';
import {
  computeLocalLearningInsights,
  type LocalCloudSaveStatus,
  type LocalSessionHistoryEntry,
} from '../features/game/localHistory';

interface LocalLearningDashboardPanelProps {
  entries: readonly LocalSessionHistoryEntry[];
  onClearHistory: () => void;
}

function formatCloudStatusLabel(status: LocalCloudSaveStatus): string {
  switch (status) {
    case 'saved':
      return 'บันทึกคลาวด์แล้ว';
    case 'not_configured':
      return 'เฉพาะในเครื่อง (ไม่ได้ตั้งค่าคลาวด์)';
    case 'error':
      return 'ยังไม่บันทึกลงคลาวด์';
    case 'skipped':
      return 'ข้ามการบันทึกคลาวด์';
    default:
      return 'กำลังบันทึก...';
  }
}

function formatCompletedTime(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return iso;
    }
    return date.toLocaleString('th-TH', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function LocalLearningDashboardPanel({
  entries,
  onClearHistory,
}: LocalLearningDashboardPanelProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const insights = computeLocalLearningInsights(entries);

  return (
    <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <History
            className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              แดชบอร์ดการฝึกฝนบนอุปกรณ์นี้ (Local Learning Summary)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              สรุปสถิติจากเซสชันล่าสุดที่เก็บในเบราว์เซอร์เครื่องนี้เท่านั้น (ไม่มีการดึงประวัติจากฐานข้อมูลกลางใน V1)
            </p>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmingClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmingClear(false);
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  ยืนยันล้างประวัติ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  ยกเลิก
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ล้างประวัติในเครื่องนี้</span>
              </button>
            )}
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <p>
            ยังไม่มีประวัติการฝึกฝนที่บันทึกไว้บนอุปกรณ์นี้ เมื่อเล่นจบหนึ่งรอบ ระบบจะแสดงความก้าวหน้าและประวัติล่าสุดที่นี่
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                จำนวนรอบบนเครื่องนี้
              </p>
              <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {insights.sessionCount}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                ความแม่นยำเฉลี่ย (Avg Accuracy)
              </p>
              <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {insights.averageAccuracy}%
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                คะแนนสูงสุด (Best Score)
              </p>
              <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {insights.bestScore}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                ความแม่นยำรายหัวข้อ (Local)
              </p>
              <p className="font-mono-tabular mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                CT:{' '}
                {insights.centralTendencyAccuracy !== null
                  ? `${insights.centralTendencyAccuracy}%`
                  : '--'}
                {' · '}Var:{' '}
                {insights.variabilityAccuracy !== null
                  ? `${insights.variabilityAccuracy}%`
                  : '--'}
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {entries.slice(0, 5).map((entry) => (
              <div
                key={entry.sessionId}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {getModeLabel(entry.mode)} · {getTopicLabel(entry.topicSelection)} ·{' '}
                    {getDifficultyLabel(entry.difficulty)}
                  </p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    Student ID:{' '}
                    <span className="font-mono-tabular font-medium text-slate-700 dark:text-slate-300">
                      {entry.studentId}
                    </span>{' '}
                    · {formatCompletedTime(entry.completedAtIso)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {entry.score}/{entry.maxPossibleScore} คะแนน ({entry.accuracy}%)
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatCloudStatusLabel(entry.cloudSaveStatus)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
