import React, { useState, useEffect, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import LessonsView from './components/LessonsView';
import { ALL_LESSONS } from './data/book';
import { storageService } from './services/storage';

const LessonDetail = lazy(() => import('./components/LessonDetail'));
const AlphabetView = lazy(() => import('./components/AlphabetView'));
const FatihaView = lazy(() => import('./components/FatihaView'));
const QuizView = lazy(() => import('./components/QuizView'));
const DailyWorkoutModal = lazy(() => import('./components/DailyWorkoutModal'));

function ViewFallback() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-slate-400 dark:text-slate-500">
      <div className="w-9 h-9 rounded-full border-[3px] border-slate-200 dark:border-slate-800 border-t-emerald-500 animate-spin" />
      <span className="text-xs font-semibold">Загрузка раздела...</span>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('lessons'); // 'lessons' | 'alphabet' | 'trainer' | 'fatiha'
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [darkMode, setDarkMode] = useState(() => storageService.getTheme() === 'dark');
  const [progressPercent, setProgressPercent] = useState(0);
  const [isDailyWorkoutOpen, setIsDailyWorkoutOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsDailyWorkoutOpen(true);
    window.addEventListener('muallim-open-daily-workout', handleOpen);
    return () => window.removeEventListener('muallim-open-daily-workout', handleOpen);
  }, []);

  // Sync dark mode class, color-scheme meta & mobile browser theme-color
  useEffect(() => {
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (darkMode) {
      document.documentElement.classList.add('dark');
      storageService.setTheme('dark');
      if (schemeMeta) schemeMeta.setAttribute('content', 'dark');
      if (themeMeta) themeMeta.setAttribute('content', '#0C110F');
    } else {
      document.documentElement.classList.remove('dark');
      storageService.setTheme('light');
      if (schemeMeta) schemeMeta.setAttribute('content', 'light');
      if (themeMeta) themeMeta.setAttribute('content', '#F9F8F4');
    }
  }, [darkMode]);

  // Sync Arabic font scale
  useEffect(() => {
    const applyScale = (scale) => {
      document.documentElement.classList.remove('scale-arabic-115', 'scale-arabic-130', 'scale-arabic-150');
      if (scale === '115') document.documentElement.classList.add('scale-arabic-115');
      if (scale === '130') document.documentElement.classList.add('scale-arabic-130');
      if (scale === '150') document.documentElement.classList.add('scale-arabic-150');
    };
    applyScale(storageService.getArabicScale());

    const onScaleUpdate = (e) => {
      applyScale(e.detail.scale);
    };
    window.addEventListener('muallim-scale-updated', onScaleUpdate);
    return () => window.removeEventListener('muallim-scale-updated', onScaleUpdate);
  }, []);

  // Update progress calculation
  const updateProgress = () => {
    const progress = storageService.getProgress();
    const total = ALL_LESSONS.length;
    let done = 0;
    ALL_LESSONS.forEach(l => {
      if (progress.completedLessons[l.id]) done++;
    });
    setProgressPercent(total ? Math.round((done / total) * 100) : 0);
  };

  useEffect(() => {
    updateProgress();
  }, [selectedLesson, activeTab]);

  const handleSelectLesson = (lesson) => {
    setSelectedLesson(lesson);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToLessons = () => {
    setSelectedLesson(null);
    updateProgress();
  };

  // Find prev / next lesson
  const currentLessonIndex = selectedLesson
    ? ALL_LESSONS.findIndex(l => l.id === selectedLesson.id)
    : -1;
  const hasPrev = currentLessonIndex > 0;
  const hasNext = currentLessonIndex !== -1 && currentLessonIndex + 1 < ALL_LESSONS.length;

  const handlePrevLesson = () => {
    if (hasPrev) {
      setSelectedLesson(ALL_LESSONS[currentLessonIndex - 1]);
      updateProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextLesson = () => {
    if (hasNext) {
      setSelectedLesson(ALL_LESSONS[currentLessonIndex + 1]);
      updateProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F4] dark:bg-[#0C110F] transition-colors duration-200 pb-24 md:pb-0 overflow-x-hidden">
      {/* Top & Mobile Bottom Navigation */}
      <Navbar
        activeTab={selectedLesson ? 'lessons' : activeTab}
        setActiveTab={(tab) => {
          setSelectedLesson(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        progressPercent={progressPercent}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenDailyWorkout={() => setIsDailyWorkoutOpen(true)}
      />

      {/* Main Content Area with Tab-Level Code Splitting */}
      <main className="relative z-10 flex-1">
        <Suspense fallback={<ViewFallback />}>
          {selectedLesson ? (
            <LessonDetail
              lesson={selectedLesson}
              onBack={handleBackToLessons}
              onPrevLesson={handlePrevLesson}
              onNextLesson={handleNextLesson}
              hasPrev={hasPrev}
              hasNext={hasNext}
            />
          ) : (
            <>
              {activeTab === 'lessons' && (
                <LessonsView
                  onSelectLesson={handleSelectLesson}
                  onOpenArcade={() => {
                    setActiveTab('trainer');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenDailyWorkout={() => setIsDailyWorkoutOpen(true)}
                />
              )}
              {activeTab === 'alphabet' && <AlphabetView />}
              {activeTab === 'trainer' && <QuizView />}
              {activeTab === 'fatiha' && <FatihaView />}
            </>
          )}
        </Suspense>
      </main>

      {/* Daily Workout & Streak Modal */}
      {isDailyWorkoutOpen && (
        <Suspense fallback={null}>
          <DailyWorkoutModal
            isOpen={isDailyWorkoutOpen}
            onClose={() => setIsDailyWorkoutOpen(false)}
          />
        </Suspense>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#101613] py-8 text-xs text-slate-600 dark:text-slate-400">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-arabic text-base font-bold">
              م
            </div>
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Му'аллим Сани
            </span>
          </div>
          <p className="text-center sm:text-right text-slate-500 dark:text-slate-400 max-w-md pretty-copy">
            Интерактивный самоучитель арабского чтения по методике Ахмадхади Максуди — 58 уроков с озвучкой каждого слова.
          </p>
        </div>
      </footer>
    </div>
  );
}
