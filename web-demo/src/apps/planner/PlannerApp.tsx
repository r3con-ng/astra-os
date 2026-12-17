import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Clock3,
  ListChecks,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/Modal';
import { cx, dueLabel, friendlyDate, isoDate } from '../../core/format';
import { useUiStore } from '../../core/uiStore';
import type { AppProps, PlannerTask } from '../../types';
import { usePlannerStore, type TaskPriority } from './plannerStore';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

type Filter = 'all' | 'today' | 'upcoming' | 'done' | 'date';

const FILTER_LABELS: Array<{ id: Exclude<Filter, 'date'>; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'done', label: 'Done' },
];

function compareTasks(a: PlannerTask, b: PlannerTask): number {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.due !== b.due) return a.due < b.due ? -1 : 1;
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
}

export default function PlannerApp(_props: AppProps) {
  const tasks = usePlannerStore((s) => s.tasks);
  const addTask = usePlannerStore((s) => s.addTask);
  const toggleTask = usePlannerStore((s) => s.toggleTask);
  const removeTask = usePlannerStore((s) => s.removeTask);
  const resetTasks = usePlannerStore((s) => s.resetTasks);
  const pushToast = useUiStore((s) => s.pushToast);

  const today = useMemo(() => isoDate(new Date()), []);
  const [monthView, setMonthView] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [filter, setFilter] = useState<Filter>('all');
  const [resetOpen, setResetOpen] = useState(false);

  // Quick-add form
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [due, setDue] = useState(today);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [formError, setFormError] = useState<string | null>(null);

  // Keep the due date sensible when the selected calendar day changes.
  useEffect(() => {
    setDue((current) => (current < today ? today : current));
  }, [today]);

  const year = monthView.getFullYear();
  const month = monthView.getMonth();
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(monthView);
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells = useMemo(() => {
    const list: Array<{ date: Date; iso: string; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i += 1) {
      const date = new Date(year, month, i - firstWeekday + 1);
      list.push({ date, iso: isoDate(date), inMonth: date.getMonth() === month });
    }
    return list;
  }, [year, month, firstWeekday]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, PlannerTask[]>();
    for (const task of tasks) {
      const list = map.get(task.due) ?? [];
      list.push(task);
      map.set(task.due, list);
    }
    return map;
  }, [tasks]);

  const openCount = tasks.filter((task) => !task.done).length;
  const doneCount = tasks.length - openCount;
  const dueToday = tasks.filter((task) => !task.done && task.due === today).length;
  const overdue = tasks.filter((task) => !task.done && task.due < today).length;

  const counts: Record<Filter, number> = {
    all: tasks.length,
    today: tasks.filter((task) => !task.done && task.due === today).length,
    upcoming: tasks.filter((task) => !task.done && task.due > today).length,
    done: doneCount,
    date: tasksByDate.get(selectedDate)?.length ?? 0,
  };

  const filtered = useMemo(() => {
    let list: PlannerTask[];
    if (filter === 'all') list = tasks;
    else if (filter === 'today') list = tasks.filter((task) => !task.done && task.due === today);
    else if (filter === 'upcoming') list = tasks.filter((task) => !task.done && task.due > today);
    else if (filter === 'done') list = tasks.filter((task) => task.done);
    else list = tasks.filter((task) => task.due === selectedDate);
    return [...list].sort(compareTasks);
  }, [tasks, filter, today, selectedDate]);

  const shiftMonth = (delta: number) => setMonthView(new Date(year, month + delta, 1));

  const goToday = () => {
    const now = new Date();
    setMonthView(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(today);
    setFilter('today');
  };

  const submitTask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Give the task a short title first.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) {
      setFormError('Choose a due date.');
      return;
    }
    const task = addTask({ title: trimmed, subject: subject.trim() || 'General', due, priority });
    setTitle('');
    setSubject('');
    setFormError(null);
    pushToast({ title: 'Task added', body: `“${task.title}” is due ${dueLabel(task.due).label.toLowerCase()}.`, tone: 'success' });
  };

  const calendarTitle = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    (() => {
      const [y, m, d] = selectedDate.split('-').map(Number);
      return new Date(y, (m ?? 1) - 1, d ?? 1);
    })(),
  );

  return (
    <div className="app planner-app">
      <div className="app-toolbar planner-topbar">
        <span className="planner-brand">
          <CalendarDays size={16} aria-hidden="true" /> Planner
        </span>
        <div className="planner-month-nav">
          <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span className="planner-month-label" aria-live="polite">{monthLabel}</span>
          <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
        <button type="button" className="btn-soft btn-sm" onClick={goToday}>
          Today
        </button>
        <span className="planner-top-note">
          Saved locally in this browser · {openCount} open task{openCount === 1 ? '' : 's'}
        </span>
      </div>

      <div className="planner-body">
        <aside className="planner-side" aria-label="Calendar and add task">
          <section className="planner-cal" aria-label={`${monthLabel} calendar`}>
            <div className="planner-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day, index) => (
                <span key={index}>{day}</span>
              ))}
            </div>
            <div className="planner-grid" role="group" aria-label={monthLabel}>
              {cells.map((cell) => {
                const dayTasks = tasksByDate.get(cell.iso) ?? [];
                const open = dayTasks.filter((task) => !task.done).length;
                const allDone = dayTasks.length > 0 && open === 0;
                const isToday = cell.iso === today;
                const isSelected = cell.iso === selectedDate;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={cx(
                      'planner-day',
                      !cell.inMonth && 'is-outside',
                      isToday && 'is-today',
                      isSelected && 'is-selected',
                    )}
                    onClick={() => {
                      setSelectedDate(cell.iso);
                      setFilter('date');
                      if (!cell.inMonth) setMonthView(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
                    }}
                    aria-label={`${cell.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}${dayTasks.length ? `, ${dayTasks.length} task${dayTasks.length === 1 ? '' : 's'}` : ''}`}
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    <span className="planner-day-num">{cell.date.getDate()}</span>
                    {dayTasks.length > 0 && (
                      <span className={cx('planner-dots', allDone && 'is-done')} aria-hidden="true">
                        {dayTasks.slice(0, 3).map((task) => (
                          <span key={task.id} className={cx('planner-dot', `is-${task.priority}`, task.done && 'is-done')} />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="planner-cal-foot">
              <span><i className="planner-key is-high" aria-hidden="true" /> High</span>
              <span><i className="planner-key is-medium" aria-hidden="true" /> Medium</span>
              <span><i className="planner-key is-low" aria-hidden="true" /> Low</span>
            </div>
          </section>

          <form className="planner-form" onSubmit={submitTask} aria-label="Add a task">
            <h3>
              <CirclePlus size={15} aria-hidden="true" /> Add a task
            </h3>
            <label className="field-label" htmlFor="plan-title">Task</label>
            <input
              id="plan-title"
              className="input"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Revise photosynthesis notes"
              maxLength={140}
              autoComplete="off"
            />
            <div className="planner-form-row">
              <div>
                <label className="field-label" htmlFor="plan-subject">Subject</label>
                <input
                  id="plan-subject"
                  className="input"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="General"
                  maxLength={40}
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="plan-due">Due</label>
                <input id="plan-due" className="input" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
              </div>
            </div>
            <div className="planner-form-row planner-form-row-end">
              <div>
                <label className="field-label" htmlFor="plan-priority">Priority</label>
                <select
                  id="plan-priority"
                  className="input"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as TaskPriority)}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <button type="submit" className="btn-soft btn-accent planner-add-btn">
                <CirclePlus size={15} aria-hidden="true" /> Add task
              </button>
            </div>
            {formError && (
              <p className="planner-form-error" role="alert">{formError}</p>
            )}
          </form>
        </aside>

        <section className="planner-tasks" aria-label="Tasks">
          <div className="planner-stats">
            <div className="planner-stat">
              <span className="planner-stat-value">{openCount}</span>
              <span className="planner-stat-label">Open</span>
            </div>
            <div className={cx('planner-stat', dueToday > 0 && 'is-today')}>
              <span className="planner-stat-value">{dueToday}</span>
              <span className="planner-stat-label">Due today</span>
            </div>
            <div className={cx('planner-stat', overdue > 0 && 'is-overdue')}>
              <span className="planner-stat-value">{overdue}</span>
              <span className="planner-stat-label">Overdue</span>
            </div>
            <div className="planner-stat">
              <span className="planner-stat-value">{doneCount}</span>
              <span className="planner-stat-label">Done</span>
            </div>
          </div>

          <div className="planner-filter-row">
            <div className="planner-filters" role="group" aria-label="Filter tasks">
              {FILTER_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx('planner-filter', filter === item.id && 'is-active')}
                  onClick={() => setFilter(item.id)}
                  aria-pressed={filter === item.id}
                >
                  {item.label} <span>{counts[item.id]}</span>
                </button>
              ))}
              {filter === 'date' && (
                <button type="button" className="planner-filter is-active" onClick={() => setFilter('all')} title="Back to all tasks">
                  {friendlyDate(selectedDate)} <span>{counts.date}</span> ×
                </button>
              )}
            </div>
            <button type="button" className="link-btn" onClick={() => setResetOpen(true)}>
              <RotateCcw size={12} aria-hidden="true" /> Reset sample tasks
            </button>
          </div>

          {filter === 'date' && (
            <p className="planner-day-note">
              <Clock3 size={13} aria-hidden="true" /> Showing tasks due on {calendarTitle}
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="planner-empty">
              <span className="planner-empty-icon">
                {filter === 'done' ? <Check size={26} aria-hidden="true" /> : <ListChecks size={26} aria-hidden="true" />}
              </span>
              <h3>{filter === 'done' ? 'Nothing finished yet' : filter === 'today' ? 'No tasks due today' : filter === 'date' ? 'A clear day' : 'No tasks here'}</h3>
              <p>
                {filter === 'today' || filter === 'date'
                  ? 'Enjoy the breathing room, or add something small using the form.'
                  : 'Add a task on the left and it will appear here.'}
              </p>
              {filter !== 'all' && (
                <button type="button" className="btn-soft btn-sm" onClick={() => setFilter('all')}>
                  Show all tasks
                </button>
              )}
            </div>
          ) : (
            <ul className="planner-list">
              {filtered.map((task) => {
                const dueInfo = dueLabel(task.due);
                return (
                  <li key={task.id} className={cx('planner-task', task.done && 'is-done', !task.done && dueInfo.tone === 'overdue' && 'is-overdue')}>
                    <button
                      type="button"
                      className={cx('planner-check', task.done && 'is-checked')}
                      onClick={() => toggleTask(task.id)}
                      aria-label={task.done ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
                      aria-pressed={task.done}
                    >
                      {task.done && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                    </button>
                    <div className="planner-task-main">
                      <span className="planner-task-title">{task.title}</span>
                      <span className="planner-task-meta">
                        <span className="planner-subject">{task.subject}</span>
                        <span className={cx('planner-due', `is-${dueInfo.tone}`)}>
                          <Clock3 size={11} aria-hidden="true" /> {task.done ? `Due ${friendlyDate(task.due)}` : dueInfo.label}
                        </span>
                        <span className={cx('planner-priority', `is-${task.priority}`)}>{task.priority}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger planner-del"
                      onClick={() => removeTask(task.id)}
                      aria-label={`Delete task “${task.title}”`}
                      title="Delete task"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset sample tasks?"
        body="Your own tasks will be removed and the original sample study tasks will be restored."
        confirmLabel="Reset tasks"
        danger
        onConfirm={() => {
          resetTasks();
          setFilter('all');
          pushToast({ title: 'Sample tasks restored', tone: 'info' });
        }}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
