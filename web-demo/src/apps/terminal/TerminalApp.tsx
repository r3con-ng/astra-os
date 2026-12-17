import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Eraser, ShieldCheck, SquareTerminal } from 'lucide-react';
import { cx } from '../../core/format';
import { useFilesStore } from '../../core/filesStore';
import { compactHome } from '../../core/paths';
import { buildPath } from '../../core/vfsUtils';
import type { AppProps } from '../../types';
import { executeCommand, startingFolderFor, type OutLine, completeInput } from './interpreter';

interface Entry {
  id: number;
  kind: 'command' | 'output';
  prompt?: string;
  text?: string;
  lines?: OutLine[];
}

let entryCounter = 0;
function nextEntryId(): number {
  entryCounter += 1;
  return entryCounter;
}

const BANNER: OutLine[] = [
  { text: 'Astra Terminal — safe learning sandbox', tone: 'accent' },
  { text: 'This is not a real shell. Commands only work on the virtual demo workspace.', tone: 'muted' },
  { text: 'Type “help” to see the allowed commands, or “astrafetch” for a summary.', tone: 'muted' },
  { text: '', tone: 'out' },
];

export default function TerminalApp({ payload }: AppProps) {
  const nodes = useFilesStore((s) => s.nodes);
  const [cwd, setCwd] = useState<string>(() => startingFolderFor(payload?.path));
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: nextEntryId(), kind: 'output', lines: BANNER }]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const promptPath = compactHome(buildPath(nodes, cwd) || '/');

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [entries]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // "Open Terminal here" payloads from Files or the desktop.
  useEffect(() => {
    if (!payload?.path) return;
    const folder = startingFolderFor(payload.path);
    setCwd(folder);
    const label = compactHome(buildPath(useFilesStore.getState().nodes, folder) || '~');
    setEntries((prev) => [
      ...prev,
      { id: nextEntryId(), kind: 'output', lines: [{ text: `Now in ${label}`, tone: 'muted' }] },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.nonce]);

  // If the cwd folder is removed (e.g. demo files reset), fall back home.
  useEffect(() => {
    const node = nodes[cwd];
    if (!node || node.kind !== 'folder' || node.trashedAt !== null) {
      setCwd('student');
    }
  }, [nodes, cwd]);

  const run = async (raw: string) => {
    const command = raw.trim();
    const promptLabel = `student@astra:${promptPath}$`;
    if (!command) {
      setEntries((prev) => [...prev, { id: nextEntryId(), kind: 'command', prompt: promptLabel, text: '' }]);
      return;
    }
    setHistory((prev) => [...prev, command]);
    setHistoryIndex(null);
    setInput('');
    setBusy(true);
    setEntries((prev) => [...prev, { id: nextEntryId(), kind: 'command', prompt: promptLabel, text: command }]);

    try {
      // Let the store finish loading if a command was typed very quickly.
      if (!useFilesStore.getState().ready) await useFilesStore.getState().init();
      const result = await executeCommand(command, cwd, [...history, command]);
      if (result.clear) {
        setEntries([{ id: nextEntryId(), kind: 'output', lines: BANNER }]);
      } else if (result.lines.length > 0) {
        setEntries((prev) => [...prev, { id: nextEntryId(), kind: 'output', lines: result.lines }]);
      }
      if (result.cwd) setCwd(result.cwd);
    } catch (error) {
      setEntries((prev) => [
        ...prev,
        {
          id: nextEntryId(),
          kind: 'output',
          lines: [{ text: error instanceof Error ? error.message : 'The command could not run.', tone: 'err' }],
        },
      ]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      });
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    void run(input);
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      if (busy) return;
      setInput((current) => completeInput(current, cwd));
      setHistoryIndex(null);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      const nextIndex = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(history[nextIndex] ?? '');
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex === null) return;
      if (historyIndex >= history.length - 1) {
        setHistoryIndex(null);
        setInput('');
      } else {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex] ?? '');
      }
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      setEntries([{ id: nextEntryId(), kind: 'output', lines: BANNER }]);
    }
  };

  const clearScreen = () => {
    setEntries([{ id: nextEntryId(), kind: 'output', lines: BANNER }]);
    inputRef.current?.focus();
  };

  return (
    <div className="app terminal-app" onClick={() => inputRef.current?.focus()}>
      <div className="app-toolbar terminal-toolbar">
        <span className="terminal-title">
          <SquareTerminal size={15} aria-hidden="true" /> student@astra · {promptPath}
        </span>
        <span className="terminal-badge" title="No real shell, eval or host access">
          <ShieldCheck size={13} aria-hidden="true" /> Allowlisted sandbox
        </span>
        <button type="button" className="icon-text-btn" onClick={clearScreen} title="Clear terminal">
          <Eraser size={14} aria-hidden="true" /> <span>Clear</span>
        </button>
      </div>

      <div ref={scrollRef} className="terminal-scroll" role="log" aria-live="polite" aria-label="Terminal output">
        {entries.map((entry) =>
          entry.kind === 'command' ? (
            <div key={entry.id} className="term-line term-command">
              <span className="term-prompt">{entry.prompt}</span> <span className="term-input-echo">{entry.text}</span>
            </div>
          ) : (
            <div key={entry.id} className="term-output">
              {entry.lines?.map((line, index) =>
                line.text === '' ? (
                  <div key={index} className="term-blank" aria-hidden="true" />
                ) : (
                  <div key={index} className={cx('term-line', `term-${line.tone ?? 'out'}`)}>
                    {line.text}
                  </div>
                ),
              )}
            </div>
          ),
        )}
        {busy && <div className="term-line term-muted">…</div>}
        <div ref={endRef} />
      </div>

      <form className="terminal-form" onSubmit={onSubmit}>
        <label className="term-prompt term-form-prompt" htmlFor="term-input">
          student@astra:{promptPath}$
        </label>
        <input
          id="term-input"
          ref={inputRef}
          className="term-input"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setHistoryIndex(null);
          }}
          onKeyDown={onInputKeyDown}
          placeholder="Type a command — try help"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Terminal command input"
          disabled={busy}
        />
      </form>
    </div>
  );
}
