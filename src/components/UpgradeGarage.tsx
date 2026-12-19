import { ArrowRight, RotateCcw, Star, Wrench } from 'lucide-react';
import { getUpgradeCost, RoundSummary, UPGRADE_DEFS, UpgradeId, UpgradeLevels } from '../game/types';

interface UpgradeGarageProps {
  summary: RoundSummary;
  coins: number;
  upgrades: UpgradeLevels;
  highScore: number;
  onBuyUpgrade: (id: UpgradeId) => void;
  onContinue: () => void;
  onRetry: () => void;
  onTitle: () => void;
}

export function UpgradeGarage({
  summary,
  coins,
  upgrades,
  highScore,
  onBuyUpgrade,
  onContinue,
  onRetry,
  onTitle,
}: UpgradeGarageProps) {
  const isSuccess = summary.success;

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: 'rgba(26, 38, 52, 0.42)' }}
    >
      <div
        className="w-full max-w-[720px] rounded-2xl border border-[#1e2a38]/15 shadow-[0_24px_60px_rgba(18,28,42,0.3)] overflow-hidden"
        style={{ backgroundColor: '#f7f3ec' }}
      >
        {/* Top Summary Header */}
        <div
          className="px-6 py-5 border-b border-[#1e2a38]/10 flex flex-wrap items-center justify-between gap-4"
          style={{ backgroundColor: '#efe9de' }}
        >
          <div>
            <div className="text-xs font-semibold text-[#5b6978]">
              Round {summary.round} · {summary.blockName}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1e2a38]">
              {isSuccess ? 'Block Cleared!' : 'Time’s Up'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {isSuccess && (
              <div className="flex items-center gap-1" aria-label={`${summary.stars} out of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className="h-6 w-6"
                    fill={n <= summary.stars ? '#e49a24' : 'none'}
                    color={n <= summary.stars ? '#c97e12' : '#b7bec6'}
                    strokeWidth={2}
                  />
                ))}
              </div>
            )}
            <div className="text-right">
              <div className="text-[11px] font-medium text-[#5b6978]">Coins</div>
              <div className="font-num text-xl font-bold text-[#c47a14]">
                {coins.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-[#1e2a38]/10">
          <div>
            <div className="text-xs text-[#5b6978]">Snow Cleared</div>
            <div className="font-num text-lg font-bold text-[#1e2a38]">
              {summary.clearedPct}%
              <span className="text-xs font-medium text-[#6f7e8c]"> / {summary.targetPct}%</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[#5b6978]">Best Combo</div>
            <div className="font-num text-lg font-bold text-[#1e2a38]">×{summary.maxCombo}</div>
          </div>
          <div>
            <div className="text-xs text-[#5b6978]">Coins Earned</div>
            <div className="font-num text-lg font-bold text-[#2c7d5c]">+{summary.coinsEarned}</div>
          </div>
          <div>
            <div className="text-xs text-[#5b6978]">High Score</div>
            <div className="font-num text-lg font-bold text-[#1e2a38]">{highScore.toLocaleString()}</div>
          </div>
        </div>

        {/* Plow Upgrade Workshop */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#e2572e]" />
              <h3 className="font-display text-base font-bold text-[#1e2a38]">
                Plow Workshop
              </h3>
            </div>
            <span className="text-xs text-[#5b6978]">Upgrades persist between rounds</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UPGRADE_DEFS.map((def) => {
              const level = upgrades[def.id];
              const isMax = level >= def.maxLevel;
              const cost = getUpgradeCost(def, level);
              const canAfford = !isMax && coins >= cost;

              return (
                <div
                  key={def.id}
                  className="flex flex-col justify-between rounded-xl border border-[#1e2a38]/12 p-3.5"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#1e2a38]">
                        {def.name}
                      </span>
                      <span className="text-[11px] font-medium text-[#5b6978]">
                        {def.effectLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5b6978]">
                      {def.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    {/* Level segments */}
                    <div className="flex items-center gap-1" aria-label={`Level ${level} of ${def.maxLevel}`}>
                      {Array.from({ length: def.maxLevel }).map((_, i) => (
                        <span
                          key={i}
                          className="h-2 w-5 rounded-sm"
                          style={{
                            backgroundColor: i < level ? def.accent : '#e2e8ef',
                          }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(def.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-num whitespace-nowrap shrink-0 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e2572e] ${
                        isMax
                          ? 'bg-[#e9edf2] text-[#6d7a88] cursor-default'
                          : canAfford
                          ? 'bg-[#1e2a38] text-[#f7f3ec] hover:bg-[#2c3d52] cursor-pointer'
                          : 'bg-[#e9edf2] text-[#8b96a3] cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'Maxed' : `${cost} Coins`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="px-6 py-4 border-t border-[#1e2a38]/10 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: '#efe9de' }}
        >
          <button
            type="button"
            onClick={onTitle}
            className="text-xs font-semibold text-[#52606f] hover:text-[#1e2a38] underline-offset-4 hover:underline cursor-pointer"
          >
            Back to Title
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1e2a38]/18 bg-white text-sm font-semibold text-[#1e2a38] hover:bg-[#f1ece2] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Block
            </button>
            {isSuccess && (
              <button
                type="button"
                onClick={onContinue}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#e2572e] text-sm font-bold text-[#fffaf4] hover:bg-[#cf4c25] transition-colors cursor-pointer shadow-[0_6px_16px_rgba(226,87,46,0.3)] whitespace-nowrap"
              >
                Next Block
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
