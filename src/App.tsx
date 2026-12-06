import { useEffect, useRef, useState } from 'react';
import titleHeroUrl from './assets/images/title_hero_scene_1796553108401.jpg';
import { GameState, TimerHz } from './engine/constants';
import { HudSnapshot, SuperMarioEngine } from './engine/gameEngine';
import { HD_HEIGHT, HD_WIDTH, HDRenderer } from './engine/hdRenderer';

const TICK_MS = 1000 / TimerHz;

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 transition-transform duration-150 ${
        filled ? 'scale-100 text-rose-500' : 'scale-95 text-slate-600'
      }`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M23 9l-6 6M17 9l6 6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" />
    </svg>
  );
}

function PauseIcon({ paused }: { paused: boolean }) {
  return paused ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
    </svg>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SuperMarioEngine | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    state: GameState.TITLE,
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: 300,
    isSuperMario: false,
    muted: false,
    lcPreScore: 0,
    lcSeconds: 0,
    lcBonus: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new SuperMarioEngine((nextHud) => setHud(nextHud));
    const renderer = new HDRenderer();
    engineRef.current = engine;
    setHud(engine.getHudSnapshot());

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (e.code === 'Enter' || (e.code === 'Space' && engine.state === GameState.TITLE)) {
        if (engine.state === GameState.TITLE) {
          engine.startGame();
          return;
        }
        if (engine.state === GameState.COMPLETE || engine.state === GameState.GAMEOVER) {
          engine.startGame();
          return;
        }
      }

      if (e.code === 'KeyP') {
        if (engine.state === GameState.PLAYING || engine.state === GameState.PAUSED) {
          engine.togglePause();
          return;
        }
      }

      if (e.code === 'Escape') {
        if (engine.state === GameState.PLAYING) {
          engine.togglePause();
        } else if (engine.state === GameState.PAUSED) {
          engine.returnToTitle();
        }
        return;
      }

      if (e.code === 'KeyM') {
        engine.toggleMute();
        return;
      }

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          engine.input.left = true;
          break;
        case 'ArrowRight':
        case 'KeyD':
          engine.input.right = true;
          break;
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          engine.input.jump = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          engine.input.shift = true;
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          engine.input.left = false;
          break;
        case 'ArrowRight':
        case 'KeyD':
          engine.input.right = false;
          break;
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          engine.input.jump = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          engine.input.shift = false;
          break;
      }
    };

    const onBlur = () => {
      engine.input.left = false;
      engine.input.right = false;
      engine.input.jump = false;
      engine.input.shift = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const startTime = lastTime;

    const loop = (now: number) => {
      const dtMs = Math.min(now - lastTime, 100);
      lastTime = now;
      accumulator += dtMs;

      while (accumulator >= TICK_MS) {
        engine.tick();
        accumulator -= TICK_MS;
      }

      engine.updateVisualEffects(dtMs / 1000);
      const alpha = accumulator / TICK_MS;
      const snapshot = engine.getRenderSnapshot(alpha, (now - startTime) / 1000);
      renderer.render(ctx, snapshot);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const isGameplayVisible =
    hud.state === GameState.PLAYING ||
    hud.state === GameState.PAUSED ||
    hud.state === GameState.DYING ||
    hud.state === GameState.WIN;

  return (
    <main className="relative flex h-screen w-screen flex-col items-center justify-center bg-[#090d16] p-3 sm:p-5 select-none">
      {/* Main 16:9 HD Game Stage */}
      <div className="relative aspect-video w-full max-w-[1280px] max-h-[calc(100vh-4.25rem)] overflow-hidden rounded-xl border border-white/10 bg-slate-950 shadow-2xl shadow-black/70">
        <canvas
          ref={canvasRef}
          width={HD_WIDTH}
          height={HD_HEIGHT}
          tabIndex={0}
          onClick={(e) => e.currentTarget.focus()}
          aria-label="Super Mario Engine High-Definition Display"
          className="h-full w-full block cursor-pointer outline-none"
        />

        {/* Sleek Translucent Top HUD during Active Play */}
        {isGameplayVisible && (
          <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-4 bg-gradient-to-b from-slate-950/75 via-slate-950/45 to-transparent px-5 py-3.5 text-white">
            <div className="flex items-center gap-6 sm:gap-8">
              <div>
                <div className="text-[11px] font-medium text-slate-300">Score</div>
                <div className="font-mono text-base font-bold tracking-tight tabular-nums text-white sm:text-lg">
                  {String(hud.score).padStart(6, '0')}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-300">Coins</div>
                <div className="font-mono text-base font-bold tabular-nums text-amber-300 sm:text-lg">
                  ×{String(hud.coins).padStart(2, '0')}
                </div>
              </div>
              <div className="hidden sm:block">
                <div className="text-[11px] font-medium text-slate-300">World</div>
                <div className="font-mono text-base font-bold tabular-nums text-white sm:text-lg">
                  1-1
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-300">Time</div>
                <div
                  className={`font-mono text-base font-bold tabular-nums sm:text-lg ${
                    hud.timeLeft <= 60 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {String(hud.timeLeft).padStart(3, '0')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="hidden md:flex items-center gap-5">
                <div>
                  <div className="text-[11px] font-medium text-slate-300">Lives</div>
                  <div className="font-mono text-base font-bold tabular-nums text-white sm:text-lg">
                    ×{hud.lives}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-300">
                    Health · {hud.isSuperMario ? 'Super' : 'Small'}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <HeartIcon filled />
                    <HeartIcon filled={hud.isSuperMario} />
                  </div>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                  title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/60 text-slate-100 backdrop-blur-md transition-colors duration-150 hover:bg-slate-800/80 focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <SoundIcon muted={hud.muted} />
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  aria-label={hud.state === GameState.PAUSED ? 'Resume game' : 'Pause game'}
                  title="Pause (P)"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/60 text-slate-100 backdrop-blur-md transition-colors duration-150 hover:bg-slate-800/80 focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <PauseIcon paused={hud.state === GameState.PAUSED} />
                </button>
              </div>
            </div>
          </header>
        )}

        {/* TITLE SCREEN OVERLAY */}
        {hud.state === GameState.TITLE && (
          <div className="absolute inset-0 flex flex-col justify-between overflow-hidden bg-slate-950">
            {!heroImgFailed ? (
              <img
                src={titleHeroUrl}
                alt="Sunlit rolling hills and distant stone fortress in the Mushroom Kingdom"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-sky-900 via-emerald-950 to-slate-950" />
            )}

            {/* Measured atmospheric scrim for crisp 4.5:1+ contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-slate-950/35" />

            <div className="relative z-10 flex items-center justify-between px-7 pt-6">
              <span className="font-mono text-xs font-medium text-slate-200/90">
                World 1-1 · High Definition
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-slate-950/55 px-3.5 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors duration-150 hover:bg-slate-900/80 focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
              >
                <SoundIcon muted={hud.muted} />
                <span>{hud.muted ? 'Sound Off' : 'Sound On'}</span>
              </button>
            </div>

            <div className="relative z-10 flex flex-col items-start justify-end px-8 pb-9 sm:px-12 sm:pb-12">
              <h1
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                className="max-w-2xl text-4xl font-extrabold tracking-tight text-white drop-shadow-lg sm:text-6xl"
              >
                Super Mario
              </h1>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
                Sprint across sunlit valleys, smash bricks as Super Mario, stomp Goombas, kick Koopa shells, and race to the castle flagpole.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.startGame();
                    canvasRef.current?.focus();
                  }}
                  className="inline-flex h-12 items-center justify-center rounded-lg bg-amber-400 px-7 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                >
                  Start Game
                </button>
                <span className="text-xs font-medium text-slate-300">
                  Press Enter or Space to begin
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300/90">
                <span>Move: Arrow Keys / A D</span>
                <span aria-hidden="true">·</span>
                <span>Run: Shift</span>
                <span aria-hidden="true">·</span>
                <span>Jump: Space / W</span>
                <span aria-hidden="true">·</span>
                <span>Pause: P</span>
              </div>
            </div>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {hud.state === GameState.PAUSED && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-slate-950/90 p-7 text-center shadow-2xl">
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-3xl font-bold tracking-tight text-white"
              >
                Paused
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Take a breather or jump right back in.
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.togglePause();
                    canvasRef.current?.focus();
                  }}
                  className="h-11 w-full rounded-lg bg-amber-400 px-4 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.restartGame();
                    canvasRef.current?.focus();
                  }}
                  className="h-11 w-full rounded-lg border border-white/15 bg-slate-900 px-4 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
                >
                  Restart Level
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="h-11 w-full rounded-lg px-4 text-sm font-medium text-slate-400 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
                >
                  Title Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LIFE LOST INTERMISSION */}
        {hud.state === GameState.LIFELOST && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/92 text-center backdrop-blur-sm">
            <div className="font-mono text-sm font-medium text-slate-400">World 1-1</div>
            <div
              style={{ fontFamily: 'var(--font-display)' }}
              className="mt-3 flex items-center gap-3 text-4xl font-extrabold text-white"
            >
              <span className="text-rose-500">♥</span>
              <span className="font-mono tabular-nums">× {hud.lives}</span>
            </div>
            <p className="mt-3 text-sm font-medium text-amber-300">
              {hud.lives === 1 ? '1 Life Remaining' : `${hud.lives} Lives Remaining`}
            </p>
          </div>
        )}

        {/* LEVEL COMPLETE OVERLAY */}
        {hud.state === GameState.COMPLETE && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 backdrop-blur-md">
            <div className="w-full max-w-md rounded-xl border border-amber-400/25 bg-slate-950/92 p-7 shadow-2xl">
              <div className="text-center">
                <div className="font-mono text-xs font-medium text-amber-300">World 1-1 Cleared</div>
                <h2
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="mt-1 text-3xl font-extrabold tracking-tight text-white"
                >
                  Level Complete
                </h2>
              </div>

              <div className="mt-6 space-y-2.5 border-y border-white/10 py-4 text-sm">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Course Score</span>
                  <span className="font-mono font-semibold tabular-nums text-white">
                    {String(hud.lcPreScore).padStart(6, '0')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Coins Collected</span>
                  <span className="font-mono font-semibold tabular-nums text-amber-300">
                    ×{hud.coins}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Time Bonus ({hud.lcSeconds}s × 50)</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    +{hud.lcBonus}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 text-base font-bold text-white">
                  <span>Final Score</span>
                  <span className="font-mono text-lg tabular-nums text-amber-300">
                    {String(hud.score).padStart(6, '0')}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.startGame();
                    canvasRef.current?.focus();
                  }}
                  className="h-11 flex-1 rounded-lg bg-amber-400 px-4 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="h-11 rounded-lg border border-white/15 bg-slate-900 px-5 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
                >
                  Title Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {hud.state === GameState.GAMEOVER && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
            <div className="w-full max-w-md rounded-xl border border-rose-500/25 bg-slate-950/92 p-7 text-center shadow-2xl">
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-4xl font-extrabold tracking-tight text-rose-400"
              >
                Game Over
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Out of lives on World 1-1.
              </p>

              <div className="mt-6 flex items-center justify-center gap-6 border-y border-white/10 py-4 text-sm">
                <div>
                  <div className="text-xs text-slate-400">Final Score</div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                    {String(hud.score).padStart(6, '0')}
                  </div>
                </div>
                <div className="h-8 w-px bg-white/10" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-400">Coins</div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                    ×{hud.coins}
                  </div>
                </div>
                <div className="h-8 w-px bg-white/10" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-400">Time Left</div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                    {hud.timeLeft}s
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.startGame();
                    canvasRef.current?.focus();
                  }}
                  className="h-11 flex-1 rounded-lg bg-amber-400 px-4 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="h-11 rounded-lg border border-white/15 bg-slate-900 px-5 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
                >
                  Title Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quiet Unboxed Controls Footer */}
      <footer className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-400">
        <span>← / → or A / D Move</span>
        <span aria-hidden="true">·</span>
        <span>Shift Run</span>
        <span aria-hidden="true">·</span>
        <span>Space / W Jump</span>
        <span aria-hidden="true">·</span>
        <span>P Pause</span>
        <span aria-hidden="true">·</span>
        <span>M Sound</span>
      </footer>
    </main>
  );
}
