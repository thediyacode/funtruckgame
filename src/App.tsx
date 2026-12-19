import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameEngine } from './game/engine';
import {
  DEFAULT_UPGRADES,
  FloatingCallout,
  getUpgradeCost,
  HudSnapshot,
  InputState,
  SaveData,
  UPGRADE_DEFS,
  UpgradeId,
} from './game/types';
import { GameHud } from './components/GameHud';
import { TitleLockup } from './components/TitleLockup';
import { UpgradeGarage } from './components/UpgradeGarage';

const SAVE_KEY = 'driftplow_save_v1';

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { coins: 0, highScore: 0, bestRound: 1, upgrades: { ...DEFAULT_UPGRADES }, muted: false };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : 0,
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      bestRound: typeof parsed.bestRound === 'number' ? parsed.bestRound : 1,
      upgrades: { ...DEFAULT_UPGRADES, ...(parsed.upgrades ?? {}) },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { coins: 0, highScore: 0, bestRound: 1, upgrades: { ...DEFAULT_UPGRADES }, muted: false };
  }
}

function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const saveRef = useRef<SaveData>(loadSaveData());

  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'title',
    round: 1,
    blockName: 'Maple Square',
    clearedPct: 0,
    targetPct: 86,
    timeLeft: 72,
    timeLimit: 72,
    score: 0,
    highScore: saveRef.current.highScore,
    coins: saveRef.current.coins,
    combo: 1,
    comboTimer: 0,
    isDrifting: false,
    speedKmh: 0,
    cleanStreak: 0,
    remainingBeaconsActive: false,
    muted: saveRef.current.muted,
    upgrades: { ...saveRef.current.upgrades },
    roundSummary: null,
  });

  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);

  // Mount Three.js engine once inside isolated container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new GameEngine(
      container,
      {
        coins: saveRef.current.coins,
        highScore: saveRef.current.highScore,
        upgrades: saveRef.current.upgrades,
        muted: saveRef.current.muted,
      },
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
          // Persist progress automatically
          saveRef.current = {
            coins: snapshot.coins,
            highScore: Math.max(saveRef.current.highScore, snapshot.highScore),
            bestRound: Math.max(saveRef.current.bestRound, snapshot.round),
            upgrades: snapshot.upgrades,
            muted: snapshot.muted,
          };
          writeSaveData(saveRef.current);
        },
        onCallout: (callout) => {
          setCallouts((prev) => [...prev.slice(-4), callout]);
          window.setTimeout(() => {
            setCallouts((prev) => prev.filter((item) => item.id !== callout.id));
          }, 820);
        },
      }
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard bindings separated into continuous held vs edge-triggered actions
  useEffect(() => {
    const isDriveKey = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space';

    const onKeyDown = (e: KeyboardEvent) => {
      if (isDriveKey(e.code)) e.preventDefault();

      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'KeyM' && !e.repeat) {
        engine.toggleMute();
        return;
      }

      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        engine.togglePause();
        return;
      }

      // Edge-triggered start / continue via Enter or Space on title / clear / gameOver
      if (!e.repeat && (e.code === 'Enter' || e.code === 'Space')) {
        if (hud.phase === 'title') {
          engine.startGame();
          return;
        }
        if (hud.phase === 'roundClear' && e.code === 'Enter') {
          engine.startNextRound();
          return;
        }
        if (hud.phase === 'gameOver' && e.code === 'Enter') {
          engine.retryRound();
          return;
        }
      }

      // Held driving controls
      if (e.code === 'KeyW' || e.code === 'ArrowUp') engine.setInput({ forward: true });
      if (e.code === 'KeyS' || e.code === 'ArrowDown') engine.setInput({ backward: true });
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') engine.setInput({ left: true });
      if (e.code === 'KeyD' || e.code === 'ArrowRight') engine.setInput({ right: true });
      if (e.code === 'Space') engine.setInput({ drift: true });
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') engine.setInput({ forward: false });
      if (e.code === 'KeyS' || e.code === 'ArrowDown') engine.setInput({ backward: false });
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') engine.setInput({ left: false });
      if (e.code === 'KeyD' || e.code === 'ArrowRight') engine.setInput({ right: false });
      if (e.code === 'Space') engine.setInput({ drift: false });
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [hud.phase]);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleNextRound = useCallback(() => engineRef.current?.startNextRound(), []);
  const handleRetry = useCallback(() => engineRef.current?.retryRound(), []);
  const handleReturnTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleTouchInput = useCallback((patch: Partial<InputState>) => {
    engineRef.current?.setInput(patch);
  }, []);

  const handleBuyUpgrade = useCallback((id: UpgradeId) => {
    const engine = engineRef.current;
    if (!engine) return;
    const def = UPGRADE_DEFS.find((d) => d.id === id);
    if (!def) return;
    const current = saveRef.current.upgrades[id];
    if (current >= def.maxLevel) return;
    const cost = getUpgradeCost(def, current);
    if (saveRef.current.coins < cost) return;

    const nextUpgrades = { ...saveRef.current.upgrades, [id]: current + 1 };
    const nextCoins = saveRef.current.coins - cost;
    saveRef.current = { ...saveRef.current, upgrades: nextUpgrades, coins: nextCoins };
    writeSaveData(saveRef.current);
    engine.applyUpgrades(nextUpgrades, nextCoins, true);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#d5e4f2]">
      {/* Isolated WebGL Canvas Mount (never re-rendered by React state updates) */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Title Screen Overlay over Live 3D Panning Alpine Town */}
      {hud.phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
          {/* Top-right discreet mute button */}
          <div className="flex justify-end pointer-events-auto">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1e2a38]/12 text-[#1e2a38] shadow-[0_6px_18px_rgba(24,38,54,0.14)] cursor-pointer transition-transform hover:scale-105 active:scale-95"
              style={{ backgroundColor: 'rgba(248, 245, 239, 0.92)' }}
            >
              {hud.muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
            </button>
          </div>

          {/* Center-left serene title lockup & Start CTA leaving town visible */}
          <div className="pointer-events-auto flex flex-col items-start gap-5 max-w-md mb-4">
            <TitleLockup />
            <p className="text-sm sm:text-base font-medium leading-relaxed text-[#1e2a38] drop-shadow-[0_1px_12px_rgba(255,255,255,0.95)] max-w-sm">
              Carve clean streets through sunlit alpine blocks, chain drift combos around snowy corners, and upgrade your plow between rounds.
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleStart}
                className="px-8 py-3.5 rounded-xl bg-[#e2572e] font-display text-lg font-bold text-[#fffaf4] shadow-[0_12px_28px_rgba(226,87,46,0.36)] hover:bg-[#cf4c25] transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1e2a38]"
              >
                Play
              </button>
              {hud.highScore > 0 && (
                <div
                  className="rounded-xl px-4 py-2.5 border border-[#1e2a38]/12"
                  style={{ backgroundColor: 'rgba(248, 245, 239, 0.9)' }}
                >
                  <div className="text-[11px] font-medium text-[#5b6978]">Best Score</div>
                  <div className="font-num text-base font-bold text-[#1e2a38]">
                    {hud.highScore.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Single flat control-hint line */}
          <div className="flex items-center justify-between gap-4">
            <div
              className="rounded-lg px-3.5 py-2 text-xs font-medium text-[#2c3b4a] border border-[#1e2a38]/10"
              style={{ backgroundColor: 'rgba(248, 245, 239, 0.86)' }}
            >
              WASD / Arrows Drive · Space Drift · Esc Pause · M Mute
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          callouts={callouts}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onTouchInput={handleTouchInput}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(26, 38, 52, 0.44)' }}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-[#1e2a38]/15 p-6 shadow-[0_24px_60px_rgba(18,28,42,0.3)] text-center"
            style={{ backgroundColor: '#f7f3ec' }}
          >
            <h2 className="font-display text-2xl font-extrabold text-[#1e2a38]">Paused</h2>
            <p className="mt-1 text-xs text-[#5b6978]">
              Round {hud.round} · {hud.blockName}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-[#e2572e] text-sm font-bold text-[#fffaf4] hover:bg-[#cf4c25] cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-2.5 rounded-xl border border-[#1e2a38]/15 bg-white text-sm font-semibold text-[#1e2a38] hover:bg-[#f0ebe1] cursor-pointer"
              >
                Restart Block
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="w-full py-2 text-xs font-semibold text-[#5b6978] hover:text-[#1e2a38] cursor-pointer"
              >
                Back to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Round Clear / Game Over Upgrade Workshop */}
      {(hud.phase === 'roundClear' || hud.phase === 'gameOver') && hud.roundSummary && (
        <UpgradeGarage
          summary={hud.roundSummary}
          coins={hud.coins}
          upgrades={hud.upgrades}
          highScore={hud.highScore}
          onBuyUpgrade={handleBuyUpgrade}
          onContinue={handleNextRound}
          onRetry={handleRetry}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
