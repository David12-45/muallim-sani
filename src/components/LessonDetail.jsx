import React, { useState, useEffect, useRef } from 'react';
import { audioService } from '../services/audio';
import { storageService } from '../services/storage';
import { transcribeArabic } from '../services/transcribe';
import { TAJWEED_RULES_META } from '../services/wordAnalyzer';
import { ALPHABET_DATA } from '../data/alphabet';
import FatihaView from './FatihaView';
import WordBreakdownPanel from './WordBreakdownPanel';
import WordBuilderGame from './WordBuilderGame';
import LessonMiniExam from './LessonMiniExam';
import TajweedWordText from './TajweedWordText';
import AlphabetCourse from './AlphabetCourse';
import RuleVisualGuide from './RuleVisualGuide';
import ModalDialog from './ModalDialog';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Eye,
  EyeOff,
  Info,
  Palette,
  Puzzle,
  Award,
  Star,
  Volume2,
  Play,
  Square,
  Trophy,
  Zap,
  X
} from 'lucide-react';

export default function LessonDetail({ lesson, onBack, onPrevLesson, onNextLesson, hasPrev, hasNext }) {
  const [lessonTab, setLessonTab] = useState('read'); // 'read' | 'puzzle' | 'exam'
  const [activeWordKey, setActiveWordKey] = useState(null);
  const [selectedWordForAnalysis, setSelectedWordForAnalysis] = useState(null);
  const [showTranscription, setShowTranscription] = useState(true);
  const [highlightTajweed, setHighlightTajweed] = useState(true);
  const [stars, setStars] = useState(() => storageService.getLessonStars(lesson?.id));
  const [isCompleted, setIsCompleted] = useState(() => storageService.isLessonComplete(lesson?.id));
  const [scale, setScale] = useState(() => storageService.getArabicScale());
  const [playingRowIdx, setPlayingRowIdx] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const rowTimerRef = useRef(null);
  const rowPlaybackActiveRef = useRef(false);

  const handleNextScale = () => {
    const scales = ['100', '115', '130', '150'];
    const currIdx = scales.indexOf(scale);
    const nextScale = scales[(currIdx + 1) % scales.length];
    setScale(nextScale);
    storageService.setArabicScale(nextScale);
  };

  const scaleLabels = {
    '100': 'Обычный',
    '115': 'Крупный',
    '130': 'Большой',
    '150': 'Огромный'
  };

  useEffect(() => {
    setLessonTab('read');
    setStars(storageService.getLessonStars(lesson?.id));
    setIsCompleted(storageService.isLessonComplete(lesson?.id));
    setActiveWordKey(null);
    setSelectedWordForAnalysis(null);
    setCelebration(null);
    stopRowPlayback();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => stopRowPlayback();
  }, [lesson?.id]);

  const stopRowPlayback = () => {
    rowPlaybackActiveRef.current = false;
    if (rowTimerRef.current) {
      clearTimeout(rowTimerRef.current);
      rowTimerRef.current = null;
    }
    audioService.stopAll();
    setPlayingRowIdx(null);
  };

  if (!lesson) return null;

  const handleAwardStars = (awardedStars, subtitle = 'Урок успешно пройден!') => {
    const prevStars = storageService.getLessonStars(lesson.id);
    const wasDone = storageService.isLessonComplete(lesson.id);
    storageService.setLessonStars(lesson.id, awardedStars);
    const newStars = storageService.getLessonStars(lesson.id);
    const xpEarned = (newStars > prevStars ? (newStars - prevStars) * 20 : 0) + (!wasDone ? 10 : 0);

    setStars(newStars);
    setIsCompleted(true);
    setCelebration({
      stars: newStars,
      xpEarned: Math.max(xpEarned, 10),
      subtitle
    });
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.6 }
    });
  };

  // Если это Урок 1 (Алфавит) — открываем пошаговый интерактивный курс алфавита
  if (lesson.id === 'alphabet' || lesson.type === 'alphabet') {
    return (
      <AlphabetCourse
        onBack={onBack}
        onCompleted={(awardedStars) => handleAwardStars(awardedStars || 3)}
      />
    );
  }

  const letterInfo = lesson.letter
    ? ALPHABET_DATA.find(l => l.arabic === lesson.letter || l.arabic.startsWith(lesson.letter))
    : null;

  const handleSelectWord = (text, key, openBreakdown = true) => {
    stopRowPlayback();
    setActiveWordKey(key);
    const clean = String(text || '').replace(/[()=ـ]/g, '').trim();
    if (clean) {
      audioService.speakArabic(clean);
      storageService.incrementWordsListened();
      if (openBreakdown) {
        setSelectedWordForAnalysis(clean);
      }
    }
  };

  const handlePlayRow = (words, rIdx) => {
    if (playingRowIdx === rIdx) {
      stopRowPlayback();
      return;
    }
    stopRowPlayback();
    rowPlaybackActiveRef.current = true;
    setPlayingRowIdx(rIdx);

    const playStep = (wIdx) => {
      if (!rowPlaybackActiveRef.current) return;
      if (wIdx >= words.length) {
        rowPlaybackActiveRef.current = false;
        setPlayingRowIdx(null);
        return;
      }
      const word = words[wIdx];
      const key = `row-${rIdx}-${wIdx}`;
      setActiveWordKey(key);
      const clean = String(word || '').replace(/[()=ـ]/g, '').trim();
      const goNext = (delay) => {
        if (!rowPlaybackActiveRef.current) return;
        rowTimerRef.current = setTimeout(() => {
          if (rowPlaybackActiveRef.current) {
            playStep(wIdx + 1);
          }
        }, delay);
      };
      // Ждём окончания озвучки слова, затем короткая пауза; без озвучки — прежний темп
      const started = clean && audioService.speakArabic(clean, () => goNext(350));
      if (!started) goNext(1350);
    };

    playStep(0);
  };

  // Lesson stage progress bar percentage (Duolingo-style top bar)
  const stagePercent =
    isCompleted && stars >= 3
      ? 100
      : lessonTab === 'exam'
      ? 85
      : lessonTab === 'puzzle'
      ? 60
      : isCompleted
      ? 45
      : 28;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-32 md:pb-24 space-y-5">
      {/* 1. DUOLINGO TOP PROGRESS BAR + NAVIGATION */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад к списку уроков"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-400 active:scale-[0.98] transition-all shrink-0 cursor-pointer shadow-apple-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <span className="hidden sm:inline">К тропе</span>
          </button>

          {/* Chunky Duolingo Progress Bar */}
          <div className="flex-1 min-w-0">
            <div
              className="w-full h-3.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden p-0.5"
              role="progressbar"
              aria-valuenow={stagePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Прогресс урока"
            >
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-500 relative"
                style={{ width: `${stagePercent}%` }}
              >
                <div className="absolute inset-x-1.5 top-0.5 h-1 rounded-full bg-white/35" />
              </div>
            </div>
          </div>

          {/* Stars Pill */}
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-200/80 dark:border-amber-800/60 shrink-0">
            {[1, 2, 3].map(s => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 transition-transform ${
                  s <= stars ? 'fill-amber-400 text-amber-500 scale-105' : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
            <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 ml-0.5 tabular-nums">
              {stars}/3
            </span>
          </div>
        </div>

        {/* Compact Reading Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {lesson.moduleTitle && (
            <span className="hidden md:inline-flex text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              Глава {lesson.moduleNumber}: {lesson.moduleTitle}
            </span>
          )}

          <button
            onClick={handleNextScale}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-2 border-slate-200/90 dark:border-slate-700 shrink-0 transition-all active:scale-95 hover:border-emerald-400 cursor-pointer"
            title="Переключить размер арабского шрифта"
          >
            <span className="font-serif font-extrabold text-xs text-emerald-600 dark:text-emerald-400">A+</span>
            <span>Шрифт: {scaleLabels[scale] || 'Обычный'}</span>
          </button>

          <button
            onClick={() => setShowTranscription(!showTranscription)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-2 border-slate-200/90 dark:border-slate-700 shrink-0 transition-all active:scale-95 hover:border-emerald-400 cursor-pointer"
          >
            {showTranscription ? <EyeOff className="w-3.5 h-3.5 text-slate-500" /> : <Eye className="w-3.5 h-3.5 text-slate-500" />}
            <span>{showTranscription ? 'Скрыть чтение' : 'Показать чтение'}</span>
          </button>

          <button
            onClick={() => setHighlightTajweed(!highlightTajweed)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 shrink-0 transition-all active:scale-95 cursor-pointer ${
              highlightTajweed
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/70'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{highlightTajweed ? 'Цвета правил' : 'Без цветов'}</span>
          </button>
        </div>
      </div>

      {/* 2. LESSON HERO SHOWCASE CARD */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 space-y-4 shadow-apple-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              {lesson.letter && (
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-apple-xs">
                  <span className="font-arabic-static text-3xl font-bold leading-none">{lesson.letter}</span>
                </div>
              )}
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {lesson.title}
                </h1>
                {lesson.titleNote && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Арабский термин: <strong className="font-arabic text-lg text-emerald-700 dark:text-emerald-300 mx-1">{lesson.titleAr}</strong> — {lesson.titleNote}
                  </p>
                )}
              </div>

              {lesson.letter && (
                <button
                  onClick={() => audioService.playLetter(lesson.letter)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold border-2 border-emerald-500 border-b-[3px] border-b-emerald-700 active:border-b-2 active:translate-y-[1px] transition-all cursor-pointer"
                  title="Послушать произношение буквы"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Звук буквы ({lesson.letter})</span>
                </button>
              )}
            </div>
          </div>

          {/* Letter Forms Showcase */}
          {lesson.headerForms && lesson.headerForms.length <= 5 && (
            <div className="flex flex-col items-center lg:items-end gap-1.5 shrink-0">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Позиции в слове (нажмите для звука):
              </span>
              <div className="flex items-center justify-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-2xl border border-slate-200/80 dark:border-slate-700/70" dir="rtl">
                {lesson.headerForms.map((hf, idx) => {
                  const cleanHf = hf.replace(/[ـ\u200D]/g, '').trim();
                  const transHf = transcribeArabic(cleanHf);
                  const posLabels = ['в начале', 'в середине', 'в конце'];
                  const posLabel = posLabels[idx] || '';

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const played = audioService.speakArabic(cleanHf);
                        if (!played && lesson.letter) {
                          audioService.playLetter(lesson.letter);
                        }
                      }}
                      className="px-3 py-2 rounded-xl flex flex-col items-center min-w-[75px] sm:min-w-[85px] bg-white dark:bg-slate-900 hover:bg-emerald-50/40 dark:hover:bg-slate-800 border-2 border-slate-200/90 dark:border-slate-700 border-b-[3px] hover:border-emerald-400 active:border-b-2 active:translate-y-[1px] transition-all group cursor-pointer"
                      title={`${posLabel}: нажмите, чтобы послушать звучание`}
                    >
                      <span className="font-arabic text-4xl sm:text-5xl font-bold leading-relaxed text-slate-900 dark:text-slate-100 group-hover:scale-105 transition-transform">
                        {hf}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 mt-0.5" dir="ltr">
                        <span>[{transHf}]</span>
                        <Volume2 className="w-3 h-3 opacity-60 group-hover:opacity-100 text-emerald-600" />
                      </div>
                      {posLabel && (
                        <span className="text-[9.5px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5" dir="ltr">
                          {posLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pedagogical Explanation & Makhraj Card */}
        {lesson.hint && (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
              {lesson.hint}
              {letterInfo && (
                <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-5 gap-y-1">
                  <span><strong className="text-slate-900 dark:text-slate-200">Буква:</strong> {letterInfo.name} ({letterInfo.arabicName})</span>
                  <span><strong className="text-slate-900 dark:text-slate-200">Махрадж:</strong> {letterInfo.makhraj}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. THREE STAGE DUOLINGO STEPPER TABS */}
      {lesson.type !== 'fatiha' && (
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'read', num: 1, label: 'Чтение', icon: BookOpen },
            { id: 'puzzle', num: 2, label: 'Собери', icon: Puzzle },
            { id: 'exam', num: 3, label: 'Экзамен', icon: Award }
          ].map((stage) => {
            const Icon = stage.icon;
            const isActive = lessonTab === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  if (stage.id !== 'read') stopRowPlayback();
                  setLessonTab(stage.id);
                }}
                className={`py-2.5 px-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer border-2 border-b-4 active:border-b-2 active:translate-y-[2px] ${
                  isActive
                    ? 'bg-emerald-500 border-emerald-500 border-b-emerald-700 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300 hover:border-emerald-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{stage.num}. {stage.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: PUZZLE */}
      {lessonTab === 'puzzle' && lesson.type !== 'fatiha' && (
        <WordBuilderGame
          lesson={lesson}
          onCompleteGame={() => handleAwardStars(Math.max(stars, 2), 'Сборка слов выполнена!')}
        />
      )}

      {/* TAB 3: EXAM */}
      {lessonTab === 'exam' && lesson.type !== 'fatiha' && (
        <LessonMiniExam
          lesson={lesson}
          defaultOpen={true}
          onPassExam={() => handleAwardStars(3, 'Экзамен сдан на отлично!')}
        />
      )}

      {/* TAB 1: READ */}
      {lessonTab === 'read' && (
        <>
          {/* Visual Rule Cheat-Sheet for Beginners */}
          <RuleVisualGuide lessonId={lesson.id} />

          {/* Letter-by-Letter Breakdown Panel */}
          {selectedWordForAnalysis && (
            <WordBreakdownPanel
              word={selectedWordForAnalysis}
              onClose={() => setSelectedWordForAnalysis(null)}
            />
          )}

          {lesson.type === 'fatiha' ? (
            <FatihaView embedded />
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-7 border border-slate-200/90 dark:border-slate-800 shadow-apple-sm space-y-5">
              {/* Header */}
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    Практика чтения слов (справа налево ←)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Нажмите на любое слово, чтобы услышать произношение и открыть разбор по буквам.
                  </p>
                </div>
              </div>

              {/* Tajweed Legend */}
              {highlightTajweed && lesson.moduleNumber >= 5 && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-slate-500 dark:text-slate-400 mr-1">Правила:</span>
                  {Object.values(TAJWEED_RULES_META).map(rule => (
                    <span
                      key={rule.id}
                      className={`px-2.5 py-0.5 rounded-md font-semibold ${rule.badgeClass}`}
                    >
                      {rule.shortLabel}
                    </span>
                  ))}
                </div>
              )}

              {/* 1. Pairs Section */}
              {lesson.pairs && lesson.pairs.length > 0 && (() => {
                const hasLongPhrases = lesson.pairs.some(
                  ([a, b]) => String(a).includes(' ') || String(b).includes(' ') || String(a).length + String(b).length > 16
                );
                const isComparisonPairs = lesson.type === 'pairs';
                return (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      {isComparisonPairs ? 'Пары слов для сравнения:' : 'Формула образования звука:'}
                    </h3>
                    <div
                      className={`grid gap-3 ${
                        hasLongPhrases
                          ? 'grid-cols-1 md:grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      }`}
                    >
                      {lesson.pairs.map(([a, b], pIdx) => {
                        const keyA = `pair-${pIdx}-a`;
                        const keyB = `pair-${pIdx}-b`;
                        const isActA = activeWordKey === keyA;
                        const isActB = activeWordKey === keyB;
                        const sep = isComparisonPairs ? '—' : '=';

                        return (
                          <div
                            key={pIdx}
                            dir={isComparisonPairs ? 'rtl' : 'ltr'}
                            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectWord(a, keyA)}
                              className={`min-w-0 px-2.5 py-2 rounded-xl flex flex-col items-center justify-center text-center transition-all active:scale-95 cursor-pointer ${
                                isActA
                                  ? 'bg-emerald-600 text-white shadow-apple-xs'
                                  : 'hover:bg-white dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              <span
                                dir="rtl"
                                className={`font-arabic font-bold leading-relaxed break-words max-w-full ${
                                  hasLongPhrases ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                                }`}
                              >
                                <TajweedWordText word={a} highlightTajweed={highlightTajweed} isActive={isActA} />
                              </span>
                              {showTranscription && (
                                <span
                                  className={`text-[11px] font-mono font-semibold mt-0.5 break-words max-w-full ${
                                    isActA ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                  dir="ltr"
                                >
                                  [{transcribeArabic(a)}]
                                </span>
                              )}
                            </button>

                            <span className="font-bold text-sm text-slate-400 dark:text-slate-500 select-none px-0.5" aria-hidden="true">
                              {sep}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleSelectWord(b, keyB)}
                              className={`min-w-0 px-2.5 py-2 rounded-xl flex flex-col items-center justify-center text-center transition-all active:scale-95 cursor-pointer ${
                                isActB
                                  ? 'bg-emerald-600 text-white shadow-apple-xs'
                                  : 'hover:bg-white dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              <span
                                dir="rtl"
                                className={`font-arabic font-bold leading-relaxed break-words max-w-full ${
                                  hasLongPhrases ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                                }`}
                              >
                                <TajweedWordText word={b} highlightTajweed={highlightTajweed} isActive={isActB} />
                              </span>
                              {showTranscription && (
                                <span
                                  className={`text-[11px] font-mono font-semibold mt-0.5 break-words max-w-full ${
                                    isActB ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                  dir="ltr"
                                >
                                  [{transcribeArabic(b)}]
                                </span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 2. Rows of Words with Sequential Row Player */}
              {lesson.rows && lesson.rows.length > 0 && (
                <div className="space-y-3">
                  {lesson.rows.map((rowStr, rIdx) => {
                    const words = rowStr.trim().split(/\s+/);
                    const isRowPlaying = playingRowIdx === rIdx;

                    return (
                      <div
                        key={rIdx}
                        className={`p-3 sm:p-4 rounded-2xl border transition-all flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 ${
                          isRowPlaying
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-600'
                            : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
                        }`}
                        dir="rtl"
                      >
                        {/* Row Number & Sequential Play Button */}
                        <button
                          type="button"
                          onClick={() => handlePlayRow(words, rIdx)}
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 shrink-0 select-none transition-all active:scale-95 cursor-pointer border-2 border-b-[3px] ${
                            isRowPlaying
                              ? 'bg-emerald-500 text-white border-emerald-500 border-b-emerald-700'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-600'
                          }`}
                          dir="ltr"
                          title={isRowPlaying ? 'Остановить прослушивание ряда' : `Прослушать весь ряд ${rIdx + 1}`}
                        >
                          <span className="font-mono font-bold">#{rIdx + 1}</span>
                          {isRowPlaying ? (
                            <Square className="w-3 h-3 fill-current" />
                          ) : (
                            <Play className="w-3 h-3 fill-current ml-0.5" />
                          )}
                        </button>

                        {words.map((word, wIdx) => {
                          const key = `row-${rIdx}-${wIdx}`;
                          const isActive = activeWordKey === key;
                          const trans = transcribeArabic(word);

                          return (
                            <div
                              key={wIdx}
                              className={`group relative p-3 sm:p-4 rounded-2xl border-2 border-b-[3px] transition-all flex flex-col items-center justify-between min-w-[115px] sm:min-w-[135px] select-none ${
                                isActive
                                  ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-500 border-b-emerald-600 ring-4 ring-emerald-500/10'
                                  : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-700/80 border-b-slate-300/80 dark:border-b-slate-950 hover:border-emerald-300 dark:hover:border-emerald-700'
                              }`}
                            >
                              {/* Top mini row: word counter and quick sound */}
                              <div className="w-full flex items-center justify-between gap-1 mb-1" dir="ltr">
                                <span className="text-[10px] font-mono font-semibold text-slate-400">
                                  #{wIdx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectWord(word, key, false);
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 active:scale-90 transition-all cursor-pointer"
                                  title="Послушать звучание этого слова"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Main Word Trigger */}
                              <button
                                type="button"
                                onClick={() => handleSelectWord(word, key, true)}
                                className="w-full flex flex-col items-center justify-center focus:outline-none cursor-pointer py-1"
                                title="Нажмите для подробного побуквенного разбора"
                              >
                                <span className="font-arabic text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.9] my-1 select-text text-slate-900 dark:text-slate-100">
                                  <TajweedWordText word={word} highlightTajweed={highlightTajweed} isActive={isActive} />
                                </span>

                                {showTranscription && trans && (
                                  <span
                                    className={`text-xs font-mono font-semibold mt-1 px-2.5 py-0.5 rounded-lg leading-tight transition-colors ${
                                      isActive
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                    }`}
                                    dir="ltr"
                                  >
                                    [{trans}]
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick CTA to jump to Stage 2 (Puzzle) */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
                  Прочитали слова? Закрепите на практике в интерактивной сборке слов!
                </p>
                <button
                  onClick={() => {
                    stopRowPlayback();
                    setLessonTab('puzzle');
                    window.scrollTo({ top: 150, behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                >
                  <Puzzle className="w-4 h-4" />
                  <span>Этап 2: Собери слово →</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 4. BOTTOM LESSON COMPLETION & PREV/NEXT BAR */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-apple-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-start">
          {hasPrev ? (
            <button
              type="button"
              onClick={onPrevLesson}
              className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 text-xs sm:text-sm font-bold flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Предыдущий</span>
            </button>
          ) : <div />}

          {!isCompleted ? (
            <button
              type="button"
              onClick={() => handleAwardStars(Math.max(stars, 1), 'Урок успешно завершён!')}
              className="px-4 sm:px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold border border-emerald-700 active:scale-[0.98] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-apple-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Завершить (+30 XP)</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-bold whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Пройдено ({stars}/3)</span>
            </span>
          )}
        </div>

        {hasNext && (
          <button
            type="button"
            onClick={onNextLesson}
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border border-slate-900 dark:border-emerald-700 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-apple-xs"
          >
            <span>Следующий урок</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* 5. CELEBRATORY LESSON COMPLETION MODAL */}
      {celebration && (
        <ModalDialog
          open
          onClose={() => setCelebration(null)}
          ariaLabel="Урок пройден"
          maxWidthClass="max-w-md"
        >
          <div className="relative w-full bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-apple-xl text-center space-y-5 animate-duo-pop">
            <button
              type="button"
              onClick={() => setCelebration(null)}
              aria-label="Закрыть"
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700 border-b-[5px] text-amber-500 flex items-center justify-center">
              <Trophy className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                МашаАллах!
              </h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {celebration.subtitle}
              </p>
            </div>

            {/* Stars & XP Reward Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-200/80 dark:border-amber-800/60 flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Звёзды
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-6 h-6 ${
                        s <= celebration.stars
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-200/80 dark:border-emerald-800/60 flex flex-col items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Награда
                </span>
                <div className="inline-flex items-center gap-1 text-xl font-black text-emerald-600 dark:text-emerald-400">
                  <Zap className="w-5 h-5 fill-current" />
                  <span>+{celebration.xpEarned} XP</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {hasNext ? (
                <button
                  type="button"
                  onClick={() => {
                    setCelebration(null);
                    onNextLesson();
                  }}
                  className="w-full py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Следующий урок</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCelebration(null);
                    onBack();
                  }}
                  className="w-full py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Вернуться к тропе</span>
                </button>
              )}

              {celebration.stars < 3 && lesson.type !== 'fatiha' && lessonTab !== 'exam' ? (
                <button
                  type="button"
                  onClick={() => {
                    setCelebration(null);
                    setLessonTab('exam');
                  }}
                  className="w-full py-3 px-5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs sm:text-sm border-2 border-slate-200 dark:border-slate-700 border-b-4 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                >
                  Сдать мини-экзамен на 3 звезды
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCelebration(null)}
                  className="w-full py-2.5 px-5 rounded-2xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                >
                  Остаться в уроке
                </button>
              )}
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
