import React from 'react';
import { Dices, Pause, Play, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import type { GameStatus, PickerSpeedSeconds } from '@/types/tambola';

interface GameControlsProps {
  status: GameStatus;
  autoPick: boolean;
  intervalSeconds: PickerSpeedSeconds;
  autoMark: boolean;
  canControlPicker: boolean;
  isExhausted: boolean;
  allowNewTicket?: boolean;
  allowRestart?: boolean;
  onPickNext: () => void;
  onToggleAutoPick: () => void;
  onTogglePause: () => void;
  onSpeedChange: (speed: PickerSpeedSeconds) => void;
  onToggleAutoMark: () => void;
  onNewTicket?: () => void;
  onNewGame?: () => void;
}

const SPEEDS: PickerSpeedSeconds[] = [2, 3, 4, 6];

export const GameControls: React.FC<GameControlsProps> = ({
  status,
  autoPick,
  intervalSeconds,
  autoMark,
  canControlPicker,
  isExhausted,
  allowNewTicket = false,
  allowRestart = false,
  onPickNext,
  onToggleAutoPick,
  onTogglePause,
  onSpeedChange,
  onToggleAutoMark,
  onNewTicket,
  onNewGame,
}) => {
  const isPaused = status === 'paused';
  const isCompleted = status === 'completed';

  return (
    <div className="gold-frame rounded-2xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {canControlPicker ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPickNext}
              disabled={isExhausted || isCompleted}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Dices className="h-4 w-4" />
              Pick Coin
            </button>

            <button
              type="button"
              onClick={onToggleAutoPick}
              disabled={isExhausted || isCompleted}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                autoPick && !isPaused
                  ? 'border-emerald-400/60 bg-emerald-700/80 text-white'
                  : 'border-saffron-400/35 bg-maroon-900 text-saffron-100 hover:bg-maroon-800'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {autoPick ? 'Auto: ON' : 'Auto Pick'}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              disabled={isExhausted || isCompleted}
              className="inline-flex items-center gap-1.5 rounded-xl border border-saffron-400/35 bg-maroon-900 px-3.5 py-2.5 text-xs font-bold text-saffron-100 transition hover:bg-maroon-800 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
          </div>
        ) : (
          <div className="text-xs font-medium text-parchment-200/75">
            {isCompleted
              ? 'Round completed.'
              : isPaused
                ? 'Host paused the game.'
                : 'Host controls number draws in real time.'}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {canControlPicker && (
            <div className="flex items-center gap-1 rounded-xl border border-saffron-400/20 bg-maroon-950/70 p-1">
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSpeedChange(spd)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    intervalSeconds === spd
                      ? 'bg-saffron-400 text-maroon-950'
                      : 'text-parchment-200/70 hover:text-saffron-200'
                  }`}
                  title={`Auto pick every ${spd} seconds`}
                >
                  {spd}s
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleAutoMark}
            className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
              autoMark
                ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-200'
                : 'border-saffron-400/25 bg-maroon-950/70 text-parchment-200/80'
            }`}
            title="Automatically highlight and mark announced numbers on your ticket"
          >
            Auto-Mark: {autoMark ? 'ON' : 'OFF'}
          </button>

          {allowNewTicket && onNewTicket && (
            <button
              type="button"
              onClick={onNewTicket}
              className="inline-flex items-center gap-1 rounded-xl border border-saffron-400/30 bg-maroon-900 px-3 py-2 text-xs font-bold text-saffron-100 transition hover:bg-maroon-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New Ticket
            </button>
          )}

          {allowRestart && onNewGame && (
            <button
              type="button"
              onClick={onNewGame}
              className="inline-flex items-center gap-1 rounded-xl border border-saffron-400/30 bg-maroon-900 px-3 py-2 text-xs font-bold text-saffron-100 transition hover:bg-maroon-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
