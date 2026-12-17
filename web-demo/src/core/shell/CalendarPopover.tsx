import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { launchApp } from '../../core/windowStore';
import { useUiStore } from '../../core/uiStore';
import { useI18n } from '../../core/i18n';
import { useNow } from '../../core/hooks';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function CalendarPopover() {
  const { t } = useI18n();
  const closePanel = useUiStore((s) => s.closePanel);
  const today = useNow(60000);
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(view);

  const cells: Array<{ date: Date; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(year, month, i - firstWeekday + 1);
    cells.push({ date, inMonth: date.getMonth() === month });
  }

  const shift = (delta: number) => setView(new Date(year, month + delta, 1));

  return (
    <section className="popover calendar-pop" role="dialog" aria-label={`${t('panel.calendar')} — ${monthLabel}`}>
      <div className="cal-head">
        <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">
          <ChevronLeft size={17} />
        </button>
        <div className="cal-title">{monthLabel}</div>
        <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Next month">
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="cal-grid" role="group" aria-label={monthLabel}>
        {WEEKDAYS.map((day) => (
          <div key={day} className="cal-weekday" title={day} aria-hidden="true">
            {day.slice(0, 1)}
          </div>
        ))}
        {cells.map((cell, index) => {
          const isToday = sameDay(cell.date, today);
          return (
            <button
              key={index}
              type="button"
              className={`cal-day ${cell.inMonth ? '' : 'is-outside'} ${isToday ? 'is-today' : ''}`}
              onClick={() => {
                if (!cell.inMonth) setView(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
              }}
              aria-label={cell.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
              aria-current={isToday ? 'date' : undefined}
            >
              {cell.date.getDate()}
            </button>
          );
        })}
      </div>
      <div className="cal-foot">
        <div>
          <div className="cal-foot-today">{t('calendar.today')}</div>
          <div className="cal-foot-date">
            {new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(today)}
          </div>
        </div>
        <button
          type="button"
          className="btn-soft btn-sm"
          onClick={() => {
            launchApp('planner');
            closePanel();
          }}
        >
          <CalendarDays size={15} aria-hidden="true" />
          Open Planner
        </button>
      </div>
    </section>
  );
}
