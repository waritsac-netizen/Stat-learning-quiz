import type {ConceptCategory, ConceptQuestion} from '../features/questions/types';

interface ConceptSolutionPanelProps {
  question: ConceptQuestion;
}

const CATEGORY_LABELS: Record<ConceptCategory, string> = {
  definition: 'นิยามและความหมายทางสถิติ (Definition)',
  interpretation: 'การตีความค่าทางสถิติ (Interpretation)',
  outlier_sensitivity: 'ผลกระทบของค่าผิดปกติ (Outlier Sensitivity)',
  spread: 'การวัดการกระจายของข้อมูล (Measures of Spread)',
  measure_relationship: 'ความสัมพันธ์ระหว่างค่าทางสถิติ (Relationships)',
  sample_vs_population: 'Sample กับ Population',
  dataset_interpretation: 'การวิเคราะห์จากชุดข้อมูล (Dataset Analysis)',
};

export function ConceptSolutionPanel({question}: ConceptSolutionPanelProps) {
  const correctOptionObj = question.options.find(
    (opt) => opt.label === question.correctOption,
  );

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            คำอธิบายและเหตุผลทางสถิติ (Concept Explanation)
          </h3>
          <p className="mt-0.5 text-xs text-sky-700 dark:text-sky-400">
            {CATEGORY_LABELS[question.conceptCategory]}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
            คำตอบที่ถูกต้อง
          </span>
          <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-100">
            ตัวเลือก {question.correctOption}
          </span>
        </div>
      </div>

      {correctOptionObj && (
        <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
          {correctOptionObj.label}. {correctOptionObj.text}
        </p>
      )}

      {question.dataset && question.dataset.length > 0 && (
        <p className="font-mono-tabular mt-2 text-xs text-slate-500 dark:text-slate-400">
          ชุดข้อมูลอ้างอิง: [{question.dataset.join(', ')}]
        </p>
      )}

      <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {question.explanation}
      </p>
    </div>
  );
}
