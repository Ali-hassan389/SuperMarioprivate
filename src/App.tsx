import { useCallback, useEffect, useRef, useState } from 'react';
import { ScreenHeight, ScreenWidth } from './engine/constants';
import { SuperMarioEngine } from './engine/gameEngine';

// Authentic DOSBox 18.2 Hz BIOS tick speed (no overspeed)
const DOSBOX_FPS = 18.2;
const STEP_MS = 1000 / DOSBOX_FPS;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SuperMarioEngine | null>(null);
  const [muted, setMuted] = useState(false);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const imageData = ctx.createImageData(ScreenWidth, ScreenHeight);
    const engine = new SuperMarioEngine((isMuted) => setMuted(isMuted));
    engineRef.current = engine;

    // Initial render
    engine.fb.present(ctx, imageData);

    const preventKeys = new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
      'Enter',
      'Escape',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (preventKeys.has(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        engine.input.jump = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.input.shift = true;

      if (!e.repeat) {
        engine.handleKeyDown(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        engine.input.jump = false;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.input.shift = false;
    };

    const onBlur = () => {
      engine.input.left = false;
      engine.input.right = false;
      engine.input.jump = false;
      engine.input.shift = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      const elapsed = Math.min(100, now - lastTime);
      lastTime = now;
      accumulator += elapsed;

      let stepped = false;
      while (accumulator >= STEP_MS) {
        engine.tick();
        accumulator -= STEP_MS;
        stepped = true;
      }

      if (stepped) {
        engine.fb.present(ctx, imageData);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="flex h-screen w-screen flex-col items-center justify-center bg-[#07080d] px-4 py-3 text-slate-200 select-none">
      <div className="flex w-full max-w-[960px] flex-1 flex-col items-center justify-center gap-3 min-h-0">
        {/* Authentic 4:3 VGA Mode 13h Monitor Frame */}
        <div className="relative flex max-h-[calc(100vh-84px)] w-full max-w-[920px] items-center justify-center">
          <div className="w-full max-w-full overflow-hidden rounded-lg border-2 border-zinc-800 bg-black shadow-[0_0_50px_rgba(0,0,0,0.85)]">
            <canvas
              ref={canvasRef}
              width={ScreenWidth}
              height={ScreenHeight}
              tabIndex={0}
              onClick={() => {
                canvasRef.current?.focus();
                engineRef.current?.sfx.unlock();
              }}
              aria-label="Super Mario Engine VGA Mode 13h Display"
              className="vga-canvas block aspect-[4/3] max-h-[calc(100vh-92px)] w-full cursor-pointer bg-black outline-none"
            />
          </div>
        </div>

        {/* Minimal Retro Keybind Bar + PC Speaker Sound Toggle */}
        <footer className="flex w-full max-w-[920px] flex-wrap items-center justify-between gap-2 px-1 font-mono text-xs text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200">
                ←/→
              </kbd>{' '}
              or{' '}
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200">
                A/D
              </kbd>{' '}
              Move
            </span>
            <span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200">
                Space
              </kbd>{' '}
              Jump
            </span>
            <span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200">
                Shift
              </kbd>{' '}
              Run
            </span>
            <span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200">
                P
              </kbd>{' '}
              Pause
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            className="cursor-pointer rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 font-mono text-xs font-semibold tracking-wide text-zinc-200 transition-colors hover:border-amber-400/70 hover:text-amber-300"
          >
            PC SPEAKER: {muted ? 'OFF' : 'ON'} (M)
          </button>
        </footer>
      </div>
    </main>
  );
}

export default App;
