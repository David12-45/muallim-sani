import React, { useState, useMemo, useRef, useEffect } from 'react';
import { MODULES, ALL_LESSONS } from '../data/book';
import { storageService } from '../services/storage';
import { audioService } from '../services/audio';
import {
  CheckCircle2,
  ChevronRight,
  Star,
  Play,
  Search,
  X,
  Volume2,
  ChevronDown,
  ChevronUp,
  Trophy,
  Flame,
  Lock,
  Target
} from 'lucide-react';

const MODULE_SHORT_TITLES = {
  m1: 'Алфавит',
  m2: 'А, И, У и буквы',
  m3: 'Мадд',
  m4: 'Ташдид и Танвин',
  m5: 'Хамза и знаки',
  m6: 'Таджвид',
  m7: 'Аль-Фатиха'
};

// Вся система огласовок и знаков чтения на одной букве «Б» (ب)
const SEVEN_CORE_SIGNS = [
  {
    id: 'fatha',
    lessonId: 'alif',
    arabic: 'بَ',
    audio: 'بَ',
    sound: 'Ба',
    name: 'Фатха',
    meaning: 'Чёрточка сверху — звук «А»'
  },
  {
    id: 'kasra',
    lessonId: 'alif',
    arabic: 'بِ',
    audio: 'بِ',
    sound: 'Би',
    name: 'Кясра',
    meaning: 'Чёрточка снизу — звук «И»'
  },
  {
    id: 'damma',
    lessonId: 'alif',
    arabic: 'بُ',
    audio: 'بُ',
    sound: 'Бу',
    name: 'Дамма',
    meaning: 'Запятая сверху — звук «У»'
  },
  {
    id: 'sukun',
    lessonId: 'ra',
    arabic: 'اَبْ',
    audio: 'اَبْ',
    sound: 'Аб',
    name: 'Сукун',
    meaning: 'Кружок — остановка без гласной'
  },
  {
    id: 'madd',
    lessonId: 'madd-alif',
    arabic: 'بَا',
    audio: 'بَا',
    sound: 'Ба-а',
    name: 'Мадд',
    meaning: 'Тянем гласную в 2 раза дольше'
  },
  {
    id: 'tashdid',
    lessonId: 'tashdid',
    arabic: 'رَبَّ',
    audio: 'رَبَّ',
    sound: 'Раб-ба',
    name: 'Ташдид',
    meaning: 'Удвоение согласной с нажимом'
  },
  {
    id: 'tanwin',
    lessonId: 'tanwin',
    arabic: 'بٌ',
    audio: 'بٌ',
    sound: 'Бун',
    name: 'Танвин',
    meaning: 'Двойной знак добавляет «-Н»'
  }
];

