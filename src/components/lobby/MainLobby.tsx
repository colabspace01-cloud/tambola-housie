import React from 'react';
import {
  Bot,
  Globe2,
  Lock,
  Sparkles,
  Target,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { TambolaBall } from '@/components/common/TambolaBall';
import { WINNING_PATTERNS } from '@/core/winningPatterns';

export type LobbyDestination = 'computer' | 'online' | 'friends' | 'practice';

interface MainLobbyProps {
  onSelectMode: (mode: LobbyDestination) => void;
  onOpenVoice: () => void;
  isFirebaseConfigured: boolean;
  gamesPlayed: number;
  gamesWon: number;
}

const MODE_CARDS: Array<{
  id: LobbyDestination;
  title: string;
  telugu: string;
  description: string;
  badge: string;
  accent: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'computer',
    title: 'Play with Computer',
    telugu: 'కంప్యూటర్‌తో ఆడండి',
    description: 'Automatic 1–90 random coin picker with voice calls, live 90-board & claim checks.',
    badge: 'Instant • Offline Ready',
    accent: 'from-amber-500/25 via-maroon-900/90 to-maroon-950',
    icon: Bot,
  },
  {
    id: 'online',
    title: 'Play Online',
    telugu: 'ఆన్‌లైన్ మల్టీప్లేయర్',
    description: 'Join public rooms (max 10 players) with server-authoritative draws & real-time sync.',
    badge: 'Up to 10 Players',
    accent: 'from-emerald-600/25 via-maroon-900/90 to-maroon-950',
    icon: Globe2,
  },
  {
    id: 'friends',
    title: 'Play with Friends',
    telugu: 'స్నేహితులతో ప్రైవేట్ రూమ్',
    description: 'Create password-protected private rooms with unique Room ID & unique tickets.',
    badge: 'Private Room • Password',
    accent: 'from-rose-500/25 via-maroon-900/90 to-maroon-950',
    icon: Lock,
  },
  {
    id: 'practice',
    title: 'Practice Mode',
    telugu: 'ప్రాక్టీస్ మోడ్',
    description: 'Generate unlimited valid 3×9 tickets, draw coins manually & test winning patterns.',
    badge: 'Learn & Practice',
    accent: 'from-sky-500/20 via-maroon-900/90 to-maroon-950',
    icon: Target,
  },
];

export const MainLobby: React.FC<MainLobbyProps> = ({
  onSelectMode,
  onOpenVoice,
  isFirebaseConfigured,
  gamesPlayed,
  gamesWon,
}) => {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
      {/* Hero Banner */}
      <section className="gold-frame tambola-lattice relative overflow-hidden rounded-3xl px-5 py-7 sm:px-9 sm:py-10">
        <div className="relative z-10 flex flex-col items-center gap-6 md:flex-row md:justify-between">
          <div className="max-w-xl text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400/35 bg-saffron-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-saffron-200">
              <Sparkles className="h-3.5 w-3.5 text-saffron-400" />
              Traditional Indian Housie
            </span>

            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-wide text-saffron-200 sm:text-5xl">
              TAMBOLA
            </h2>
            <p className="mt-1 font-telugu text-lg font-semibold text-saffron-300 sm:text-xl">
              సాంప్రదాయ తంబోలా • హౌజీ ఆట
            </p>
            <p className="mt-3 text-sm leading-relaxed text-parchment-200/80 sm:text-base">
              Authentic 3×9 Tambola tickets, live 1–90 coin board, Telugu &amp; English voice
              announcements, and secure multiplayer rooms with friends.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 md:justify-start">
              <button
                type="button"
                onClick={() => onSelectMode('computer')}
                className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition"
              >
                <Bot className="h-4 w-4" />
                Start Quick Game
              </button>
              <button
                type="button"
                onClick={onOpenVoice}
                className="maroon-button inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
              >
                <Volume2 className="h-4 w-4 text-saffron-300" />
                Voice: Telugu / EN
              </button>
            </div>
          </div>

          {/* Decorative Floating Numbered Balls */}
          <div className="flex shrink-0 items-center justify-center gap-3 sm:gap-4">
            <div className="animate-float-slow [animation-delay:0ms]">
              <TambolaBall number={7} size="md" />
            </div>
            <div className="animate-float-slow [animation-delay:400ms]">
              <TambolaBall number={25} size="lg" />
            </div>
            <div className="animate-float-slow [animation-delay:800ms]">
              <TambolaBall number={90} size="md" />
            </div>
          </div>
        </div>

        {/* Mini Player Stat Strip */}
        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-saffron-400/20 pt-4 text-xs text-parchment-200/80 md:justify-start">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Trophy className="h-3.5 w-3.5 text-saffron-400" /> {gamesWon} Wins
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Users className="h-3.5 w-3.5 text-emerald-400" /> {gamesPlayed} Games Played
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isFirebaseConfigured
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-saffron-500/15 text-saffron-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isFirebaseConfigured ? 'bg-emerald-400' : 'bg-saffron-400'
              }`}
            />
            {isFirebaseConfigured ? 'Online Ready' : 'Offline Mode Active'}
          </span>
        </div>
      </section>

      {/* 4 Game Modes Grid */}
      <section aria-label="Game modes" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {MODE_CARDS.map((card) => {
          const Icon = card.icon;
          const needsFirebase =
            (card.id === 'online' || card.id === 'friends') && !isFirebaseConfigured;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectMode(card.id)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-saffron-400/30 bg-gradient-to-br ${card.accent} p-5 text-left shadow-ticket transition duration-200 hover:-translate-y-0.5 hover:border-saffron-300/70`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-saffron-400/35 bg-maroon-950/80 text-saffron-300 transition group-hover:scale-105 group-hover:text-saffron-200">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      needsFirebase
                        ? 'border border-amber-400/40 bg-amber-950/70 text-amber-200'
                        : 'border border-saffron-400/25 bg-black/30 text-saffron-200'
                    }`}
                  >
                    {needsFirebase ? 'Setup Needed' : card.badge}
                  </span>
                </div>

                <h3 className="font-display text-lg font-extrabold text-saffron-100 sm:text-xl">
                  {card.title}
                </h3>
                <p className="font-telugu text-xs font-semibold text-saffron-300/85">
                  {card.telugu}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-parchment-200/80 sm:text-sm">
                  {card.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-saffron-400/15 pt-3 text-xs font-bold text-saffron-300">
                <span>Enter Mode</span>
                <span className="transition group-hover:translate-x-1">→</span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Winning Patterns Strip */}
      <section className="gold-frame rounded-2xl p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold tracking-wide text-saffron-200">
          <Trophy className="h-4 w-4 text-saffron-400" />
          Classic Winning Patterns
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {WINNING_PATTERNS.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-saffron-400/20 bg-maroon-950/60 p-3 text-center"
            >
              <p className="text-xs font-extrabold text-parchment-50 sm:text-sm">{p.label}</p>
              <p className="font-telugu text-[11px] text-saffron-300/85">{p.teluguLabel}</p>
              <p className="mt-1 text-[10px] text-parchment-200/60">{p.requiredCount} numbers</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
