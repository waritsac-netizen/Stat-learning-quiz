import {Moon, Sun} from 'lucide-react';
import type {ScreenId, ThemeMode} from '../types/game';

interface TopBarProps {
  currentScreen: ScreenId;
  hasValidStudentId: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const NAV_ITEMS: {id: ScreenId; label: string}[] = [
  {id: 'welcome', label: 'หน้าแรก'},
  {id: 'setup', label: 'ตั้งค่าเกม'},
  {id: 'game', label: 'หน้าจอเกม'},
  {id: 'summary', label: 'สรุปผล'},
];

export function TopBar({
  currentScreen,
  hasValidStudentId,
  theme,
  onToggleTheme,
  onNavigate,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm transition-colors dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="font-display cursor-pointer text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 transition-colors hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 dark:text-slate-100 dark:hover:text-sky-400 sm:text-lg"
        >
          IE311 Statistics
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="เมนูหลัก"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentScreen === item.id;
            const isLocked = item.id !== 'welcome' && !hasValidStudentId;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={
                  isLocked
                    ? 'กรุณากรอกรหัสนักศึกษาที่หน้าแรกก่อน'
                    : undefined
                }
                className={`cursor-pointer border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 ${
                  isActive
                    ? 'border-sky-600 text-slate-900 dark:border-sky-400 dark:text-slate-100'
                    : isLocked
                      ? 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Light/Dark Mode toggle) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark'
                ? 'เปลี่ยนเป็นโหมดสว่าง (Light Mode)'
                : 'เปลี่ยนเป็นโหมดมืด (Dark Mode)'
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>โหมดสว่าง</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>โหมดมืด</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation row */}
      <nav
        aria-label="เมนูหลักบนมือถือ"
        className="flex items-center gap-4 overflow-x-auto border-t border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-800 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = currentScreen === item.id;
          const isLocked = item.id !== 'welcome' && !hasValidStudentId;

          return (
            <button
              key={`mobile-${item.id}`}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[34px] shrink-0 cursor-pointer border-b-2 px-1 py-1 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                isActive
                  ? 'border-sky-600 text-slate-900 dark:border-sky-400 dark:text-slate-100'
                  : isLocked
                    ? 'border-transparent text-slate-400 dark:text-slate-600'
                    : 'border-transparent text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
