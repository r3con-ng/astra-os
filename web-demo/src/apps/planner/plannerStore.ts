import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isoDate, uid } from '../../core/format';
import type { PlannerTask } from '../../types';

export type TaskPriority = PlannerTask['priority'];

export function dayOffsetIso(offsetDays: number, from: Date = new Date()): string {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offsetDays);
  return isoDate(date);
}

function seedTasks(): PlannerTask[] {
  const now = Date.now();
  const make = (
    offset: number,
    title: string,
    subject: string,
    priority: TaskPriority,
    done = false,
  ): PlannerTask => ({
    id: `task-${offset}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    title,
    subject,
    due: dayOffsetIso(offset),
    priority,
    done,
    createdAt: now - (offset + 2) * 60000,
  });
  return [
    make(0, 'Revise Python conditionals and loops', 'Computer Science', 'high'),
    make(0, 'Read the cyber safety notes', 'Digital Life', 'medium'),
    make(1, 'Physics numericals worksheet', 'Physics', 'medium'),
    make(3, 'Practise Linux commands in Terminal', 'Computer Science', 'medium'),
    make(5, 'Draft digital literacy presentation', 'English', 'low'),
    make(-1, 'Return library books', 'General', 'low'),
    make(-2, 'Submit maths assignment', 'Mathematics', 'high', true),
  ];
}

interface PlannerStore {
  tasks: PlannerTask[];
  addTask: (input: { title: string; subject: string; due: string; priority: TaskPriority }) => PlannerTask;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  resetTasks: () => void;
}

export const usePlannerStore = create<PlannerStore>()(
  persist(
    (set) => ({
      tasks: seedTasks(),
      addTask: (input) => {
        const task: PlannerTask = {
          id: uid('task'),
          title: input.title.trim().slice(0, 140),
          subject: input.subject.trim().slice(0, 40) || 'General',
          due: input.due,
          priority: input.priority,
          done: false,
          createdAt: Date.now(),
        };
        set((state) => ({ tasks: [task, ...state.tasks] }));
        return task;
      },
      toggleTask: (id) =>
        set((state) => ({ tasks: state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)) })),
      removeTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
      resetTasks: () => set({ tasks: seedTasks() }),
    }),
    {
      name: 'astra-planner-v1',
      version: 1,
      partialize: (state) => ({ tasks: state.tasks }),
    },
  ),
);
