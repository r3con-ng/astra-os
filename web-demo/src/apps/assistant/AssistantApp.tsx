import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BookOpen,
  Check,
  CircleHelp,
  GraduationCap,
  Lightbulb,
  LockKeyhole,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import { useSettingsStore } from '../../core/settingsStore';
import { cx } from '../../core/format';
import type { AppProps } from '../../types';
import { SCRIPTED_REPLIES, STARTER_PROMPTS, type ScriptedReply } from './script';

interface ChatMessage {
  id: number;
  role: 'user' | 'helper';
  text: string;
  source?: string;
}

let messageId = 0;
function nextId(): number {
  messageId += 1;
  return messageId;
}

function matchReply(input: string): ScriptedReply {
  const text = input.toLowerCase();
  let best: { reply: ScriptedReply; score: number } | null = null;
  for (const reply of SCRIPTED_REPLIES) {
    let score = 0;
    for (const keyword of reply.keywords) {
      if (text.includes(keyword)) score += keyword.includes(' ') ? 2 : 1;
    }
    if (score > 0 && (!best || score > best.score)) best = { reply, score };
  }
  return best?.reply ?? SCRIPTED_REPLIES.find((r) => r.id === 'fallback')!;
}

export default function AssistantApp({ payload }: AppProps) {
  const enabled = useSettingsStore((s) => s.assistantEnabled);
  const setSetting = useSettingsStore((s) => s.setSetting);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const timerRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const greeting: ChatMessage = {
    id: 0,
    role: 'helper',
    text: "Namaste! I'm the Astra study helper. I'm a small scripted guide — not a live AI — and I work fully offline. Ask me about planning revision, Python, Linux or staying safe online, or tap one of the prompts below.",
    source: 'Offline scripted helper',
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking, enabled]);

  // A payload view could pre-fill a question in a future version; keep the input usable.
  useEffect(() => {
    if (payload?.view === 'focus' && enabled) inputRef.current?.focus();
  }, [payload?.view, payload?.nonce, enabled]);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || thinking) return;
    const userMessage: ChatMessage = { id: nextId(), role: 'user', text: text.slice(0, 400) };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setThinking(true);

    const reply = matchReply(text);
    timerRef.current = window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'helper', text: reply.text, source: reply.source },
      ]);
      setThinking(false);
      timerRef.current = null;
      inputRef.current?.focus();
    }, 380);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  const clearChat = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setThinking(false);
    setMessages([]);
    inputRef.current?.focus();
  };

  if (!enabled) {
    return (
      <div className="app assistant-app assistant-gate">
        <div className="assistant-gate-card">
          <span className="assistant-gate-mark">
            <BrandMark size={42} />
          </span>
          <span className="eyebrow">
            <Sparkles size={13} aria-hidden="true" /> Assistant · opt-in
          </span>
          <h2>An offline study helper, only if you want it.</h2>
          <p>
            The Astra Assistant is a small <strong>scripted guide</strong> that runs entirely inside this page. It is
            off by default, stores nothing on a server and never sends your questions anywhere.
          </p>
          <ul className="assistant-gate-list">
            <li>
              <span><WifiOff size={15} aria-hidden="true" /></span>
              <div>
                <strong>No network, no model</strong>
                Replies come from a fixed local script. It is not a live AI, chatbot service or cloud assistant.
              </div>
            </li>
            <li>
              <span><LockKeyhole size={15} aria-hidden="true" /></span>
              <div>
                <strong>Chat stays in this window</strong>
                Messages are kept in memory for this session only and disappear when you close the app.
              </div>
            </li>
            <li>
              <span><Check size={15} aria-hidden="true" /></span>
              <div>
                <strong>Switch it off any time</strong>
                You can disable the helper again from here or in Settings → Privacy &amp; data.
              </div>
            </li>
          </ul>
          <div className="assistant-gate-actions">
            <button type="button" className="btn-soft btn-accent" onClick={() => setSetting('assistantEnabled', true)}>
              <Sparkles size={15} aria-hidden="true" /> Enable offline helper
            </button>
            <span className="assistant-gate-note">You can turn it off whenever you like.</span>
          </div>
        </div>
      </div>
    );
  }

  const thread: ChatMessage[] = messages.length === 0 ? [greeting] : messages;

  return (
    <div className="app assistant-app">
      <div className="assistant-head">
        <div className="assistant-head-id">
          <span className="assistant-avatar">
            <Sparkles size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>Study helper</strong>
            <span className="assistant-head-status">
              <i aria-hidden="true" /> Offline scripted helper · not a live AI
            </span>
          </div>
        </div>
        <div className="assistant-head-actions">
          <button
            type="button"
            className="icon-text-btn"
            onClick={clearChat}
            disabled={messages.length === 0 && !thinking}
            title="Clear conversation"
          >
            <Trash2 size={14} aria-hidden="true" /> <span>Clear</span>
          </button>
          <button
            type="button"
            className="icon-text-btn"
            onClick={() => setSetting('assistantEnabled', false)}
            title="Disable the offline helper"
          >
            <span>Turn off</span>
          </button>
        </div>
      </div>

      <div className="assistant-notice" role="note">
        <ShieldCheck size={14} aria-hidden="true" />
        <span>
          Scripted, local responses only. Nothing you type leaves this browser, and this helper cannot see your files.
        </span>
      </div>

      <div ref={listRef} className="assistant-thread" role="log" aria-live="polite" aria-label="Conversation">
        {thread.map((message) => (
          <div key={message.id} className={cx('assistant-msg', `is-${message.role}`)}>
            {message.role === 'helper' && (
              <span className="assistant-msg-avatar" aria-hidden="true">
                <Sparkles size={14} />
              </span>
            )}
            <div className="assistant-bubble">
              <p>{message.text}</p>
              {message.source && <span className="assistant-msg-source">{message.source}</span>}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="assistant-msg is-helper">
            <span className="assistant-msg-avatar" aria-hidden="true">
              <Sparkles size={14} />
            </span>
            <div className="assistant-bubble is-typing" role="status" aria-label="Helper is choosing a reply">
              <span className="assistant-typing-dot" />
              <span className="assistant-typing-dot" />
              <span className="assistant-typing-dot" />
            </div>
          </div>
        )}
      </div>

      <div className="assistant-prompts" role="group" aria-label="Suggested prompts">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="assistant-prompt"
            onClick={() => send(prompt)}
            disabled={thinking}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form className="assistant-composer" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="assistant-input">
          Ask the offline study helper
        </label>
        <input
          id="assistant-input"
          ref={inputRef}
          className="assistant-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about revision, Python, Linux or online safety…"
          autoComplete="off"
          maxLength={400}
          disabled={thinking}
        />
        <button type="submit" className="btn-soft btn-accent assistant-send" disabled={!input.trim() || thinking}>
          <Send size={15} aria-hidden="true" /> Send
        </button>
      </form>
      <p className="assistant-foot">
        <CircleHelp size={12} aria-hidden="true" /> Keyword-based script · {SCRIPTED_REPLIES.length - 1} topics · works
        without internet
      </p>

      {/* Topic icons kept as a quiet visual legend for the kinds of help available */}
      <div className="assistant-topics" aria-hidden="true">
        <span><GraduationCap size={12} /> revision</span>
        <span><BookOpen size={12} /> python</span>
        <span><Lightbulb size={12} /> linux</span>
      </div>
    </div>
  );
}
