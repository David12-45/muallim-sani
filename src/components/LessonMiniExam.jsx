import React, { useState, useEffect } from 'react';
import { storageService } from '../services/storage';
import { transcribeArabic } from '../services/transcribe';
import { soundFx } from '../services/soundFx';
import { ALL_WORDS } from '../data/book';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  ArrowRight,
  Star,
  Zap
} from 'lucide-react';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function LessonMiniExam({ lesson, onPassExam, defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Собираем уникальные слова текущего урока
  const getLessonWords = () => {
    const raw = [];
    if (lesson.rows) {
      lesson.rows.forEach(r => {
        r.trim().split(/\s+/).forEach(w => {
          const clean = w.replace(/[()=]/g, '').trim();
          if (clean) raw.push(clean);
        });
      });
    }
    if (lesson.pairs) {
      lesson.pairs.forEach(([a, b]) => {
        if (a) raw.push(a.trim());
        if (b) raw.push(b.trim());
      });
    }
    return Array.from(new Set(raw)).filter(w => transcribeArabic(w).length > 0);
  };

  const buildExam = () => {
    const lessonPool = getLessonWords();
    if (lessonPool.length === 0) return;

    const totalQuestions = Math.min(5, Math.max(3, lessonPool.length));
    const chosenTargets = shuffle(lessonPool).slice(0, totalQuestions);

    // Дополнительный пул для дистракторов, если в уроке мало слов
    const fallbackPool = lessonPool.length >= 4
      ? lessonPool
      : Array.from(new Set([...lessonPool, 'رَ', 'رِ', 'رُ', 'زَ', 'مُرْ', 'اَمَرَ', ...ALL_WORDS.slice(0, 20)]));

    const generated = chosenTargets.map((targetWord, idx) => {
      const targetTrans = transcribeArabic(targetWord);
      const distractions = shuffle(
        fallbackPool.filter(w => w !== targetWord && transcribeArabic(w) !== targetTrans)
      ).slice(0, 3);

      const allWordsOptions = shuffle([targetWord, ...distractions]);
      const mode = idx % 2; // 0 = чтение арабского слова, 1 = найти слово по транскрипции

      if (mode === 0) {
        return {
          mode: 'read',
          promptLabel: 'Как правильно читается это слово из урока?',
          targetWord,
          targetTrans,
          options: allWordsOptions.map(w => ({
            value: w,
            label: `[${transcribeArabic(w)}]`,
            subLabel: w,
            isArabic: false
          }))
        };
      } else {
        return {
          mode: 'reverse',
          promptLabel: `Найдите арабское написание для чтения [${targetTrans}]:`,
          targetWord,
          targetTrans,
          options: allWordsOptions.map(w => ({
            value: w,
            label: w,
            subLabel: `[${transcribeArabic(w)}]`,
            isArabic: true
          }))
        };
      }
    });

    setQuestions(generated);
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  useEffect(() => {
    setIsOpen(defaultOpen);
    setFinished(false);
    if (defaultOpen) {
      buildExam();
    } else {
      setQuestions([]);
    }
  }, [lesson?.id, defaultOpen]);

  const handleStartExam = () => {
    setIsOpen(true);
    buildExam();
  };

  const currentQuestion = questions[currentIdx];
  const isCurrentCorrect = selectedOption !== null && currentQuestion && selectedOption === currentQuestion.targetWord;

  const handleSelectOption = (optionValue) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionValue);

    const isCorrect = optionValue === currentQuestion.targetWord;
    if (isCorrect) {
      soundFx.playSuccess();
      setScore(s => s + 1);
      storageService.addXp(10);
    } else {
      soundFx.playError();
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      soundFx.playTap();
      const nextIndex = currentIdx + 1;
      setCurrentIdx(nextIndex);
      setSelectedOption(null);
    } else {
      setFinished(true);
      if (score >= Math.ceil(questions.length * 0.6)) {
        soundFx.playFanfare();
        if (onPassExam) onPassExam();
      } else {
        soundFx.playError();
      }
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-7 border-2 border-slate-200/90 dark:border-slate-800 border-b-4 shadow-apple-sm mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-2 border-amber-200 dark:border-amber-800/60 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Мини-экзамен на 3 звезды
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              5 вопросов по словам урока • награда +50 XP
            </p>
          </div>
        </div>

        {!isOpen && (
          <button
            onClick={handleStartExam}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-xs sm:text-sm border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] transition-all shrink-0 cursor-pointer"
          >
            Начать экзамен →
          </button>
        )}
      </div>

      {isOpen && currentQuestion && !finished && (
        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          {/* Progress Header */}
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 mb-3">
            <span>Вопрос {currentIdx + 1} из {questions.length}</span>
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 fill-current" />
              Очки: {score} / {questions.length}
            </span>
          </div>

          {/* Chunky Duolingo Progress Bar */}
          <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 mb-5 border border-slate-200/70 dark:border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-300 relative"
              style={{ width: `${Math.max(10, ((currentIdx + (selectedOption !== null ? 1 : 0)) / questions.length) * 100)}%` }}
            >
              <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/35" />
            </div>
          </div>

          {/* Question Box */}
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border-2 border-slate-200/80 dark:border-slate-700 text-center mb-5">
            <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 mb-3">
              {currentQuestion.promptLabel}
            </p>

            {currentQuestion.mode === 'read' ? (
              <span className="inline-block font-arabic text-5xl sm:text-6xl font-bold text-slate-900 dark:text-white leading-relaxed" dir="rtl">
                {currentQuestion.targetWord}
              </span>
            ) : (
              <span className="inline-block text-2xl sm:text-3xl font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                [{currentQuestion.targetTrans}]
              </span>
            )}
          </div>

          {/* Tactile 3D Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isChosen = selectedOption === opt.value;
              const isRight = opt.value === currentQuestion.targetWord;

              let btnStyle =
                'bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-950 hover:border-emerald-400 dark:hover:border-emerald-500 text-slate-900 dark:text-white active:border-b-2 active:translate-y-[2px]';
              if (selectedOption !== null) {
                if (isRight) {
                  btnStyle =
                    'bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 border-b-4 border-b-emerald-600 text-emerald-900 dark:text-emerald-200';
                } else if (isChosen) {
                  btnStyle =
                    'bg-rose-50 dark:bg-rose-950/60 border-2 border-rose-500 border-b-4 border-b-rose-600 text-rose-900 dark:text-rose-200';
                } else {
                  btnStyle =
                    'opacity-45 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(opt.value)}
                  disabled={selectedOption !== null}
                  className={`p-3.5 sm:p-4 rounded-2xl text-center flex items-center justify-between gap-3 transition-all cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <div className="flex items-center gap-3 mx-auto">
                    <span className={opt.isArabic ? 'font-arabic text-3xl sm:text-4xl font-bold leading-relaxed' : 'font-mono text-lg font-bold'}>
                      {opt.label}
                    </span>
                    {selectedOption !== null && opt.subLabel && (
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {opt.subLabel}
                      </span>
                    )}
                  </div>
                  {selectedOption !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  {selectedOption !== null && isChosen && !isRight && <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Duolingo-Style Feedback Banner */}
          {selectedOption !== null && (
            <div
              className={`mt-5 p-4 sm:p-5 rounded-2xl border-2 animate-duo-pop flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isCurrentCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/80'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700/80'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isCurrentCorrect
                      ? 'bg-emerald-500 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {isCurrentCorrect ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                </div>
                <div>
                  <div
                    className={`text-sm font-extrabold ${
                      isCurrentCorrect
                        ? 'text-emerald-800 dark:text-emerald-200'
                        : 'text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    {isCurrentCorrect ? 'Отлично! Правильно (+10 XP)' : 'Почти! Правильный ответ:'}
                  </div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5 flex items-center gap-2 flex-wrap">
                    <span className="font-arabic text-xl font-bold leading-none" dir="rtl">
                      {currentQuestion.targetWord}
                    </span>
                    <span className="font-mono">[{currentQuestion.targetTrans}]</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleNext}
                className={`w-full sm:w-auto px-6 py-3 rounded-2xl text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 border-2 border-b-4 active:border-b-2 active:translate-y-[2px] transition-all shrink-0 cursor-pointer ${
                  isCurrentCorrect
                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-500 border-b-emerald-700'
                    : 'bg-rose-500 hover:bg-rose-400 border-rose-500 border-b-rose-700'
                }`}
              >
                <span>{currentIdx + 1 < questions.length ? 'Дальше' : 'Завершить'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {isOpen && finished && (
        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 text-center space-y-2 animate-duo-pop">
          <div className="flex justify-center gap-1.5 mb-2">
            {[1, 2, 3].map(s => (
              <Star
                key={s}
                className={`w-9 h-9 ${
                  s <= (score === questions.length ? 3 : score >= 3 ? 2 : 1)
                    ? 'fill-amber-400 text-amber-500 animate-bounce'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
          <h4 className="text-xl font-black text-slate-900 dark:text-white">
            Результат: {score} из {questions.length}
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {score === questions.length
              ? 'МашаАллах! Вы заработали все 3 звезды за этот урок!'
              : score >= Math.ceil(questions.length * 0.6)
              ? 'Отличный результат! Урок успешно пройден!'
              : 'Попробуйте ещё раз, чтобы собрать все 3 звезды!'}
          </p>
          <div className="pt-3 flex justify-center">
            <button
              onClick={buildExam}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-2 border-slate-200 dark:border-slate-700 border-b-4 text-xs font-extrabold inline-flex items-center gap-1.5 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Пройти ещё раз</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
