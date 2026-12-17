import { useWindowStore } from '../windowStore';
import { WindowFrame } from './WindowFrame';

/**
 * Renders every window for every workspace so app state survives workspace
 * switches and minimization. Only windows in the active workspace are shown.
 */
export function WindowManager() {
  const windows = useWindowStore((s) => s.windows);
  const currentWorkspace = useWindowStore((s) => s.currentWorkspace);

  return (
    <div className="window-manager">
      {windows.map((win) => (
        <WindowFrame
          key={win.id}
          win={win}
          active={win.workspace === currentWorkspace && !win.minimized}
        />
      ))}
    </div>
  );
}
