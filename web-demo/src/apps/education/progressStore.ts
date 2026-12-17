import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ProgressStore {
  /** Lesson ids whose quiz has been passed at least once. */
  completed: string[];
  /** Best quiz score per lesson as a percentage (0–100). */
  scores: Record<string, number>;
  recordAttempt: (lessonId: string, correct: number, total: number) => void;
  resetProgress: () => void;
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set) => ({
      completed: [],
      scores: {},
      recordAttempt: (lessonId, correct, total) => {
        const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
        set((state) => {
          const best = Math.max(state.scores[lessonId] ?? 0, pct);
          const passed = correct >= Math.ceil((total * 2) / 3);
          return {
            scores: { ...state.scores, [lessonId]: best },
            completed: passed && !state.completed.includes(lessonId) ? [...state.completed, lessonId] : state.completed,
          };
        });
      },
      resetProgress: () => set({ completed: [], scores: {} }),
    }),
    {
      name: 'astra-learning-v1',
      version: 1,
      partialize: (state) => ({ completed: state.completed, scores: state.scores }),
    },
  ),
);
