import {AlertCircle, ArrowRight, Info} from 'lucide-react';
import {type FormEvent, type RefObject} from 'react';

interface WelcomeScreenProps {
  studentIdInput: string;
  validationError: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onStudentIdChange: (value: string) => void;
  onStartLearning: () => void;
}

export function WelcomeScreen({
  studentIdInput,
  validationError,
  inputRef,
  onStudentIdChange,
  onStartLearning,
}: WelcomeScreenProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onStartLearning();
  };

  return (
    <section
      aria-labelledby="welcome-heading"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
    >
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left column: Course context and learning overview */}
        <div className="lg:col-span-7">
          <p className="text-sm font-medium text-sky-700 dark:text-sky-400">
            IE311 Probability and Engineering Statistics · Computer Engineering
          </p>

          <h1
            id="welcome-heading"
            className="font-display mt-3 max-w-2xl text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] dark:text-slate-100 sm:text-4xl lg:text-5xl"
          >
            IE311 Statistics Learning Game
          </h1>

          <p className="font-display mt-2 text-lg font-medium text-slate-600 dark:text-slate-300 sm:text-xl">
            Master Statistics Through Practice
          </p>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            แพลตฟอร์มฝึกทักษะสำหรับนักศึกษาวิศวกรรมคอมพิวเตอร์ เพื่อฝึกคำนวณค่าทางสถิติด้วยตนเอง
            และเสริมสร้างความเข้าใจเชิงแนวคิดผ่านเกมตอบคำถามแบบจับเวลา
            โดยไม่ต้องสร้างบัญชีผู้ใช้หรือเข้าสู่ระบบ
          </p>

          {/* Clean hairline list of learning focus without card-in-card nesting */}
          <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4">
              <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Central Tendency
              </dt>
              <dd className="text-sm text-slate-600 dark:text-slate-400 sm:col-span-2">
                ฝึกหาค่าเฉลี่ย (Mean), มัธยฐาน (Median) และฐานนิยม (Mode) จากชุดข้อมูลจริง
              </dd>
            </div>

            <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4">
              <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Variability
              </dt>
              <dd className="text-sm text-slate-600 dark:text-slate-400 sm:col-span-2">
                Range, Variance, Standard Deviation (Population / Sample), Quartiles, IQR และ SIQR
              </dd>
            </div>

            <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4">
              <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                2 โหมดการฝึกฝน
              </dt>
              <dd className="text-sm text-slate-600 dark:text-slate-400 sm:col-span-2">
                Calculation Arena (ฝึกคำนวณ 120 วินาที/ข้อ) และ Concept &amp; Intuition Blitz (ปรนัย 40 วินาที/ข้อ)
              </dd>
            </div>
          </dl>
        </div>

        {/* Right column: Focused Student ID entry surface */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              เริ่มต้นเซสชันการฝึกฝน
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              กรอกรหัสนักศึกษาเพื่อระบุผู้เล่นสำหรับเซสชันปัจจุบัน (เก็บเฉพาะในหน้าจอเซสชันนี้เท่านั้น)
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="student-id-input"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  รหัสนักศึกษา (Student ID)
                </label>
                <input
                  ref={inputRef}
                  id="student-id-input"
                  name="studentId"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={studentIdInput}
                  onChange={(e) => onStudentIdChange(e.target.value)}
                  placeholder="เช่น 66010001 หรือรหัสที่ใช้อ้างอิง"
                  aria-invalid={validationError ? 'true' : 'false'}
                  aria-describedby={
                    validationError ? 'student-id-error student-id-help' : 'student-id-help'
                  }
                  className={`font-mono-tabular mt-2 block min-h-[48px] w-full rounded-lg border bg-slate-50 px-4 py-3 text-base text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 ${
                    validationError
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500'
                      : 'border-slate-300 focus:border-sky-600 focus:ring-sky-600/20 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/20'
                  }`}
                />

                {validationError ? (
                  <p
                    id="student-id-error"
                    role="alert"
                    className="mt-2 flex items-start gap-2 text-sm font-medium text-red-600 dark:text-red-400"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{validationError}</span>
                  </p>
                ) : (
                  <p
                    id="student-id-help"
                    className="mt-2 text-xs text-slate-500 dark:text-slate-400"
                  >
                    รองรับตัวอักษรภาษาอังกฤษ ตัวเลข และเครื่องหมาย . _ - (ระบบจะตัดช่องว่างหัว-ท้ายให้อัตโนมัติ)
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 active:bg-sky-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <span>Start Learning · เริ่มเรียนรู้</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </form>

            {/* Required disclosure notice */}
            <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    Student ID is self-entered and is not independently verified.
                  </p>
                  <p className="mt-0.5">
                    รหัสนักศึกษานี้กรอกด้วยตนเองเพื่อใช้ระบุเซสชันเท่านั้น ไม่ได้ผ่านการยืนยันตัวตนและไม่จัดเก็บบนเบราว์เซอร์ถาวร
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
