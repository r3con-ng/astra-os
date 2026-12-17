import { AlertTriangle, BellOff, CheckCircle2, Info, X } from 'lucide-react';
import { APP_MANIFEST_MAP } from '../../config/appRegistry';
import { relativeTime } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { useNotificationStore } from '../../core/notificationStore';
import { useUiStore } from '../../core/uiStore';
import { launchApp } from '../../core/windowStore';

function ToneIcon({ tone }: { tone: 'info' | 'success' | 'warning' }) {
  if (tone === 'success') return <CheckCircle2 size={18} className="tone-success" aria-hidden="true" />;
  if (tone === 'warning') return <AlertTriangle size={18} className="tone-warning" aria-hidden="true" />;
  return <Info size={18} className="tone-info" aria-hidden="true" />;
}

export function NotificationCenter() {
  const { t } = useI18n();
  const items = useNotificationStore((s) => s.items);
  const markRead = useNotificationStore((s) => s.markRead);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const dismiss = useNotificationStore((s) => s.dismiss);
  const clearAll = useNotificationStore((s) => s.clearAll);
  const closePanel = useUiStore((s) => s.closePanel);
  const unread = items.filter((item) => !item.read).length;
  const now = Date.now();

  const openNotificationApp = (appId?: AppNotificationApp) => {
    if (!appId) return;
    launchApp(appId, appId === 'files' ? { path: '/home/student/Documents' } : undefined);
    closePanel();
  };

  return (
    <section className="popover notif-pop" role="dialog" aria-label={t('notif.title')}>
      <div className="pop-head">
        <div className="pop-head-title">
          <h2>{t('notif.title')}</h2>
          {unread > 0 && <span className="notif-count">{unread}</span>}
        </div>
        <div className="pop-head-actions">
          <button type="button" className="link-btn" onClick={markAllRead} disabled={unread === 0}>
            {t('notif.markAll')}
          </button>
          <button type="button" className="link-btn" onClick={clearAll} disabled={items.length === 0}>
            {t('notif.clear')}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="notif-empty">
          <BellOff size={26} aria-hidden="true" />
          <p>{t('notif.empty')}</p>
        </div>
      ) : (
        <ul className="notif-list">
          {items.map((item) => {
            const app = item.appId ? APP_MANIFEST_MAP[item.appId] : null;
            return (
              <li key={item.id} className={`notif-item ${item.read ? '' : 'is-unread'}`}>
                <span className="notif-tone">
                  <ToneIcon tone={item.tone ?? 'info'} />
                </span>
                <button
                  type="button"
                  className="notif-main"
                  onClick={() => {
                    markRead(item.id);
                    openNotificationApp(item.appId);
                  }}
                >
                  <span className="notif-title">
                    {item.title}
                    {!item.read && <span className="notif-dot" aria-label="Unread" />}
                  </span>
                  <span className="notif-body">{item.body}</span>
                  <span className="notif-meta">
                    {app ? `${app.name} · ` : ''}
                    {relativeTime(item.time, now)}
                  </span>
                </button>
                <button
                  type="button"
                  className="icon-btn notif-dismiss"
                  onClick={() => dismiss(item.id)}
                  aria-label={`Dismiss notification: ${item.title}`}
                >
                  <X size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

type AppNotificationApp = keyof typeof APP_MANIFEST_MAP;
