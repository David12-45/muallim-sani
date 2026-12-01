import React, { useState, useEffect } from 'react';
import {
  GAME_LEVELS,
  getUserKnowledgeProgress,
  setUserGameLevel,
  setUserLearnedLettersCount
} from '../../data/gameLevels';
import { soundFx } from '../../services/soundFx';
import {
  Sliders,
  ChevronDown,
  ChevronUp,
  Check,
  BookOpen,
  GraduationCap
} from 'lucide-react';

export default function LevelProgressBar({ onLevelChanged }) {
  const [progressData, setProgressData] = useState(() => getUserKnowledgeProgress());
  const [isExpanded, setIsExpanded] = useState(false);

  const refresh = () => {
    const updated = getUserKnowledgeProgress();
    setProgressData(updated);
    if (onLevelChanged) {
      onLevelChanged(updated.currentLevel);
    }
  };

  useEffect(() => {
    refresh();
    const handleUpdate = () => refresh();
    window.addEventListener('muallim-level-changed', handleUpdate);
    window.addEventListener('muallim-xp-updated', handleUpdate);
    return () => {
      window.removeEventListener('muallim-level-changed', handleUpdate);
      window.removeEventListener('muallim-xp-updated', handleUpdate);
    };
  }, []);

  const handleSelectLevel = (levelId) => {
    soundFx.playTap();
    setUserGameLevel(levelId);
    refresh();
  };

  const handleSetLetterCount = (count) => {
    soundFx.playTap();
    setUserLearnedLettersCount(count);
    refresh();
  };

  const {
    learnedLettersCount,
    totalLetters,
    percent,
    selectedLevelId,
    currentLevel
  } = progressData;

  const alphabetLevels = GAME_LEVELS.filter(l => l.category === 'alphabet');
  const advancedLevels = GAME_LEVELS.filter(l => l.category === 'words');

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200/90 dark:border-slate-800 border-b-4 p-4 sm:p-5 shadow-apple-xs space-y-3.5">
      {/* Top Main Status Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* User Level Badge & Info */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 flex items-center justify-center text-white font-black text-xl shrink-0">
            {currentLevel.id}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-500/30">
                {currentLevel.badge}
              </span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                Освоено: {learnedLettersCount} из {totalLetters} букв ({percent}%)
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
              {currentLevel.title}
            </h2>
          </div>
        </div>

        {/* Right Action: Quick Controls & Expand Button */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {/* Quick Adjust Letter Count */}
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold px-1.5 hidden sm:inline">
              Букв:
            </span>
            <button
              onClick={() => handleSetLetterCount(Math.max(1, learnedLettersCount - 1))}
              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 font-black text-sm flex items-center justify-center active:scale-95 cursor-pointer"
              title="Уменьшить пройденные буквы"
            >
              -
            </button>
            <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 px-2 min-w-[54px] text-center tabular-nums">
              {learnedLettersCount} / 28
            </span>
            <button
              onClick={() => handleSetLetterCount(Math.min(28, learnedLettersCount + 1))}
              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 font-black text-sm flex items-center justify-center active:scale-95 cursor-pointer"
              title="Увеличить пройденные буквы"
            >
              +
            </button>
          </div>

          {/* Toggle Level Picker */}
          <button
            onClick={() => {
              soundFx.playTap();
              setIsExpanded(!isExpanded);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 border-b-[3px] flex items-center gap-1.5 transition-all active:border-b-2 active:translate-y-[1px] cursor-pointer ${
              isExpanded
                ? 'bg-emerald-500 text-white border-emerald-500 border-b-emerald-700'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isExpanded ? 'Свернуть уровни' : 'Выбрать уровень (1–11)'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Chunky Progress Bar of Letters */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
          <span>Прогресс алфавита (Алифбы):</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-mono font-extrabold">{learnedLettersCount} / 28 букв ({percent}%)</span>
        </div>
        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200/80 dark:border-slate-700">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-500 relative"
            style={{ width: `${Math.max(percent, 3)}%` }}
          >
            <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/35" />
          </div>
        </div>
      </div>

      {/* Expanded Level Selector Deck */}
      {isExpanded && (
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4 animate-fadeIn">
          {/* Section 1: Alphabet Knowledge Levels (1..7) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" />
                Уровни алфавита (по числу пройденных букв):
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Задания генерируются только из выбранных букв
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {alphabetLevels.map((lvl) => {
                const isSelected = selectedLevelId === lvl.id;
                const isUserCurrent = learnedLettersCount >= lvl.maxLetters;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => handleSelectLevel(lvl.id)}
                    className={`p-2.5 rounded-2xl border-2 border-b-[3px] text-left transition-all active:border-b-2 active:translate-y-[1px] flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500 text-white border-emerald-500 border-b-emerald-700'
                        : isUserCurrent
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 text-slate-800 dark:text-slate-200 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className={`text-[10px] font-mono font-extrabold ${isSelected ? 'text-emerald-50' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        Ур. {lvl.id}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <div className="text-xs font-extrabold truncate">{lvl.shortTitle}</div>
                    <div className={`text-[9.5px] mt-0.5 truncate ${isSelected ? 'text-emerald-50/90' : 'text-slate-500 dark:text-slate-400'}`}>
                      {lvl.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Words and Advanced Reading Levels (8..11) */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              Уровни чтения слов и тем книги (Модули 2–4):
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {advancedLevels.map((lvl) => {
                const isSelected = selectedLevelId === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => handleSelectLevel(lvl.id)}
                    className={`p-3 rounded-2xl border-2 border-b-[3px] text-left transition-all active:border-b-2 active:translate-y-[1px] flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-white border-amber-500 border-b-amber-700'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className={`text-[10px] font-mono font-extrabold ${isSelected ? 'text-amber-50' : 'text-amber-600 dark:text-amber-400'}`}>
                        Ур. {lvl.id}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        {lvl.badge}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold">{lvl.shortTitle}</div>
                    <div className={`text-[10px] mt-0.5 line-clamp-1 ${isSelected ? 'text-amber-50/90' : 'text-slate-500 dark:text-slate-400'}`}>
                      {lvl.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
