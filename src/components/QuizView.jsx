import React, { useState, useEffect } from 'react';
import { ALPHABET_DATA } from '../data/alphabet';
import { ALL_WORDS } from '../data/book';
import { storageService } from '../services/storage';
import { transcribeArabic } from '../services/transcribe';
import { soundFx } from '../services/soundFx';
import { audioService } from '../services/audio';
import LearningGamesHub from './games/LearningGames';
import LevelProgressBar from './arcade/LevelProgressBar';
import {
  getUserKnowledgeProgress,
  getLettersForLevel,
  getWordsForLevel
} from '../data/gameLevels';
import confetti from 'canvas-confetti';
import {
  Gamepad2,
  RotateCcw,
  Sparkles,
  Timer,
  Grid,
  Heart,
  Zap,
  Trophy,
  CheckCircle2,
  XCircle,
  Layers,
  Rocket,
  Sword,
  Swords,
  Compass,
  Brain,
  Volume2
} from 'lucide-react';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function QuizView() {
  // Выбранный уровень знаний (по умолчанию определяется по прогрессу пользователя)
  const [currentLevel, setCurrentLevel] = useState(() => getUserKnowledgeProgress().currentLevel);

  // Главный переключатель: 'learn' (обучающие игры) | 'classic_hub' (викторины)
  const [activeArcade, setActiveArcade] = useState('learn');

  // Подрежимы для классических тренажёров: 'classic' | 'forms' | 'blitz' | 'pairs'
  const [gameMode, setGameMode] = useState('classic');

  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [combo, setCombo] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [blitzActive, setBlitzActive] = useState(false);

  const [pairCards, setPairCards] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const [matchedPairIds, setMatchedPairIds] = useState([]);
  const [wrongPairIds, setWrongPairIds] = useState([]);
  const [movesCount, setMovesCount] = useState(0);

  const levelLetters = getLettersForLevel(currentLevel);
  const levelWords = getWordsForLevel(currentLevel);

  const candidateWords = levelWords.length >= 6 ? levelWords : ALL_WORDS.filter(w => {
    const tr = transcribeArabic(w);
    return tr && tr.length >= 2 && w.length >= 3;
  });

  const generateFormsQuestions = () => {
    const list = [];
    const pool = levelLetters.length >= 3 ? levelLetters : ALPHABET_DATA;
    const connecting = pool.filter(l => l.connectsLeft);
    const nonConnecting = pool.filter(l => !l.connectsLeft);
    const connPool = connecting.length >= 2 ? connecting : ALPHABET_DATA.filter(l => l.connectsLeft);
    const nonConnPool = nonConnecting.length >= 1 ? nonConnecting : ALPHABET_DATA.filter(l => !l.connectsLeft);

    for (let i = 0; i < 4; i++) {
      const target = connPool[Math.floor(Math.random() * connPool.length)];
      const positions = [
        { key: 'initial', label: 'В НАЧАЛЕ слова' },
        { key: 'medial', label: 'В СЕРЕДИНЕ слова' },
        { key: 'final', label: 'В КОНЦЕ слова' }
      ];
      const pos = positions[Math.floor(Math.random() * positions.length)];
      const correctForm = target.forms[pos.key];
      const allFour = [
        target.forms.initial,
        target.forms.medial,
        target.forms.final,
        target.forms.isolated
      ];
      const options = shuffle(Array.from(new Set(allFour)));

      list.push({
        type: 'form-choice',
        prompt: `Как пишется буква «${target.name}» (${target.arabic}) ${pos.label}?`,
        displayLetter: target.arabic,
        correctAnswer: correctForm,
        options,
        isArabicOptions: true,
        explanation: `Буква «${target.name}» ${pos.label.toLowerCase()} пишется как «${correctForm}».`
      });
    }

    for (let i = 0; i < 3; i++) {
      const target = connPool[Math.floor(Math.random() * connPool.length)];
      const posMap = {
        initial: 'В начале слова',
        medial: 'В середине слова',
        final: 'В конце слова',
        isolated: 'Обособленно / отдельно'
      };
      const keys = ['initial', 'medial', 'final', 'isolated'];
      const chosenKey = keys[Math.floor(Math.random() * keys.length)];
      const displayForm = target.forms[chosenKey];

      list.push({
        type: 'form-identification',
        prompt: `В какой позиции в слове буква «${target.name}» (${target.arabic}) пишется так?`,
        displayLetter: displayForm,
        correctAnswer: posMap[chosenKey],
        options: shuffle(Object.values(posMap)),
        isArabicOptions: false,
        explanation: `Форма «${displayForm}» — это написание буквы «${target.name}» ${posMap[chosenKey].toLowerCase()}.`
      });
    }

    for (let i = 0; i < 3; i++) {
      const isNonConn = Math.random() > 0.5;
      const target = isNonConn
        ? nonConnPool[Math.floor(Math.random() * nonConnPool.length)]
        : connPool[Math.floor(Math.random() * connPool.length)];

      const correctAns = target.connectsLeft
        ? 'Соединяется в обе стороны ↔'
        : 'НЕ соединяется влево ❌ (пишется отдельно)';

      list.push({
        type: 'connection-rule',
        prompt: `Соединяется ли буква «${target.name}» (${target.arabic}) со следующей буквой влево?`,
        displayLetter: target.arabic,
        correctAnswer: correctAns,
        options: shuffle([
          'Соединяется в обе стороны ↔',
          'НЕ соединяется влево ❌ (пишется отдельно)'
        ]),
        isArabicOptions: false,
        explanation: target.connectsLeft
          ? `Буква «${target.name}» соединяется в обе стороны.`
          : `Буква «${target.name}» — одна из 6 букв (ا د ذ ر ز و), которые НЕ соединяются влево.`
      });
    }

    return shuffle(list);
  };

  const generateQuestions = (count = 10) => {
    const list = [];
    const pool = levelLetters.length >= 2 ? levelLetters : ALPHABET_DATA;

    for (let i = 0; i < 3; i++) {
      const target = pool[Math.floor(Math.random() * pool.length)];
      const samePoolDistractors = shuffle(pool.filter(l => l.id !== target.id)).slice(0, 3);
      const fallbackDistractors = samePoolDistractors.length >= 3
        ? samePoolDistractors
        : [
            ...samePoolDistractors,
            ...shuffle(ALPHABET_DATA.filter(l => l.id !== target.id && !samePoolDistractors.some(d => d.id === l.id))).slice(0, 3 - samePoolDistractors.length)
          ];
      const options = shuffle([target, ...fallbackDistractors]);

      list.push({
        type: 'letter-name',
        prompt: 'Какая это буква арабского алфавита?',
        displayLetter: target.arabic,
        correctAnswer: `${target.name} [${target.transcription}]`,
        options: options.map(o => `${o.name} [${o.transcription}]`),
        isArabicOptions: false,
        explanation: `Буква ${target.name} (${target.arabic}) — читается как [${target.transcription}].`
      });
    }

    const connectingLetters = pool.filter(l => l.connectsLeft);
    const connPool = connectingLetters.length >= 2 ? connectingLetters : ALPHABET_DATA.filter(l => l.connectsLeft);
    for (let i = 0; i < 3; i++) {
      const target = connPool[Math.floor(Math.random() * connPool.length)];
      const formTypes = ['initial', 'medial', 'final'];
      const chosenForm = formTypes[Math.floor(Math.random() * formTypes.length)];
      const formLabels = {
        initial: 'в начале слова (соединяется влево ←)',
        medial: 'в середине слова (соединяется с двух сторон ↔)',
        final: 'в конце слова (соединяется справа →)'
      };

      const distractors = shuffle(connPool.filter(l => l.id !== target.id)).slice(0, 3);
      const fallbackConn = distractors.length >= 3
        ? distractors
        : [
            ...distractors,
            ...shuffle(ALPHABET_DATA.filter(l => l.connectsLeft && l.id !== target.id && !distractors.some(d => d.id === l.id))).slice(0, 3 - distractors.length)
          ];
      const options = shuffle([target, ...fallbackConn]);

      list.push({
        type: 'form',
        prompt: `Какая буква написана ${formLabels[chosenForm]}?`,
        displayLetter: target.forms[chosenForm],
        correctAnswer: `${target.name} (${target.arabic})`,
        options: options.map(o => `${o.name} (${o.arabic})`),
        isArabicOptions: false,
        explanation: `Это форма буквы ${target.name} (${target.arabic}) ${formLabels[chosenForm]}: ${target.forms[chosenForm]}.`
      });
    }

    const wordQuestionsCount = Math.max(4, count - 6);
    for (let i = 0; i < wordQuestionsCount; i++) {
      const targetWord = candidateWords[Math.floor(Math.random() * candidateWords.length)];
      const targetTr = transcribeArabic(targetWord);

      const distractors = [];
      let safety = 0;
      while (distractors.length < 3 && safety < 50) {
        safety++;
        const w = candidateWords[Math.floor(Math.random() * candidateWords.length)];
        const tr = transcribeArabic(w);
        if (tr !== targetTr && !distractors.includes(tr)) {
          distractors.push(tr);
        }
      }

      list.push({
        type: 'word-reading',
        prompt: 'Как правильно читается это арабское слово?',
        displayWord: targetWord,
        correctAnswer: targetTr,
        options: shuffle([targetTr, ...distractors]),
        isArabicOptions: false,
        explanation: `Слово ${targetWord} читается как [${targetTr}].`
      });
    }

    return shuffle(list);
  };

  const initPairsGame = () => {
    const chosenWords = [];
    const usedTr = new Set();
    let safety = 0;
    while (chosenWords.length < 6 && safety < 100) {
      safety++;
      const w = candidateWords[Math.floor(Math.random() * candidateWords.length)];
      const tr = transcribeArabic(w);
      if (tr && !usedTr.has(tr)) {
        usedTr.add(tr);
        chosenWords.push({ word: w, tr });
      }
    }

    const deck = [];
    chosenWords.forEach((item, idx) => {
      deck.push({ id: `ar-${idx}`, pairId: idx, text: item.word, isArabic: true });
      deck.push({ id: `tr-${idx}`, pairId: idx, text: `[${item.tr}]`, isArabic: false });
    });

    setPairCards(shuffle(deck));
    setSelectedCard(null);
    setMatchedPairIds([]);
    setWrongPairIds([]);
    setMovesCount(0);
  };

  const initGameSession = (mode) => {
    setScore(0);
    setHearts(3);
    setCombo(0);
    setCurrentQuestion(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setQuizFinished(false);

    if (mode === 'classic') {
      setQuestions(generateQuestions(10));
      setBlitzActive(false);
    } else if (mode === 'forms') {
      setQuestions(generateFormsQuestions());
      setBlitzActive(false);
    } else if (mode === 'blitz') {
      setQuestions(generateQuestions(30));
      setTimeLeft(60);
      setBlitzActive(true);
    } else if (mode === 'pairs') {
      setBlitzActive(false);
      initPairsGame();
    }
  };

  useEffect(() => {
    if (activeArcade === 'classic_hub') {
      initGameSession(gameMode);
    }
  }, [gameMode, activeArcade, currentLevel]);

  useEffect(() => {
    if (activeArcade !== 'classic_hub' || gameMode !== 'blitz' || !blitzActive || quizFinished) return;
    if (timeLeft <= 0) {
      setQuizFinished(true);
      setBlitzActive(false);
      soundFx.playFanfare();
      storageService.addXp(score * 5);
      return;
    }
    const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, gameMode, blitzActive, quizFinished, activeArcade]);

  const currentQ = questions[currentQuestion];

  const handleSelectOption = (option) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);

    const isCorrect = option === currentQ.correctAnswer;

    if (isCorrect) {
      soundFx.playSuccess();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const pts = nextCombo >= 3 ? 2 : 1;
      setScore(prev => prev + pts);
      storageService.addXp(5);
    } else {
      soundFx.playError();
      setCombo(0);
      if (gameMode === 'classic' || gameMode === 'forms') {
        const nextHearts = hearts - 1;
        setHearts(nextHearts);
        if (nextHearts <= 0) {
          setTimeout(() => setQuizFinished(true), 900);
        }
      }
    }

    if (gameMode === 'blitz') {
      setTimeout(() => {
        if (currentQuestion + 1 < questions.length) {
          setCurrentQuestion(prev => prev + 1);
          setSelectedOption(null);
          setIsAnswered(false);
        } else {
          setQuizFinished(true);
          setBlitzActive(false);
        }
      }, 450);
    }
  };

  const handleNext = () => {
    if (currentQuestion + 1 < questions.length && hearts > 0) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      soundFx.playTap();
    } else {
      setQuizFinished(true);
      storageService.addXp(30);
      soundFx.playFanfare();
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const handleCardTap = (card) => {
    if (matchedPairIds.includes(card.pairId) || wrongPairIds.length > 0) return;

    if (!selectedCard) {
      soundFx.playTap();
      if (card.isArabic) audioService.speakArabic(card.text);
      setSelectedCard(card);
      return;
    }

    if (selectedCard.id === card.id) {
      setSelectedCard(null);
      return;
    }

    setMovesCount(m => m + 1);

    if (selectedCard.pairId === card.pairId) {
      soundFx.playSuccess();
      const arText = card.isArabic ? card.text : selectedCard.text;
      if (arText) audioService.speakArabic(arText);
      const nextMatched = [...matchedPairIds, card.pairId];
      setMatchedPairIds(nextMatched);
      setSelectedCard(null);
      storageService.addXp(15);

      if (nextMatched.length === 6) {
        soundFx.playFanfare();
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      }
    } else {
      soundFx.playError();
      setWrongPairIds([selectedCard.id, card.id]);
      setTimeout(() => {
        setWrongPairIds([]);
        setSelectedCard(null);
      }, 650);
    }
  };

  const ARCADE_CARDS = [
    {
      id: 'learn',
      title: 'Обучающие игры',
      genre: '8 игр: речь, соединения, звуки, точки, огласовки, таджвид',
      icon: Brain,
      badge: 'УЧЁБА'
    },
    {
      id: 'classic_hub',
      title: 'Викторины',
      genre: 'Выживание, формы букв, блиц, пары',
      icon: Layers,
      badge: 'ПРОВЕРКА'
    }
  ];

  const isSelectedCorrect = isAnswered && currentQ && selectedOption === currentQ.correctAnswer;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-28 md:pb-12 space-y-6">
      {/* 0. USER LEVEL & KNOWLEDGE PROGRESS */}
      <LevelProgressBar onLevelChanged={(lvl) => setCurrentLevel(lvl)} />

      {/* 1. UNIFIED EDITORIAL ARCADE HEADER & MODE SELECTOR */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200/90 dark:border-slate-800 shadow-apple-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-500/30 mb-2.5">
              <Gamepad2 className="w-3.5 h-3.5" />
              Тренажёр • Метод «Му&apos;аллим Сани»
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight text-slate-900 dark:text-white">
              Учитесь играя
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs font-medium">
            Задания автоматически подстраиваются под ваш уровень ({currentLevel?.shortTitle || 'Алфавит'}).
          </p>
        </div>

        {/* Tactile 3D Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ARCADE_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = activeArcade === card.id;
            return (
              <button
                key={card.id}
                onClick={() => {
                  soundFx.playTap();
                  setActiveArcade(card.id);
                }}
                className={`p-4 rounded-2xl text-left transition-all flex flex-col justify-between border active:scale-[0.98] cursor-pointer shadow-apple-xs ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-apple-sm'
                    : 'bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}>
                    {card.badge}
                  </span>
                </div>
                <div>
                  <div className="text-sm sm:text-base font-extrabold leading-tight">{card.title}</div>
                  <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-emerald-50/90' : 'text-slate-500 dark:text-slate-400'}`}>
                    {card.genre}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. ACTIVE ARCADE GAME DISPLAY */}
      {activeArcade === 'learn' && <LearningGamesHub level={currentLevel} />}

      {/* 3. CLASSIC TRAINERS HUB */}
      {activeArcade === 'classic_hub' && (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* 4 Classic Mode Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'classic', label: 'Выживание', icon: Heart, iconColor: 'text-rose-500' },
              { id: 'forms', label: 'Формы букв', icon: Layers, iconColor: 'text-teal-500' },
              { id: 'blitz', label: 'Блиц 60с', icon: Timer, iconColor: 'text-amber-500' },
              { id: 'pairs', label: 'Найди пары', icon: Grid, iconColor: 'text-violet-500' }
            ].map((m) => {
              const Icon = m.icon;
              const active = gameMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setGameMode(m.id)}
                  className={`py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all border active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'bg-emerald-600 border-emerald-700 text-white shadow-apple-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : m.iconColor}`} />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>

          {gameMode === 'pairs' ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border-2 border-slate-200/90 dark:border-slate-800 border-b-4 shadow-apple-sm">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    Соедините слово и его чтение
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Найдено пар: <strong>{matchedPairIds.length} / 6</strong> • Ходов: {movesCount}
                  </p>
                </div>
                <button
                  onClick={initPairsGame}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors active:scale-95 cursor-pointer"
                  title="Новые слова"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {matchedPairIds.length === 6 ? (
                <div className="py-8 text-center space-y-3 animate-duo-pop">
                  <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-2 animate-bounce" />
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    Все 6 пар найдены за {movesCount} ходов!
                  </h3>
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 font-extrabold">+90 XP заработано!</p>
                  <button
                    onClick={initPairsGame}
                    className="mt-4 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm inline-flex items-center gap-2 border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Сыграть ещё партию</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {pairCards.map(card => {
                    const isMatched = matchedPairIds.includes(card.pairId);
                    const isSelected = selectedCard?.id === card.id;
                    const isWrong = wrongPairIds.includes(card.id);

                    return (
                      <button
                        key={card.id}
                        onClick={() => handleCardTap(card)}
                        disabled={isMatched}
                        className={`h-20 sm:h-24 rounded-2xl border-2 border-b-4 p-2 flex items-center justify-center text-center transition-all select-none active:border-b-2 active:translate-y-[2px] cursor-pointer disabled:cursor-default ${
                          isMatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 opacity-50 scale-95'
                            : isWrong
                            ? 'bg-rose-500 text-white border-rose-500 border-b-rose-700 animate-pulse'
                            : isSelected
                            ? 'bg-amber-400 text-slate-950 border-amber-400 border-b-amber-600 scale-[1.02]'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-900 dark:text-white hover:border-emerald-400'
                        }`}
                      >
                        {isMatched ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <span
                            className={
                              card.isArabic
                                ? 'font-arabic text-2xl sm:text-3xl font-bold leading-relaxed'
                                : 'font-mono text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400'
                            }
                            dir={card.isArabic ? 'rtl' : 'ltr'}
                          >
                            {card.text}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : !quizFinished && currentQ ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border-2 border-slate-200/90 dark:border-slate-800 border-b-4 shadow-apple-sm">
              <div className="flex items-center justify-between gap-2 mb-4">
                {gameMode === 'classic' || gameMode === 'forms' ? (
                  <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/50">
                    {[1, 2, 3].map(h => (
                      <Heart
                        key={h}
                        className={`w-4 h-4 ${
                          h <= hearts ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-extrabold ${
                    timeLeft <= 10 ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                  }`}>
                    <Timer className="w-4 h-4" />
                    <span>{timeLeft} сек</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {combo >= 2 && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold flex items-center gap-1 border border-amber-200 dark:border-amber-800/60">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      Комбо x{combo}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    Счёт: {score}
                  </span>
                </div>
              </div>

              {(gameMode === 'classic' || gameMode === 'forms') && (
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 mb-5 border border-slate-200/70 dark:border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-300 rounded-full relative"
                    style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                  >
                    <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/35" />
                  </div>
                </div>
              )}

              <p className="text-slate-800 dark:text-slate-100 font-extrabold text-sm sm:text-base text-center mb-5">
                {currentQ.prompt}
              </p>

              <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border-2 border-slate-200/80 dark:border-slate-700 mb-5">
                {currentQ.displayLetter && (
                  <button
                    type="button"
                    onClick={() => audioService.playLetter(currentQ.displayLetter)}
                    className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200/90 dark:border-slate-700 border-b-4 hover:border-emerald-400 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                    title="Послушать произношение буквы"
                  >
                    <span className="font-arabic text-5xl sm:text-6xl font-bold text-emerald-600 dark:text-emerald-400" dir="rtl">
                      {currentQ.displayLetter}
                    </span>
                    <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </button>
                )}

                {currentQ.displayWord && (
                  <button
                    type="button"
                    onClick={() => audioService.speakArabic(currentQ.displayWord)}
                    className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200/90 dark:border-slate-700 border-b-4 hover:border-emerald-400 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
                    title="Послушать произношение слова"
                  >
                    <span className="font-arabic text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white leading-relaxed" dir="rtl">
                      {currentQ.displayWord}
                    </span>
                    <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = selectedOption === opt;
                  let btnClass =
                    'bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-950 text-slate-800 dark:text-slate-100 hover:border-emerald-400 active:border-b-2 active:translate-y-[2px]';

                  if (isAnswered) {
                    if (opt === currentQ.correctAnswer) {
                      btnClass =
                        'bg-emerald-50 border-2 border-emerald-500 border-b-4 border-b-emerald-600 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 font-bold';
                    } else if (isSelected && opt !== currentQ.correctAnswer) {
                      btnClass =
                        'bg-rose-50 border-2 border-rose-500 border-b-4 border-b-rose-600 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200';
                    } else {
                      btnClass =
                        'opacity-45 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(opt)}
                      disabled={isAnswered}
                      className={`p-3.5 sm:p-4 rounded-2xl text-center transition-all cursor-pointer disabled:cursor-default ${
                        currentQ.isArabicOptions
                          ? 'font-arabic text-3xl sm:text-4xl font-bold'
                          : 'font-mono text-xs sm:text-base font-bold'
                      } ${btnClass}`}
                      dir={currentQ.isArabicOptions ? 'rtl' : 'ltr'}
                    >
                      {currentQ.type === 'word-reading' ? `[${opt}]` : opt}
                    </button>
                  );
                })}
              </div>

              {/* Duolingo-style Green / Red Bottom Feedback Banner */}
              {isAnswered && (gameMode === 'classic' || gameMode === 'forms') && (
                <div
                  className={`mt-5 p-4 sm:p-5 rounded-2xl border-2 animate-duo-pop space-y-3.5 ${
                    isSelectedCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/80'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700/80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white ${
                        isSelectedCorrect ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {isSelectedCorrect ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    </div>
                    <div>
                      <div
                        className={`text-sm font-extrabold ${
                          isSelectedCorrect
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        {isSelectedCorrect ? 'Правильно! Отличная работа!' : 'Не совсем верно'}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                        {currentQ.explanation}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleNext}
                    className={`w-full py-3 rounded-2xl text-white font-extrabold text-sm border-2 border-b-4 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer ${
                      isSelectedCorrect
                        ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-500 border-b-emerald-700'
                        : 'bg-rose-500 hover:bg-rose-400 border-rose-500 border-b-rose-700'
                    }`}
                  >
                    {currentQuestion + 1 < questions.length ? 'Дальше →' : 'Показать итог'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-slate-200/90 dark:border-slate-800 border-b-4 text-center shadow-apple-sm space-y-3 animate-duo-pop">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center mb-2 border-2 border-emerald-200 dark:border-emerald-800/60">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                {hearts <= 0 ? 'Игра окончена!' : 'Отличная партия!'}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Набрано очков: <strong className="text-emerald-600 dark:text-emerald-400 text-2xl font-mono">{score}</strong>
              </p>

              <button
                onClick={() => initGameSession(gameMode)}
                className="mt-4 inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm border-2 border-emerald-500 border-b-4 border-b-emerald-700 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Играть ещё раз</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
