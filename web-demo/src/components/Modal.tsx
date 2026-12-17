import { useEffect, useId, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ACCENTS } from '../config/wallpapers';
import { useSettingsStore } from '../core/settingsStore';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Hide the default header when the body renders a fully custom dialog. */
  bare?: boolean;
}

/**
 * Accessible modal used inside app windows. Rendered through a portal so it is
 * never clipped by window bounds. Closes on Escape or backdrop click.
 */
export function Modal({ open, title, description, onClose, children, footer, size = 'md', bare }: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const theme = useSettingsStore((s) => s.theme);
  const accent = useSettingsStore((s) => s.accent);
  const accentDef = ACCENTS[accent];

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const focusTarget =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector<HTMLElement>('input, textarea, select, button:not(.modal-close)') ??
      panel;
    focusTarget?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
      if (event.key === 'Tab' && panel) {
        const focusable = Array.from(
          panel.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      previousFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      data-theme={theme}
      style={
        {
          '--accent': accentDef.color,
          '--accent-rgb': accentDef.soft,
        } as CSSProperties
      }
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`modal-panel modal-${size} ${bare ? 'is-bare' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
      >
        {!bare && (
          <header className="modal-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p id={descId}>{description}</p>}
            </div>
            <button type="button" className="modal-close icon-btn" onClick={onClose} aria-label="Close dialog">
              <X size={17} />
            </button>
          </header>
        )}
        {bare && (
          <>
            <h2 id={titleId} className="sr-only">
              {title}
            </h2>
            {description && (
              <p id={descId} className="sr-only">
                {description}
              </p>
            )}
          </>
        )}
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-soft" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? 'btn-soft btn-danger' : 'btn-soft btn-accent'}
            data-autofocus
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="modal-text">{body}</p>
    </Modal>
  );
}

interface PromptDialogProps {
  open: boolean;
  title: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  submit: (value: string) => void;
  onClose: () => void;
}

export function PromptDialog({
  open,
  title,
  label,
  initialValue = '',
  placeholder,
  confirmLabel = 'Save',
  submit,
  onClose,
}: PromptDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const formId = useId();

  useEffect(() => {
    if (!open) return;
    const input = inputRef.current;
    if (!input) return;
    const timer = window.setTimeout(() => {
      // Do not steal the caret if editing has already begun.
      if (input.value !== initialValue) {
        if (document.activeElement !== input) input.focus({ preventScroll: true });
        return;
      }
      input.focus({ preventScroll: true });
      const dot = initialValue.lastIndexOf('.');
      if (dot > 0) input.setSelectionRange(0, dot);
      else input.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, initialValue]);

  return (
    <Modal open={open} title={title} onClose={onClose} size="sm">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = inputRef.current?.value.trim() ?? '';
          if (!value) return;
          submit(value);
          onClose();
        }}
      >
        <label className="field-label" htmlFor={`${formId}-input`}>
          {label}
        </label>
        <input
          ref={inputRef}
          id={`${formId}-input`}
          className="input"
          defaultValue={initialValue}
          placeholder={placeholder}
          maxLength={120}
          autoComplete="off"
          spellCheck={false}
        />
        <div className="modal-inline-actions">
          <button type="button" className="btn-soft" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-soft btn-accent">
            {confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
