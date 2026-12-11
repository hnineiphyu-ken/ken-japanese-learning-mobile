import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  loadBookmarks,
  saveBookmarks,
  loadCompletedLessons,
  saveCompletedLessons,
  loadQuizHistory,
  saveQuizHistory,
  makeWordKey,
  QuizHistoryEntry,
} from '../utils/storage';

interface StudyContextValue {
  loaded: boolean;
  bookmarks: string[];
  isBookmarked: (jp: string, rd?: string) => boolean;
  toggleBookmark: (jp: string, rd?: string) => void;
  completedLessons: number[];
  isLessonCompleted: (lessonNum: number) => boolean;
  toggleLessonCompleted: (lessonNum: number) => void;
  quizHistory: QuizHistoryEntry[];
  recordQuizResult: (entry: Omit<QuizHistoryEntry, 'id' | 'date'>) => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizHistoryEntry[]>([]);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadBookmarks(), loadCompletedLessons(), loadQuizHistory()]).then(
      ([bm, cl, qh]) => {
        if (!mounted) return;
        setBookmarks(bm);
        setCompletedLessons(cl);
        setQuizHistory(qh);
        setLoaded(true);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  const isBookmarked = useCallback(
    (jp: string, rd?: string) => bookmarks.includes(makeWordKey(jp, rd)),
    [bookmarks]
  );

  const toggleBookmark = useCallback((jp: string, rd?: string) => {
    const key = makeWordKey(jp, rd);
    setBookmarks((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [key, ...prev];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const isLessonCompleted = useCallback(
    (lessonNum: number) => completedLessons.includes(lessonNum),
    [completedLessons]
  );

  const toggleLessonCompleted = useCallback((lessonNum: number) => {
    setCompletedLessons((prev) => {
      const next = prev.includes(lessonNum)
        ? prev.filter((n) => n !== lessonNum)
        : [...prev, lessonNum].sort((a, b) => a - b);
      saveCompletedLessons(next);
      return next;
    });
  }, []);

  const recordQuizResult = useCallback(
    (entry: Omit<QuizHistoryEntry, 'id' | 'date'>) => {
      const full: QuizHistoryEntry = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toISOString(),
      };
      setQuizHistory((prev) => {
        const next = [full, ...prev].slice(0, 20);
        saveQuizHistory(next);
        return next;
      });
    },
    []
  );

  return (
    <StudyContext.Provider
      value={{
        loaded,
        bookmarks,
        isBookmarked,
        toggleBookmark,
        completedLessons,
        isLessonCompleted,
        toggleLessonCompleted,
        quizHistory,
        recordQuizResult,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
