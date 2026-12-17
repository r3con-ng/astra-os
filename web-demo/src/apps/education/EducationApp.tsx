import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  GraduationCap,
  Layers,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/Modal';
import { cx } from '../../core/format';
import { renderMarkdown } from '../../core/markdown';
import type { AppProps, Lesson } from '../../types';
import { LESSONS, LESSON_MAP, TRACKS, passMark, trackInfo, type TrackId } from './lessons';
import { useProgressStore } from './progressStore';

type Filter = 'all' | TrackId;

export default function EducationApp({ payload }: AppProps) {
  const completed = useProgressStore((s) => s.completed);
  const scores = useProgressStore((s) => s.scores);
  const recordAttempt = useProgressStore((s) => s.recordAttempt);
  const resetProgress = useProgressStore((s) => s.resetProgress);

  const [filter, setFilter] = useState<Filter>('all');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const openLesson = (id: string) => {
    if (!LESSON_MAP[id]) return;
    setActiveId(id);
    setAnswers({});
    setChecked(false);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (payload?.lessonId && LESSON_MAP[payload.lessonId]) {
      setFilter('all');
      setActiveId(payload.lessonId);
      setAnswers({});
      setChecked(false);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  }, [payload?.lessonId, payload?.nonce]);

  const active: Lesson | null = activeId ? LESSON_MAP[activeId] ?? null : null;

  const filtered = useMemo(
    () => LESSONS.filter((lesson) => filter === 'all' || lesson.track === filter),
    [filter],
  );

  const completedCount = LESSONS.filter((lesson) => completed.includes(lesson.id)).length;
  const progressPct = Math.round((completedCount / LESSONS.length) * 100);

  const answeredCount = Object.keys(answers).length;
  const correctCount = active ? active.quiz.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0) : 0;
  const passed = active ? correctCount >= passMark(active) : false;

  const activeIndex = active ? LESSONS.findIndex((lesson) => lesson.id === active.id) : -1;
  const nextLesson = activeIndex >= 0 ? LESSONS[activeIndex + 1] ?? null : null;
  const nextUnfinished = LESSONS.find((lesson) => !completed.includes(lesson.id) && lesson.id !== activeId) ?? null;

  const checkAnswers = () => {
    if (!active) return;
    if (answeredCount < active.quiz.length) return;
    setChecked(true);
    recordAttempt(active.id, correctCount, active.quiz.length);
  };

  const retry = () => {
    setAnswers({});
    setChecked(false);
  };

  return (
    <div className="app edu-app">
      <div className="edu-layout">
        <aside className="edu-sidebar" aria-label="Lesson tracks">
          <div className="edu-side-brand">
            <span className="edu-side-icon">
              <GraduationCap size={19} aria-hidden="true" />
            </span>
            <div>
              <div className="edu-side-title">Education Hub</div>
              <div className="edu-side-sub">Learn offline, at your pace</div>
            </div>
          </div>

          <div className="edu-side-label">Tracks</div>
          <nav className="edu-tracks">
            <button
              type="button"
              className={cx('edu-track', filter === 'all' && !active && 'is-active')}
              onClick={() => {
                setFilter('all');
                setActiveId(null);
              }}
              aria-pressed={filter === 'all' && !active}
            >
              <span className="edu-track-icon edu-track-all">
                <Layers size={15} aria-hidden="true" />
              </span>
              <span className="edu-track-text">
                <span className="edu-track-name">All lessons</span>
                <span className="edu-track-sub">{completedCount} of {LESSONS.length} complete</span>
              </span>
            </button>
            {TRACKS.map((track) => {
              const trackLessons = LESSONS.filter((lesson) => lesson.track === track.id);
              const done = trackLessons.filter((lesson) => completed.includes(lesson.id)).length;
              return (
                <button
                  key={track.id}
                  type="button"
                  className={cx('edu-track', filter === track.id && !active && 'is-active')}
                  onClick={() => {
                    setFilter(track.id);
                    setActiveId(null);
                  }}
                  aria-pressed={filter === track.id && !active}
                >
                  <span className={`edu-track-icon edu-track-${track.id}`}>
                    {track.id === 'python' ? (
                      <BookOpen size={15} aria-hidden="true" />
                    ) : track.id === 'linux' ? (
                      <Sparkles size={15} aria-hidden="true" />
                    ) : (
                      <Trophy size={15} aria-hidden="true" />
                    )}
                  </span>
                  <span className="edu-track-text">
                    <span className="edu-track-name">{track.name}</span>
                    <span className="edu-track-sub">{done} of {trackLessons.length} complete</span>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="edu-progress-card">
            <div className="edu-progress-head">
              <span>Your progress</span>
              <strong>{progressPct}%</strong>
            </div>
            <div className="edu-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct} aria-label="Course progress">
              <span style={{ width: `${progressPct}%` }} />
            </div>
            <p>{completedCount} of {LESSONS.length} lessons passed. Saved in this browser only.</p>
            <button type="button" className="link-btn" onClick={() => setResetOpen(true)} disabled={completedCount === 0 && Object.keys(scores).length === 0}>
              <RotateCcw size={12} aria-hidden="true" /> Reset progress
            </button>
          </div>
        </aside>

        <div className="edu-main" ref={scrollRef}>
          {!active ? (
            <div className="edu-hub">
              <div className="edu-hub-head">
                <span className="eyebrow">
                  <GraduationCap size={13} aria-hidden="true" /> {filter === 'all' ? 'All tracks' : trackInfo(filter).name}
                </span>
                <h2>Short lessons. Real understanding.</h2>
                <p>
                  Read a bite-sized lesson, then prove it to yourself with a quick quiz. Everything works offline and your
                  progress stays on this device.
                </p>
              </div>

              <div className="edu-stats" role="group" aria-label="Learning summary">
                <div className="edu-stat">
                  <span className="edu-stat-value">{completedCount}<em>/{LESSONS.length}</em></span>
                  <span className="edu-stat-label">Lessons passed</span>
                </div>
                <div className="edu-stat">
                  <span className="edu-stat-value">{Object.keys(scores).length}</span>
                  <span className="edu-stat-label">Quizzes attempted</span>
                </div>
                <div className="edu-stat">
                  <span className="edu-stat-value">{TRACKS.length}</span>
                  <span className="edu-stat-label">Learning tracks</span>
                </div>
                <div className="edu-stat edu-stat-note">
                  <span className="edu-stat-value">
                    <Check size={15} aria-hidden="true" /> Pass mark
                  </span>
                  <span className="edu-stat-label">2 of 3 answers correct</span>
                </div>
              </div>

              <div className="edu-grid">
                {filtered.map((lesson) => {
                  const track = trackInfo(lesson.track);
                  const isDone = completed.includes(lesson.id);
                  const best = scores[lesson.id];
                  return (
                    <button key={lesson.id} type="button" className={cx('edu-card', isDone && 'is-done')} onClick={() => openLesson(lesson.id)}>
                      <span className="edu-card-top">
                        <span className={`edu-badge edu-badge-${lesson.track}`}>{track.name}</span>
                        <span className="edu-card-time">
                          <Clock3 size={12} aria-hidden="true" /> {lesson.minutes} min · {lesson.level}
                        </span>
                      </span>
                      <span className="edu-card-title">{lesson.title}</span>
                      <span className="edu-card-summary">{lesson.summary}</span>
                      <span className="edu-card-foot">
                        {isDone ? (
                          <span className="edu-status is-done">
                            <CheckCircle2 size={14} aria-hidden="true" /> Passed{typeof best === 'number' ? ` · best ${best}%` : ''}
                          </span>
                        ) : (
                          <span className="edu-status">
                            <Circle size={14} aria-hidden="true" /> Start lesson
                          </span>
                        )}
                        <span className="edu-card-go" aria-hidden="true">
                          <ArrowRight size={15} />
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="edu-lesson">
              <div className="edu-lesson-top">
                <button type="button" className="btn-soft btn-sm" onClick={() => setActiveId(null)}>
                  <ArrowLeft size={14} aria-hidden="true" /> All lessons
                </button>
                {completed.includes(active.id) && (
                  <span className="chip chip-success">
                    <CheckCircle2 size={13} aria-hidden="true" /> Completed
                    {typeof scores[active.id] === 'number' ? ` · ${scores[active.id]}%` : ''}
                  </span>
                )}
              </div>

              <div className="edu-lesson-head">
                <span className={`edu-badge edu-badge-${active.track}`}>{trackInfo(active.track).name}</span>
                <h2>{active.title}</h2>
                <p>{active.summary}</p>
                <div className="edu-lesson-meta">
                  <span><Clock3 size={13} aria-hidden="true" /> {active.minutes} min read</span>
                  <span><Layers size={13} aria-hidden="true" /> {active.level}</span>
                  <span><CheckCircle2 size={13} aria-hidden="true" /> {active.quiz.length}-question quiz</span>
                </div>
              </div>

              <article className="edu-article md-preview" dangerouslySetInnerHTML={{ __html: renderMarkdown(active.content) }} />

              <section className="edu-quiz" aria-label={`Quiz: ${active.title}`} id="edu-quiz">
                <div className="edu-quiz-head">
                  <div>
                    <span className="eyebrow">Quick check</span>
                    <h3>Quiz — {active.title}</h3>
                    <p>Pick one answer per question. You need {passMark(active)} of {active.quiz.length} correct to pass; you can retry as often as you like.</p>
                  </div>
                  {!checked && (
                    <span className="edu-quiz-progress" aria-live="polite">
                      {answeredCount}/{active.quiz.length} answered
                    </span>
                  )}
                </div>

                <ol className="edu-quiz-list">
                  {active.quiz.map((question, qIndex) => {
                    const selected = answers[qIndex];
                    const isCorrect = checked && selected === question.answer;
                    return (
                      <li key={qIndex} className={cx('edu-quiz-item', checked && (isCorrect ? 'is-correct' : 'is-wrong'))}>
                        <fieldset disabled={checked}>
                          <legend>
                            <span className="edu-q-num">{qIndex + 1}</span>
                            {question.question}
                          </legend>
                          <div className="edu-options" role="radiogroup" aria-label={`Question ${qIndex + 1}`}>
                            {question.options.map((option, oIndex) => {
                              const chosen = selected === oIndex;
                              const showCorrect = checked && oIndex === question.answer;
                              const showWrong = checked && chosen && oIndex !== question.answer;
                              return (
                                <label
                                  key={oIndex}
                                  className={cx(
                                    'edu-option',
                                    chosen && !checked && 'is-selected',
                                    showCorrect && 'is-answer',
                                    showWrong && 'is-wrong',
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name={`edu-q-${qIndex}`}
                                    checked={chosen}
                                    onChange={() => setAnswers((prev) => ({ ...prev, [qIndex]: oIndex }))}
                                  />
                                  <span className="edu-option-letter">{String.fromCharCode(65 + oIndex)}</span>
                                  <span className="edu-option-text">{option}</span>
                                  {showCorrect && <Check size={15} aria-hidden="true" />}
                                  {showWrong && <X size={15} aria-hidden="true" />}
                                </label>
                              );
                            })}
                          </div>
                          {checked && (
                            <p className={cx('edu-explain', isCorrect ? 'is-correct' : 'is-wrong')}>
                              {isCorrect ? 'Correct. ' : selected === undefined ? 'Not answered. ' : 'Not quite. '}
                              {question.explanation}
                            </p>
                          )}
                        </fieldset>
                      </li>
                    );
                  })}
                </ol>

                {checked ? (
                  <div className={cx('edu-result', passed ? 'is-pass' : 'is-retry')} role="status">
                    <div className="edu-result-icon">
                      {passed ? <Trophy size={24} aria-hidden="true" /> : <RotateCcw size={24} aria-hidden="true" />}
                    </div>
                    <div className="edu-result-text">
                      <strong>
                        {passed ? 'Lesson passed!' : 'Almost there'} — {correctCount} of {active.quiz.length} correct
                      </strong>
                      <span>
                        {passed
                          ? 'Nice work. Your progress is saved on this device. Review the explanations above, then keep going.'
                          : `You need ${passMark(active)} correct to pass. Read the explanations, then try again — mistakes are part of learning.`}
                      </span>
                    </div>
                    <div className="edu-result-actions">
                      <button type="button" className="btn-soft btn-sm" onClick={retry}>
                        <RotateCcw size={14} aria-hidden="true" /> Try again
                      </button>
                      {passed && nextLesson && (
                        <button type="button" className="btn-soft btn-sm btn-accent" onClick={() => openLesson(nextLesson.id)}>
                          Next: {nextLesson.title} <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      )}
                      {passed && !nextLesson && nextUnfinished && (
                        <button type="button" className="btn-soft btn-sm btn-accent" onClick={() => openLesson(nextUnfinished.id)}>
                          Next unfinished: {nextUnfinished.title}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="edu-quiz-actions">
                    <button type="button" className="btn-soft btn-accent" onClick={checkAnswers} disabled={answeredCount < active.quiz.length}>
                      <CheckCircle2 size={15} aria-hidden="true" /> Check answers
                    </button>
                    {answeredCount < active.quiz.length && (
                      <span className="edu-quiz-hint">Answer all {active.quiz.length} questions to check your quiz.</span>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset learning progress?"
        body="Your completed lessons and quiz scores will be cleared on this browser. Notes and files are not affected."
        confirmLabel="Reset progress"
        danger
        onConfirm={() => {
          resetProgress();
          retry();
        }}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
