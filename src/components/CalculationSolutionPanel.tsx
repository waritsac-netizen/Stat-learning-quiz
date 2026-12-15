import {
  formatStatisticForDisplay,
  type IqrResult,
  type MeanResult,
  type MedianResult,
  type ModeResult,
  type QuartilesResult,
  type RangeResult,
  type SiqrResult,
  type StandardDeviationResult,
  type VarianceResult,
} from '../lib/statistics/index';
import type {CalculationQuestion} from '../features/questions/types';

interface CalculationSolutionPanelProps {
  question: CalculationQuestion;
  expectedDisplay: string;
}

export function CalculationSolutionPanel({
  question,
  expectedDisplay,
}: CalculationSolutionPanelProps) {
  const {solutionMetadata} = question;
  const {measure, formulaName, formulaExpression, conventionNote, engineResult} =
    solutionMetadata;

  const renderSteps = () => {
    switch (measure) {
      case 'mean': {
        const res = engineResult as MeanResult;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. หาผลรวมของข้อมูล (Σx):
              </span>{' '}
              <span className="font-mono-tabular">
                {question.dataset.join(' + ')} = {formatStatisticForDisplay(res.sum)}
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. หารด้วยจำนวนข้อมูล (n = {res.count}):
              </span>{' '}
              <span className="font-mono-tabular">
                {formatStatisticForDisplay(res.sum)} / {res.count} ={' '}
                {formatStatisticForDisplay(res.mean)}
              </span>
            </li>
          </ol>
        );
      }

      case 'median': {
        const res = engineResult as MedianResult;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. เรียงข้อมูลจากน้อยไปมาก (n = {res.count}):
              </span>{' '}
              <span className="font-mono-tabular">
                [{res.sortedValues.join(', ')}]
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. หาค่าตำแหน่งกึ่งกลาง:
              </span>{' '}
              {res.isEven ? (
                <span className="font-mono-tabular">
                  จำนวนคู่ → เฉลี่ยตำแหน่งที่ {res.middleIndices[0] + 1} และ{' '}
                  {res.middleIndices[1] + 1} = ({res.middleValues[0]} +{' '}
                  {res.middleValues[1]}) / 2 ={' '}
                  {formatStatisticForDisplay(res.median)}
                </span>
              ) : (
                <span className="font-mono-tabular">
                  จำนวนคี่ → ค่าตำแหน่งที่ {res.middleIndices[0] + 1} ={' '}
                  {formatStatisticForDisplay(res.median)}
                </span>
              )}
            </li>
          </ol>
        );
      }

      case 'mode': {
        const res = engineResult as ModeResult;
        return (
          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. เรียงข้อมูลและนับความถี่:
              </span>{' '}
              <span className="font-mono-tabular">
                [{res.sortedValues.join(', ')}]
              </span>
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
              {res.frequencies.map((entry) => (
                <span key={entry.value}>
                  {entry.value}: {entry.frequency} ครั้ง
                </span>
              ))}
            </div>
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. สรุปฐานนิยม:
              </span>{' '}
              {res.status === 'no_mode'
                ? 'ทุกค่ามีความถี่เท่ากับ 1 ครั้ง จึงไม่มีฐานนิยม (No mode)'
                : `ค่าที่มีความถี่สูงสุด (${res.maxFrequency} ครั้ง) คือ ${res.modes.join(', ')}`}
            </p>
          </div>
        );
      }

      case 'range': {
        const res = engineResult as RangeResult;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. ระบุค่าต่ำสุด (Min) และค่าสูงสุด (Max):
              </span>{' '}
              <span className="font-mono-tabular">
                Min = {res.min}, Max = {res.max}
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. คำนวณพิสัย:
              </span>{' '}
              <span className="font-mono-tabular">
                {res.max} − {res.min} = {formatStatisticForDisplay(res.range)}
              </span>
            </li>
          </ol>
        );
      }

      case 'population_variance':
      case 'sample_variance': {
        const res = engineResult as VarianceResult;
        const meanSymbol = res.scope === 'population' ? 'μ' : 'x̄';
        const denomLabel = res.scope === 'population' ? 'N' : 'n − 1';
        return (
          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. หาค่าเฉลี่ย ({meanSymbol}):
              </span>{' '}
              <span className="font-mono-tabular">
                {meanSymbol} = {formatStatisticForDisplay(res.mean, 4)}
              </span>
            </p>
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                2. หาผลรวมกำลังสองของส่วนเบี่ยงเบน Σ(xᵢ − {meanSymbol})²:
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-slate-600 dark:text-slate-400">
                {res.deviations
                  .map(
                    (d) =>
                      `(${d.value} − ${formatStatisticForDisplay(res.mean, 4)})² = ${formatStatisticForDisplay(d.squaredDeviation, 2)}`,
                  )
                  .join(' , ')}
              </p>
              <p className="font-mono-tabular mt-1">
                Σ(xᵢ − {meanSymbol})² ={' '}
                {formatStatisticForDisplay(res.sumOfSquaredDeviations, 4)}
              </p>
            </div>
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                3. หารด้วย {denomLabel} (= {res.denominator}):
              </span>{' '}
              <span className="font-mono-tabular">
                {formatStatisticForDisplay(res.sumOfSquaredDeviations, 4)} /{' '}
                {res.denominator} = {formatStatisticForDisplay(res.variance)}
              </span>
            </p>
          </div>
        );
      }

      case 'population_sd':
      case 'sample_sd': {
        const res = engineResult as StandardDeviationResult;
        const meanSymbol = res.scope === 'population' ? 'μ' : 'x̄';
        const varSymbol = res.scope === 'population' ? 'σ²' : 's²';
        const sdSymbol = res.scope === 'population' ? 'σ' : 's';
        const denomLabel = res.scope === 'population' ? 'N' : 'n − 1';
        return (
          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. หาค่าเฉลี่ย ({meanSymbol}):
              </span>{' '}
              <span className="font-mono-tabular">
                {meanSymbol} = {formatStatisticForDisplay(res.mean, 4)}
              </span>
            </p>
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. หาค่าความแปรปรวน ({varSymbol}) โดยหารด้วย {denomLabel} ={' '}
                {res.denominator}:
              </span>{' '}
              <span className="font-mono-tabular">
                {varSymbol} ={' '}
                {formatStatisticForDisplay(res.sumOfSquaredDeviations, 4)} /{' '}
                {res.denominator} = {formatStatisticForDisplay(res.variance, 4)}
              </span>
            </p>
            <p>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                3. ถอดรากที่สอง:
              </span>{' '}
              <span className="font-mono-tabular">
                {sdSymbol} = √{formatStatisticForDisplay(res.variance, 4)} ={' '}
                {formatStatisticForDisplay(res.standardDeviation)}
              </span>
            </p>
          </div>
        );
      }

      case 'q1':
      case 'q3': {
        const res = engineResult as QuartilesResult;
        const targetLabel = measure === 'q1' ? 'Q1 (ครึ่งล่าง)' : 'Q3 (ครึ่งบน)';
        const targetVal = measure === 'q1' ? res.q1 : res.q3;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. เรียงข้อมูล (n = {res.count}):
              </span>{' '}
              <span className="font-mono-tabular">
                [{res.sortedValues.join(', ')}]
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. แบ่งครึ่งตามหลัก Median of Halves:
              </span>{' '}
              <span className="font-mono-tabular">
                ครึ่งล่าง = [{res.lowerHalf.join(', ')}] · ครึ่งบน = [
                {res.upperHalf.join(', ')}]
              </span>
              {!res.isEven && (
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  (ตัดมัธยฐานตัวกลาง {formatStatisticForDisplay(res.q2)} ออกก่อนแบ่งครึ่ง)
                </span>
              )}
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                3. หามัธยฐานของ{targetLabel}:
              </span>{' '}
              <span className="font-mono-tabular">
                {measure.toUpperCase()} = {formatStatisticForDisplay(targetVal)}
              </span>
            </li>
          </ol>
        );
      }

      case 'iqr': {
        const res = engineResult as IqrResult;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. เรียงข้อมูล (n = {res.quartiles.count}):
              </span>{' '}
              <span className="font-mono-tabular">
                [{res.quartiles.sortedValues.join(', ')}]
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. หา Q1 และ Q3 ด้วย Median of Halves:
              </span>{' '}
              <span className="font-mono-tabular">
                ครึ่งล่าง [{res.quartiles.lowerHalf.join(', ')}] → Q1 ={' '}
                {formatStatisticForDisplay(res.q1)} · ครึ่งบน [
                {res.quartiles.upperHalf.join(', ')}] → Q3 ={' '}
                {formatStatisticForDisplay(res.q3)}
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                3. คำนวณ IQR = Q3 − Q1:
              </span>{' '}
              <span className="font-mono-tabular">
                {formatStatisticForDisplay(res.q3)} −{' '}
                {formatStatisticForDisplay(res.q1)} ={' '}
                {formatStatisticForDisplay(res.iqr)}
              </span>
            </li>
          </ol>
        );
      }

      case 'siqr': {
        const res = engineResult as SiqrResult;
        return (
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                1. หา Q1 และ Q3 ด้วย Median of Halves:
              </span>{' '}
              <span className="font-mono-tabular">
                Q1 = {formatStatisticForDisplay(res.q1)}, Q3 ={' '}
                {formatStatisticForDisplay(res.q3)}
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                2. หา IQR = Q3 − Q1:
              </span>{' '}
              <span className="font-mono-tabular">
                {formatStatisticForDisplay(res.q3)} −{' '}
                {formatStatisticForDisplay(res.q1)} ={' '}
                {formatStatisticForDisplay(res.iqr)}
              </span>
            </li>
            <li>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                3. หารด้วย 2 เพื่อหา SIQR:
              </span>{' '}
              <span className="font-mono-tabular">
                {formatStatisticForDisplay(res.iqr)} / 2 ={' '}
                {formatStatisticForDisplay(res.siqr)}
              </span>
            </li>
          </ol>
        );
      }
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            เฉลยและขั้นตอนการคำนวณ ({formulaName})
          </h3>
          <p className="font-mono-tabular mt-0.5 text-xs text-sky-700 dark:text-sky-400">
            {formulaExpression}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
            คำตอบที่ถูกต้อง
          </span>
          <span className="font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-100">
            {expectedDisplay}
          </span>
        </div>
      </div>

      {conventionNote && (
        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {conventionNote}
        </p>
      )}

      <div className="mt-3">{renderSteps()}</div>
    </div>
  );
}
