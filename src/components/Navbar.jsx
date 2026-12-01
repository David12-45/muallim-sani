import React, { useState, useEffect } from 'react';
import SettingsModal from './SettingsModal';
import { storageService } from '../services/storage';
import {
  Gamepad2,
  Moon,
  Sun,
  BookMarked,
  LayoutGrid,
  BookOpen,
  Settings,
  Flame,
  Zap
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  onOpenDailyWorkout
}) {
  const [xpPop, setXpPop] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [stats, setStats] = useState(() => {
    const p = storageService.getProgress();
    const q = storageService.getDailyQuestStatus();
    return {
      xp: p.xp || 0,
      streak: p.streak || 1,
      dailyDone: q.allDone || q.isWorkoutCompleted
    };
  });

  useEffect(() => {
    const syncStats = (e) => {
      const p = storageService.getProgress();
      const q = storageService.getDailyQuestStatus();
      setStats({
        xp: p.xp || 0,
        streak: p.streak || 1,
        dailyDone: q.allDone || q.isWorkoutCompleted
      });
      if (e?.detail?.added) {
        setXpPop(`+${e.detail.added} XP`);
        setTimeout(() => setXpPop(null), 1400);
      }
    };
    window.addEventListener('muallim-xp-updated', syncStats);
    window.addEventListener('muallim-daily-quest-completed', syncStats);
    window.addEventListener('muallim-daily-quest-updated', syncStats);
    return () => {
      window.removeEventListener('muallim-xp-updated', syncStats);
      window.removeEventListener('muallim-daily-quest-completed', syncStats);
      window.removeEventListener('muallim-daily-quest-updated', syncStats);
    };
  }, []);

  const navItems = [
    { id: 'lessons', label: 'Уроки', shortLabel: 'Уроки', icon: BookOpen },
    { id: 'alphabet', label: 'Алфавит', shortLabel: 'Алфавит', icon: LayoutGrid },
    { id: 'trainer', label: 'Тренажёр', shortLabel: 'Игры', icon: Gamepad2 },
    { id: 'fatiha', label: 'Аль-Фатиха', shortLabel: 'Фатиха', icon: BookMarked }
  ];

  const handleOpenStreak = () => {
    if (onOpenDailyWorkout) {
      onOpenDailyWorkout();
    } else {
      window.dispatchEvent(new CustomEvent('muallim-open-daily-workout'));
    }
  };

  return (
    <>
      {/* Top Header Bar — equal max-w-5xl edges, iPhone 11 safe-top-header preserved */}
      <header className="sticky top-0 z-40 safe-top-header glass-header transition-colors duration-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-[3.75rem] sm:min-h-[4rem] py-2 gap-3">
            {/* Brand Mark */}
            <button
              type="button"
              onClick={() => setActiveTab('lessons')}
              className="flex items-center gap-2.5 cursor-pointer group min-w-0 select-none text-left rounded-xl pressable"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0">
                <span className="font-arabic text-xl font-bold leading-none">م</span>
              </div>
              <span className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight truncate">
                Му'аллим Сани
              </span>
            </button>

            {/* Desktop Segmented Navigation */}
            <nav
              aria-label="Основная навигация"
              className="hidden md:flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80"
            >
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer pressable ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-slate-200/90 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Controls: Duolingo Streak & XP + Theme Toggle + Settings */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
              {xpPop && (
                <span className="panel-enter absolute -bottom-9 right-12 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold tabular-nums pointer-events-none">
                  {xpPop}
                </span>
              )}

              {/* Streak & XP Pill (opens Daily Workout modal) */}
              <button
                type="button"
                onClick={handleOpenStreak}
                title="Ударный режим и ежедневная тренировка"
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200/90 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 hover:border-amber-400 dark:hover:border-amber-500/60 flex items-center gap-2 text-xs font-extrabold transition-all active:border-b-2 active:translate-y-[1px] shrink-0 cursor-pointer"
              >
                <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 tabular-nums">
                  <Flame
                    className={`w-4 h-4 shrink-0 ${
                      stats.dailyDone ? 'text-amber-500 fill-amber-500' : 'text-amber-500 fill-amber-400/60'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{stats.streak}</span>
                </span>
                <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
                <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 tabular-nums">
                  <Zap className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>{stats.xp}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                aria-label={darkMode ? 'Включить светлую тему' : 'Включить тёмную тему'}
                className="min-h-[44px] md:min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer pressable"
                title={darkMode ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'}
              >
                {darkMode ? (
                  <>
                    <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span className="hidden lg:inline">Светлая</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                    <span>Тёмная</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Настройки шрифта"
                className="min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-[38px] p-2 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center shrink-0 cursor-pointer pressable"
                title="Размер шрифта и настройки"
              >
                <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          onClose={() => setIsSettingsOpen(false)}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />
      )}

      {/* Floating Mobile Bottom Dock (< md) — High-Contrast Tactile Duolingo Style */}
      <nav
        aria-label="Мобильная навигация"
        className="md:hidden fixed safe-bottom-dock left-4 right-4 z-50 max-w-md mx-auto glass-dock rounded-2xl p-1.5"
      >
        <div className="grid grid-cols-4 gap-1.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 px-1 rounded-xl cursor-pointer pressable ${
                  isActive
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
                <span className="text-[11px] leading-tight">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
