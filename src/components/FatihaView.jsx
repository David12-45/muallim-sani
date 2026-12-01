import React, { useState } from 'react';
import { FATIHA_VERSES } from '../data/fatiha';
import { audioService } from '../services/audio';
import { Play, Pause, Info, Volume2 } from 'lucide-react';

export default function FatihaView({ embedded = false }) {
  const [playingAyah, setPlayingAyah] = useState(null);
  const [isPlayingFullSurah, setIsPlayingFullSurah] = useState(false);
  const [activeWord, setActiveWord] = useState(null);

  const handlePlayAyah = (verseNumber) => {
    if (playingAyah === verseNumber) {
      audioService.stopAll();
      setPlayingAyah(null);
      setIsPlayingFullSurah(false);
      return;
    }

    setPlayingAyah(verseNumber);
    audioService.playAyah(1, verseNumber, () => {
      setPlayingAyah(null);
    });
  };

  const handlePlayFullSurah = async () => {
    if (isPlayingFullSurah) {
      setIsPlayingFullSurah(false);
      setPlayingAyah(null);
      audioService.stopAll();
      return;
    }

    setIsPlayingFullSurah(true);

    const playNext = (index) => {
      if (index >= FATIHA_VERSES.length) {
        setIsPlayingFullSurah(false);
        setPlayingAyah(null);
        return;
      }

      const ayahNum = FATIHA_VERSES[index].verseNumber;
      setPlayingAyah(ayahNum);

      audioService.playAyah(1, ayahNum, () => {
        playNext(index + 1);
      });
    };

    playNext(0);
  };

  const handleWordClick = (word) => {
    setActiveWord(word);
    setPlayingAyah(null);
    setIsPlayingFullSurah(false);
    audioService.speakArabic(word.arabic);
  };

  return (
    <div className={embedded ? '' : 'max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 md:pb-16 space-y-8'}>
      {/* Quiet Dignified Editorial Opening */}
      {!embedded && (
        <section className="pb-7 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="heading-fluid font-extrabold text-slate-900 dark:text-white">
                Сура «Аль-Фатиха»
              </h1>
              <span className="font-arabic text-3xl sm:text-4xl text-emerald-700 dark:text-emerald-400 font-bold" dir="rtl">
                سُورَةُ الْفَاتِحَةِ
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-[60ch] pretty-copy">
              Слушайте чтение каждого аята шейхом Аль-Афаси или нажимайте на любое слово для его произношения, перевода и правила таджвида.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePlayFullSurah}
            className={`w-full md:w-auto min-h-[46px] shrink-0 inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer pressable ${
              isPlayingFullSurah
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isPlayingFullSurah ? (
              <>
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Остановить чтение</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Слушать всю суру</span>
              </>
            )}
          </button>
        </section>
      )}

      {/* Embedded Play Button */}
      {embedded && (
        <div className="mb-5 flex justify-start">
          <button
            type="button"
            onClick={handlePlayFullSurah}
            className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer pressable ${
              isPlayingFullSurah
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isPlayingFullSurah ? (
              <>
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Остановить чтение суры</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Слушать чтение всей суры (шейх Аль-Афаси)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Selected Word Details Panel */}
      {activeWord && (
        <div className="panel-enter surface-card rounded-2xl p-4 sm:p-5 border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/35 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => audioService.speakArabic(activeWord.arabic)}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 cursor-pointer pressable"
              title="Послушать слово ещё раз"
            >
              <span className="font-arabic text-3xl font-bold text-emerald-800 dark:text-emerald-200" dir="rtl">
                {activeWord.arabic}
              </span>
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {activeWord.transcription} — {activeWord.translation}
              </p>
              {activeWord.note && (
                <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-0.5 pretty-copy">
                  <strong className="font-bold">Таджвид:</strong> {activeWord.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clean Ayah Sheets */}
      <div className="space-y-4">
        {FATIHA_VERSES.map((verse) => {
          const isAyahActive = playingAyah === verse.verseNumber;

          return (
            <article
              key={verse.verseNumber}
              className={`surface-card p-5 sm:p-7 rounded-2xl transition-colors duration-150 ${
                isAyahActive
                  ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/25'
                  : ''
              }`}
            >
              {/* Verse top row */}
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center tabular-nums">
                    {verse.verseNumber}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Аят {verse.verseNumber}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayAyah(verse.verseNumber)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer pressable ${
                    isAyahActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isAyahActive ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Пауза</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Слушать аят</span>
                    </>
                  )}
                </button>
              </div>

              {/* Clickable Arabic words */}
              <div className="flex flex-wrap items-center justify-start gap-x-2 gap-y-2 py-2" dir="rtl">
                {verse.words.map((w) => {
                  const isWordActive = activeWord?.id === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleWordClick(w)}
                      className={`font-arabic text-5xl sm:text-6xl font-bold leading-[2.1] cursor-pointer px-3 py-1 rounded-xl select-none pressable ${
                        isWordActive
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      title={`Послушать: ${w.transcription} — ${w.translation}`}
                    >
                      {w.arabic}
                    </button>
                  );
                })}
                <span className="font-arabic text-2xl sm:text-3xl text-amber-600 dark:text-amber-400 select-none px-1">
                  ۝{verse.verseNumber}
                </span>
              </div>

              {/* Transcription, Translation & Tajweed note */}
              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-sm text-emerald-800 dark:text-emerald-300 font-semibold">
                  {verse.transcription}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 max-w-[65ch] pretty-copy">
                  {verse.translation}
                </p>
                <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span className="pretty-copy"><strong className="font-bold text-slate-900 dark:text-white">Таджвид:</strong> {verse.tajweedNotes}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
