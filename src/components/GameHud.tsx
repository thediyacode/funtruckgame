import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { FloatingCallout, HudSnapshot, InputState } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  callouts: FloatingCallout[];
  onTogglePause: () => void;
  onToggleMute: () => void;
  onTouchInput: (patch: Partial<InputState>) => void;
}

export function GameHud({
  hud,
  callouts,
  onTogglePause,
  onToggleMute,
  onTouchInput,
}: GameHudProps) {
  const pct = Math.min(100, Math.round(hud.clearedPct));
  const target = Math.round(hud.targetPct);
  const progressRatio = Math.min(1, hud.clearedPct / Math.max(1, hud.targetPct));
  const lowTime = hud.timeLeft <= 12;

  const mins = Math.floor(hud.timeLeft / 60);
  const secs = Math.floor(hud.timeLeft % 60);
  const timeFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Top-Left: Round, Block Name & Snow Clearance Gauge */}
      <div className="absolute left-4 top-4 sm:left-6 sm:top-5 flex flex-col gap-1.5">
        <div
          className="rounded-xl px-4 py-2.5 shadow-[0_8px_22px_rgba(24,38,54,0.16)] border border-[#1e2a38]/12"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.94)' }}
        >
          <div className="flex items-baseline justify-between gap-5">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-sm font-bold text-[#1e2a38] whitespace-nowrap">
                {hud.blockName}
              </span>
              <span className="text-xs text-[#5b6978] whitespace-nowrap">
                Round {hud.round}
              </span>
            </div>
            <span className="font-num text-sm font-bold text-[#1e2a38] whitespace-nowrap">
              {pct}%
              <span className="text-[#697886] font-medium"> / {target}%</span>
            </span>
          </div>
          <div className="mt-2 h-2 w-56 sm:w-64 overflow-hidden rounded-full bg-[#dce5ee]">
            <div
              className="h-full rounded-full transition-transform duration-150 origin-left"
              style={{
                width: '100%',
                transform: `scaleX(${progressRatio})`,
                backgroundColor: pct >= target - 10 ? '#2c7d5c' : '#3b6ea5',
              }}
            />
          </div>
          {hud.remainingBeaconsActive && (
            <div className="mt-1.5 text-[11px] font-medium text-[#b86d11]">
              Amber markers show final snowdrifts
            </div>
          )}
        </div>
      </div>

      {/* Top-Center: Crisp Countdown Clock */}
      <div className="absolute left-1/2 top-4 sm:top-5 -translate-x-1/2">
        <div
          className="rounded-xl px-5 py-2 shadow-[0_8px_22px_rgba(24,38,54,0.16)] border"
          style={{
            backgroundColor: lowTime ? 'rgba(184, 58, 45, 0.95)' : 'rgba(30, 42, 56, 0.92)',
            borderColor: lowTime ? 'rgba(255, 220, 210, 0.45)' : 'rgba(255, 255, 255, 0.14)',
          }}
        >
          <span className="font-num text-xl sm:text-2xl font-bold tracking-tight text-[#f7f3ec]">
            {timeFormatted}
          </span>
        </div>
      </div>

      {/* Top-Right: Score, Coins & Controls */}
      <div className="pointer-events-auto absolute right-4 top-4 sm:right-6 sm:top-5 flex items-center gap-2">
        <div
          className="hidden sm:flex items-center gap-4 rounded-xl px-4 py-2 shadow-[0_8px_22px_rgba(24,38,54,0.16)] border border-[#1e2a38]/12"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.94)' }}
        >
          <div className="text-right">
            <div className="text-[11px] font-medium text-[#5b6978]">Score</div>
            <div className="font-num text-sm font-bold text-[#1e2a38]">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="h-6 w-px bg-[#1e2a38]/12" />
          <div className="text-right">
            <div className="text-[11px] font-medium text-[#5b6978]">Coins</div>
            <div className="font-num text-sm font-bold text-[#c47a14]">
              {hud.coins.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1e2a38]/12 text-[#1e2a38] shadow-[0_6px_18px_rgba(24,38,54,0.14)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e2572e]"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.94)' }}
        >
          {hud.muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1e2a38]/12 text-[#1e2a38] shadow-[0_6px_18px_rgba(24,38,54,0.14)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e2572e]"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.94)' }}
        >
          {hud.phase === 'paused' ? <Play className="h-4.5 w-4.5" /> : <Pause className="h-4.5 w-4.5" />}
        </button>
      </div>

      {/* Bottom-Left: Active Combo Multiplier & Speed */}
      <div className="absolute bottom-5 left-4 sm:bottom-6 sm:left-6 flex items-end gap-3">
        {(hud.combo > 1 || hud.comboTimer > 0.05) && (
          <div
            className="rounded-xl px-4 py-2.5 shadow-[0_8px_22px_rgba(24,38,54,0.18)] border"
            style={{
              backgroundColor: hud.isDrifting ? 'rgba(226, 134, 28, 0.96)' : 'rgba(30, 42, 56, 0.92)',
              borderColor: 'rgba(255, 255, 255, 0.22)',
            }}
          >
            <div className="flex items-baseline gap-2">
              <span className="font-num text-2xl font-bold text-[#fffaf2]">
                ×{hud.combo}
              </span>
              <span className="text-xs font-semibold text-[#f6e8d2]">
                {hud.isDrifting ? 'Drift Chain' : 'Combo'}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full origin-left rounded-full bg-[#fffaf2]"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.comboTimer))})` }}
              />
            </div>
          </div>
        )}

        <div
          className="hidden sm:flex items-baseline gap-1.5 rounded-xl px-3.5 py-2 border border-[#1e2a38]/12 shadow-[0_6px_16px_rgba(24,38,54,0.12)]"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.9)' }}
        >
          <span className="font-num text-base font-bold text-[#1e2a38]">{hud.speedKmh}</span>
          <span className="text-[11px] font-medium text-[#5b6978]">km/h</span>
        </div>
      </div>

      {/* Subtle desktop control hint on bottom-right */}
      <div className="hidden md:block absolute bottom-6 right-6">
        <div
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#3b4a5a] border border-[#1e2a38]/10"
          style={{ backgroundColor: 'rgba(248, 245, 239, 0.82)' }}
        >
          WASD / Arrows Drive · Space Drift · Esc Pause
        </div>
      </div>

      {/* Compact Touch Controls for Mobile/Tablet Only */}
      <div className="pointer-events-auto flex md:hidden absolute bottom-4 inset-x-4 justify-between items-end">
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Steer Left"
            onPointerDown={() => onTouchInput({ left: true })}
            onPointerUp={() => onTouchInput({ left: false })}
            onPointerLeave={() => onTouchInput({ left: false })}
            onPointerCancel={() => onTouchInput({ left: false })}
            className="h-14 w-14 rounded-xl border border-[#1e2a38]/15 font-display text-xl font-bold text-[#1e2a38] active:scale-95"
            style={{ backgroundColor: 'rgba(248, 245, 239, 0.88)' }}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Steer Right"
            onPointerDown={() => onTouchInput({ right: true })}
            onPointerUp={() => onTouchInput({ right: false })}
            onPointerLeave={() => onTouchInput({ right: false })}
            onPointerCancel={() => onTouchInput({ right: false })}
            className="h-14 w-14 rounded-xl border border-[#1e2a38]/15 font-display text-xl font-bold text-[#1e2a38] active:scale-95"
            style={{ backgroundColor: 'rgba(248, 245, 239, 0.88)' }}
          >
            →
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Drift"
            onPointerDown={() => onTouchInput({ drift: true })}
            onPointerUp={() => onTouchInput({ drift: false })}
            onPointerLeave={() => onTouchInput({ drift: false })}
            onPointerCancel={() => onTouchInput({ drift: false })}
            className="h-14 px-4 rounded-xl border border-white/25 font-display text-sm font-bold text-white active:scale-95"
            style={{ backgroundColor: 'rgba(217, 138, 28, 0.92)' }}
          >
            Drift
          </button>
          <button
            type="button"
            aria-label="Drive Forward"
            onPointerDown={() => onTouchInput({ forward: true })}
            onPointerUp={() => onTouchInput({ forward: false })}
            onPointerLeave={() => onTouchInput({ forward: false })}
            onPointerCancel={() => onTouchInput({ forward: false })}
            className="h-14 px-5 rounded-xl border border-white/25 font-display text-sm font-bold text-white active:scale-95"
            style={{ backgroundColor: 'rgba(226, 87, 46, 0.94)' }}
          >
            Gas
          </button>
        </div>
      </div>

      {/* Floating World-Space Combo Callouts */}
      {callouts.map((c) => (
        <div
          key={c.id}
          className="absolute font-display text-lg font-extrabold tracking-tight drop-shadow-[0_2px_6px_rgba(255,255,255,0.9)] transition-all duration-700"
          style={{
            left: `${c.x}%`,
            top: `${c.y}%`,
            color: c.color,
            transform: 'translate(-50%, -120%)',
          }}
        >
          {c.text}
        </div>
      ))}
    </div>
  );
}