export default function LessonsView({ onSelectLesson, onOpenDailyWorkout }) {
  const [selectedModuleId, setSelectedModuleId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [activeSignId, setActiveSignId] = useState(null);
  const [dailyQuest, setDailyQuest] = useState(() => storageService.getDailyQuestStatus());
  const moduleScrollRef = useRef(null);

  useEffect(() => {
    const sync = () => setDailyQuest(storageService.getDailyQuestStatus());
    window.addEventListener('muallim-daily-quest-updated', sync);
    window.addEventListener('muallim-daily-quest-completed', sync);
    window.addEventListener('muallim-xp-updated', sync);
    return () => {
      window.removeEventListener('muallim-daily-quest-updated', sync);
      window.removeEventListener('muallim-daily-quest-completed', sync);
      window.removeEventListener('muallim-xp-updated', sync);
    };
  }, []);

  const progress = storageService.getProgress();
  const totalLessons = ALL_LESSONS.length;
  const completedCount = ALL_LESSONS.filter(l => progress.completedLessons[l.id]).length;
  const percent = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;

  const nextUnfinishedLesson =
    ALL_LESSONS.find(l => !progress.completedLessons[l.id]) || ALL_LESSONS[0];
  const nextUnfinishedIdx = ALL_LESSONS.findIndex(l => l.id === nextUnfinishedLesson?.id);

  // Daily Goal ring progress: 2 tasks (5 words listened + daily workout) -> 0..100%
  const wordsPct = Math.min(1, (dailyQuest.wordsListenedToday || 0) / (dailyQuest.wordsTarget || 5));
  const dailyRingPct = Math.round(((wordsPct * 0.5) + (dailyQuest.isWorkoutCompleted ? 0.5 : 0)) * 100);
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - dailyRingPct / 100);

  const filteredModules = useMemo(() => {
    let mods = MODULES;
    if (selectedModuleId !== 'all') {
      mods = mods.filter(m => m.id === selectedModuleId);
    }

    if (!searchQuery.trim()) {
      return mods;
    }

    const q = searchQuery.toLowerCase().trim();
    return mods
      .map(m => ({
        ...m,
        lessons: m.lessons.filter(l => {
          return (
            l.title?.toLowerCase().includes(q) ||
            l.letter?.toLowerCase().includes(q) ||
            l.titleAr?.includes(q) ||
            l.hint?.toLowerCase().includes(q)
          );
        })
      }))
      .filter(m => m.lessons.length > 0);
  }, [selectedModuleId, searchQuery]);

  const handleOpenRuleLesson = (lessonId) => {
    const target = ALL_LESSONS.find(l => l.id === lessonId);
    if (target) onSelectLesson(target);
  };

  const handlePlaySign = (sign) => {
    setActiveSignId(sign.id);
    audioService.speakArabic(sign.audio, () => {
      setActiveSignId(prev => (prev === sign.id ? null : prev));
    });
  };

  const handleOpenDaily = () => {
    if (onOpenDailyWorkout) {
      onOpenDailyWorkout();
    } else {
      window.dispatchEvent(new CustomEvent('muallim-open-daily-workout'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 md:pb-16 space-y-10">
      {/* 1. EDITORIAL OPENING — flat paper discipline, zero kickers or blur blobs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end pb-8 border-b border-slate-200 dark:border-slate-800">
        <div className="lg:col-span-7 space-y-4">
          <h1 className="heading-fluid font-extrabold text-slate-900 dark:text-white">
            Чтение арабского с нуля по учебнику «Му'аллим Сани»
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-[56ch] pretty-copy">
            Нажимайте на любую букву или слово, чтобы услышать произношение и увидеть понятный разбор правила. От алфавита до суры «Аль-Фатиха».
          </p>

          {nextUnfinishedLesson && (
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectLesson(nextUnfinishedLesson)}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer pressable"
              >
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span className="truncate max-w-[260px]">
                  {completedCount === 0
                    ? 'Начать первый урок'
                    : `Продолжить: ${nextUnfinishedLesson.title.replace(/^Урок\s+\d+:\s*/, '')}`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Calm Progress Ledger */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Прогресс по учебнику
            </span>
            <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {percent}%
            </span>
          </div>

          <div
            className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Пройдено ${completedCount} из ${totalLessons} уроков`}
          >
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-400 rounded-full transition-[width] duration-300 ease-emil-out"
              style={{ width: `${Math.max(percent, completedCount > 0 ? 3 : 0)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Пройдено уроков</div>
              <div className="font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {completedCount} из {totalLessons}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Студийная озвучка</div>
              <div className="font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                1596 слов и 30 букв
              </div>
            </div>

            {/* Interactive Daily Goal Ring Widget */}
            <button
              type="button"
              onClick={handleOpenDaily}
              className="sm:col-span-5 p-3 rounded-2xl bg-white dark:bg-slate-800/90 hover:bg-amber-50/40 dark:hover:bg-slate-800 border-2 border-slate-200/90 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-500/50 flex items-center gap-3 text-left transition-all active:scale-[0.98] cursor-pointer group"
            >
              <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    className="text-slate-200 dark:text-slate-700"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className={`transition-all duration-500 ${
                      dailyQuest.allDone ? 'text-emerald-500' : 'text-amber-500'
                    }`}
                  />
                </svg>
                <Target className={`w-4 h-4 absolute ${dailyQuest.allDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  Цель дня
                </div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {dailyQuest.allDone
                    ? 'Выполнена!'
                    : dailyQuest.isWorkoutCompleted
                    ? `${Math.min(dailyQuest.wordsListenedToday, dailyQuest.wordsTarget)}/${dailyQuest.wordsTarget} слов`
                    : 'Разминка 1 мин'}
                </div>
                <div className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400 group-hover:underline">
                  {dailyQuest.allDone ? 'Открыть серию' : 'Начать →'}
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE 7-SIGN READING MATRIX (single hairline table, no nested cards or top bars) */}
      <section className="space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Семь знаков чтения на одной букве «Б»
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 pretty-copy">
              Нажмите на любой знак, чтобы услышать разницу в произношении.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCheatSheet(v => !v)}
            aria-expanded={showCheatSheet}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 shrink-0 cursor-pointer pressable"
          >
            <span>{showCheatSheet ? 'Свернуть' : 'Открыть'}</span>
            {showCheatSheet ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {showCheatSheet && (
          <div className="panel-enter surface-card rounded-2xl overflow-hidden grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 divide-slate-200 dark:divide-slate-800">
            {SEVEN_CORE_SIGNS.map((sign) => {
              const isPlaying = activeSignId === sign.id;
              return (
                <div
                  key={sign.id}
                  className={`p-3.5 sm:p-4 flex flex-col justify-between border-r border-b lg:border-b-0 border-slate-200 dark:border-slate-800 last:border-r-0 transition-colors duration-150 ${
                    isPlaying
                      ? 'bg-emerald-50 dark:bg-emerald-950/60'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlaySign(sign)}
                    className="w-full text-left cursor-pointer pressable rounded-lg"
                    title={`Послушать: ${sign.sound}`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {sign.name}
                      </span>
                      <Volume2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isPlaying
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="py-2 text-center">
                      <span
                        className="font-arabic text-4xl font-bold text-slate-900 dark:text-white leading-normal"
                        dir="rtl"
                      >
                        {sign.arabic}
                      </span>
                    </div>

                    <div className="text-center text-xs font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                      {sign.sound}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-1.5 text-center">
                      {sign.meaning}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenRuleLesson(sign.lessonId)}
                    className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 w-full text-center text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer transition-colors duration-150"
                  >
                    Открыть урок
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. CHAPTER FILTER & SEARCH */}
      <div className="space-y-3 pt-2">
        <div
          ref={moduleScrollRef}
          className="flex items-center gap-2 overflow-x-auto pb-1 scroll-smooth no-scrollbar mask-fade-x-right pr-6"
        >
          <button
            type="button"
            onClick={(e) => {
              setSelectedModuleId('all');
              e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer pressable ${
              selectedModuleId === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            Все главы
          </button>

          {MODULES.map((mod) => {
            const isSelected = selectedModuleId === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={(e) => {
                  setSelectedModuleId(mod.id);
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                }}
                className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer pressable ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                {mod.number}. {MODULE_SHORT_TITLES[mod.id] || mod.title}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Найти тему или букву: фатха, сукун, мадд, ташдид, танвин..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 dark:focus:border-emerald-400 transition-colors duration-150"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Очистить поиск"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 4. EDITORIAL CHAPTER LIST — sits directly on canvas, zero nested containers */}
      {filteredModules.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            По запросу «{searchQuery}» уроков не найдено.
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setSelectedModuleId('all'); }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer pressable"
          >
            Показать все уроки
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {filteredModules.map((module) => {
            const theme = UNIT_THEMES[module.id] || UNIT_THEMES.m1;
            const moduleCompleted = module.lessons.filter(l => progress.completedLessons[l.id]).length;
            const isAllDone = moduleCompleted === module.lessons.length && module.lessons.length > 0;

            return (
              <section key={module.id} className="space-y-4">
                {/* Chapter Heading Row */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Глава {module.number}. {module.title}</span>
                      {isAllDone && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-label="Глава пройдена" />
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-[62ch] pretty-copy">
                      {module.description}
                    </p>
                  </div>

                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    Пройдено {moduleCompleted} из {module.lessons.length}
                  </span>
                </div>

                {/* Flat 14px-Radius Lesson Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {module.lessons.map((lesson) => {
                    const isDone = !!progress.completedLessons[lesson.id];
                    const stars = storageService.getLessonStars(lesson.id);
                    const isCurrentTarget = nextUnfinishedLesson?.id === lesson.id;
                    const lessonGlobalIdx = ALL_LESSONS.findIndex(l => l.id === lesson.id);
                    const lessonGlobalIndex = lessonGlobalIdx + 1;
                    const isUpcoming = !isDone && !isCurrentTarget && lessonGlobalIdx > nextUnfinishedIdx;
                    const offsetX = module.lessons.length === 1 ? 0 : PATH_OFFSETS[idx % PATH_OFFSETS.length];
                    const nextOffsetX =
                      idx < module.lessons.length - 1
                        ? PATH_OFFSETS[(idx + 1) % PATH_OFFSETS.length]
                        : 0;
                    const symbol = getLessonNodeSymbol(lesson);
                    const shortTitle = lesson.title.replace(/^Урок\s+\d+:\s*/, '');
                    const showOrnament = module.lessons.length >= 4 && idx % 4 === 2;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson)}
                        className={`group p-4 rounded-2xl text-left flex flex-col justify-between select-none cursor-pointer interactive-lift ${
                          isCurrentTarget
                            ? 'bg-amber-50/70 dark:bg-amber-950/25 border-2 border-amber-500 dark:border-amber-400'
                            : isDone
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 hover:border-emerald-500'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        {/* Top metadata row */}
                        <div className="flex items-center justify-between w-full gap-1">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            Урок {lessonGlobalIndex}
                          </span>
                          <div className="flex items-center gap-0.5" aria-label={`Звёзды: ${stars} из 3`}>
                            {[1, 2, 3].map(s => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= stars
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-slate-200 dark:text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Unboxed Arabic Glyph Showcase (no nested inner card!) */}
                        <div
                          className="my-3 flex items-center justify-center min-h-[3.75rem]"
                          dir="rtl"
                        >
                          {lesson.headerForms && lesson.headerForms.length === 3 ? (
                            <div className="flex items-center gap-2 font-arabic text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                              {lesson.headerForms.map((hf, i) => (
                                <span key={i}>{hf}</span>
                              ))}
                            </div>
                          ) : lesson.letter ? (
                            <span className="font-arabic text-4xl font-bold text-emerald-700 dark:text-emerald-300">
                              {lesson.letter}
                            </span>
                          ) : (
                            <span className="font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-300 truncate">
                              {lesson.titleAr || 'قرآن'}
                            </span>
                          )}

                        {/* Lesson Title & Status */}
                        <div className="flex-1 flex flex-col justify-between gap-3">
                          <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                            {lesson.title.replace(/^Урок\s+\d+:\s*/, '')}
                          </h4>

                          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            {isCurrentTarget ? (
                              <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                                Текущий урок
                              </span>
                            ) : isDone ? (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Пройдено
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                Открыть
                              </span>
                            )}
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors duration-150" aria-hidden="true" />
                          </div>
                        </div>

                        {/* Dotted Stepping-Stone Path Connector to Next Node */}
                        {idx < module.lessons.length - 1 && (
                          <div className="relative h-8 w-full flex flex-col items-center justify-center gap-1.5 pointer-events-none my-0.5" aria-hidden="true">
                            <span
                              className={`w-2 h-2 rounded-full ${isDone ? theme.dot : 'bg-slate-300/80 dark:bg-slate-700'}`}
                              style={{ transform: `translateX(${Math.round(offsetX + (nextOffsetX - offsetX) * 0.35)}px)` }}
                            />
                            <span
                              className={`w-2 h-2 rounded-full ${isDone ? theme.dot : 'bg-slate-300/80 dark:bg-slate-700'}`}
                              style={{ transform: `translateX(${Math.round(offsetX + (nextOffsetX - offsetX) * 0.7)}px)` }}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Unit Finish Trophy Milestone */}
                  <div className="mt-6 flex flex-col items-center">
                    <div
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 border-b-[5px] transition-all ${
                        isAllDone
                          ? 'bg-amber-400 border-amber-500 border-b-amber-600 text-amber-950 shadow-apple-md'
                          : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      <Trophy className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <span className="mt-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {isAllDone ? `Глава ${module.number} освоена!` : `Финиш главы ${module.number}`}
                    </span>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
