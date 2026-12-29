import React, { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Crown, Loader2, LogOut, Volume2 } from 'lucide-react';
import { Header } from '@/components/common/Header';
import { Modal } from '@/components/common/Modal';
import { Toast } from '@/components/common/Toast';
import { AuthModal } from '@/components/auth/AuthModal';
import { ProfileDrawer } from '@/components/auth/ProfileDrawer';
import { VoiceSettingsPanel } from '@/components/voice/VoiceSettingsPanel';
import { MainLobby, type LobbyDestination } from '@/components/lobby/MainLobby';
import { OnlineRoomsView } from '@/components/lobby/OnlineRoomsView';
import { FriendsRoomView } from '@/components/lobby/FriendsRoomView';
import { RoomLobbyView } from '@/components/lobby/RoomLobbyView';
import { CurrentNumberDisplay } from '@/components/game/CurrentNumberDisplay';
import { TambolaTicket } from '@/components/game/TambolaTicket';
import { NumberBoard } from '@/components/game/NumberBoard';
import { PreviousNumbersPanel } from '@/components/game/PreviousNumbersPanel';
import { WinningClaimPanel } from '@/components/game/WinningClaimPanel';
import { PlayerListPanel } from '@/components/game/PlayerListPanel';
import { GameControls } from '@/components/game/GameControls';
import { GameResultScreen } from '@/components/game/GameResultScreen';
import { useAuth } from '@/hooks/useAuth';
import { useVoice } from '@/hooks/useVoice';
import { useLocalGame } from '@/hooks/useLocalGame';
import { useOnlineRoom } from '@/hooks/useOnlineRoom';
import type { RoomPlayer } from '@/types/room';
import type { PickerSpeedSeconds, WinningPatternId } from '@/types/tambola';

const LocalGameScreen: React.FC<{
  mode: 'computer' | 'practice';
  playerName: string;
  playerUid: string;
  voice: ReturnType<typeof useVoice>;
  onRecordGame: ReturnType<typeof useAuth>['recordGame'];
  onRecordBogie: () => void;
  onExit: () => void;
  onOpenVoice: () => void;
}> = ({ mode, playerName, playerUid, voice, onRecordGame, onRecordBogie, onExit, onOpenVoice }) => {
  const handlePicked = useCallback(
    (num: number, key: string) => {
      voice.announce(num, key, false);
    },
    [voice],
  );

  const handleWinner = useCallback(
    (msg: string) => {
      voice.announceWinner(msg);
    },
    [voice],
  );

  const handleCompleted = useCallback(
    (summary: {
      id: string;
      mode: 'computer' | 'practice';
      calledCount: number;
      patternsWon: WinningPatternId[];
    }) => {
      onRecordGame({
        id: summary.id,
        mode: summary.mode,
        playedAt: Date.now(),
        calledCount: summary.calledCount,
        patternsWon: summary.patternsWon,
        result: summary.patternsWon.length > 0 ? 'won' : 'completed',
        totalPlayers: 1,
      });
    },
    [onRecordGame],
  );

  const game = useLocalGame({
    mode,
    playerName,
    playerUid,
    onNumberPicked: handlePicked,
    onWinner: handleWinner,
    onGameCompleted: handleCompleted,
    onBogie: onRecordBogie,
  });

  useEffect(() => {
    return () => {
      voice.stopVoice();
      voice.resetGuard();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (game.status === 'completed') {
    return (
      <div className="mx-auto max-w-6xl space-y-5 px-3 py-6 sm:px-6">
        <GameResultScreen
          claims={game.claims}
          calledCount={game.picker.pickedNumbers.length}
          currentUid={playerUid}
          onPlayAgain={() => {
            voice.stopVoice();
            voice.resetGuard();
            game.newGame(false);
          }}
          onReturnLobby={onExit}
        />
        <NumberBoard
          pickedNumbers={game.picker.pickedNumbers}
          currentNumber={game.picker.currentNumber}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-maroon-700/35 bg-maroon-800 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-saffron-200 shadow-sm">
            {mode === 'computer' ? 'Computer Mode' : 'Practice Mode'}
          </span>
          {game.bogies > 0 && (
            <span className="rounded-full border border-rose-600/40 bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              Bogies: {game.bogies}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenVoice}
          className="maroon-button inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
        >
          <Volume2 className="h-3.5 w-3.5 text-saffron-300" />
          Voice Settings
        </button>
      </div>

      <CurrentNumberDisplay
        currentNumber={game.picker.currentNumber}
        calledCount={game.picker.pickedNumbers.length}
        remainingCount={game.picker.remainingCount}
        includeClassicCall={voice.settings.includeClassicCall}
        muted={voice.settings.muted}
        onRepeat={() => {
          if (game.picker.currentNumber !== null) {
            voice.announce(game.picker.currentNumber, `${game.roundId}-${game.picker.currentNumber}`, true);
          }
        }}
        onToggleMute={voice.toggleMute}
      />

      <GameControls
        status={game.status}
        autoPick={game.autoPick}
        intervalSeconds={game.intervalSeconds}
        autoMark={game.autoMark}
        canControlPicker
        isExhausted={game.picker.isExhausted}
        allowNewTicket={mode === 'practice' || game.picker.pickedNumbers.length === 0}
        allowRestart
        onPickNext={() => game.pickNext()}
        onToggleAutoPick={game.toggleAutoPick}
        onTogglePause={game.togglePause}
        onSpeedChange={game.setIntervalSeconds}
        onToggleAutoMark={() => game.setAutoMark((prev) => !prev)}
        onNewTicket={game.regenerateTicket}
        onNewGame={() => {
          voice.stopVoice();
          voice.resetGuard();
          game.newGame(false);
        }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <TambolaTicket
            ticket={game.ticket}
            calledNumbers={game.picker.pickedNumbers}
            currentNumber={game.picker.currentNumber}
            manualMarks={game.manualMarks}
            autoMark={game.autoMark}
            onToggleMark={game.toggleMarkNumber}
            playerName={playerName}
          />
          <PreviousNumbersPanel pickedNumbers={game.picker.pickedNumbers} />
          <WinningClaimPanel
            grid={game.ticket.grid}
            pickedNumbers={game.picker.pickedNumbers}
            claims={game.claims}
            onClaim={(pattern) => {
              game.submitClaim(pattern);
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <NumberBoard
            pickedNumbers={game.picker.pickedNumbers}
            currentNumber={game.picker.currentNumber}
          />
        </div>
      </div>

      {game.lastFeedback && (
        <Toast
          type={game.lastFeedback.type}
          text={game.lastFeedback.text}
          onClose={game.clearFeedback}
        />
      )}
    </div>
  );
};

const RoomRouteScreen: React.FC<{
  auth: ReturnType<typeof useAuth>;
  voice: ReturnType<typeof useVoice>;
  hostPasswords: Record<string, string>;
  onRequireAuth: () => void;
  onLeaveToLobby: () => void;
  onOpenVoice: () => void;
}> = ({ auth, voice, hostPasswords, onRequireAuth, onLeaveToLobby, onOpenVoice }) => {
  const { roomId } = useParams<{ roomId: string }>();
  const cleanRoomId = (roomId ?? '').toUpperCase();
  const uid = auth.firebaseUser?.uid ?? null;
  const hostPasswordOnce = hostPasswords[cleanRoomId];

  const handlePicked = useCallback(
    (num: number, key: string) => {
      voice.announce(num, key, false);
    },
    [voice],
  );
  const handleWinner = useCallback(
    (msg: string) => {
      voice.announceWinner(msg);
    },
    [voice],
  );

  const online = useOnlineRoom({
    roomId: cleanRoomId && uid ? cleanRoomId : null,
    uid,
    onNumberPicked: handlePicked,
    onWinner: handleWinner,
  });

  useEffect(() => {
    return () => {
      voice.stopVoice();
      voice.resetGuard();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!auth.isFirebaseConfigured || !uid) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="gold-frame rounded-3xl p-8">
          <h2 className="font-display text-xl font-bold text-saffron-200">
            Sign In to Enter Room {cleanRoomId}
          </h2>
          <p className="mt-2 text-xs text-parchment-200/80">
            You must be authenticated with Firebase to join or reconnect to a multiplayer room.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {auth.isFirebaseConfigured && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="gold-button rounded-xl px-5 py-2.5 text-sm font-extrabold"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveToLobby}
              className="maroon-button rounded-xl px-5 py-2.5 text-sm font-bold"
            >
              Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleLeave = async () => {
    voice.stopVoice();
    await online.leave();
    onLeaveToLobby();
  };

  if (online.loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-maroon-900">
        <Loader2 className="h-8 w-8 animate-spin text-maroon-700" />
        <p className="text-sm font-semibold">Connecting to room {cleanRoomId}...</p>
      </div>
    );
  }

  if (online.error || !online.room) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="gold-frame rounded-3xl p-8">
          <p className="text-sm font-semibold text-rose-200">
            {online.error || 'Unable to load room.'}
          </p>
          <button
            type="button"
            onClick={onLeaveToLobby}
            className="gold-button mt-5 rounded-xl px-6 py-2.5 text-sm font-extrabold"
          >
            Back to Lobby
          </button>
        </div>
      </div>
    );
  }

  const room = online.room;
  const players = Object.values(room.players) as RoomPlayer[];
  const myTicket = online.myPlayer?.ticket;

  if (room.meta.status === 'waiting') {
    return (
      <>
        <RoomLobbyView
          room={room}
          currentUid={uid}
          isHost={online.isHost}
          hostPasswordOnce={hostPasswordOnce}
          actionBusy={online.actionBusy}
          onToggleReady={() => void online.toggleReady()}
          onStartGame={() => void online.startGame()}
          onLeave={() => void handleLeave()}
        />
        {online.feedback && (
          <Toast
            type={online.feedback.type}
            text={online.feedback.text}
            onClose={online.clearFeedback}
          />
        )}
      </>
    );
  }

  if (room.meta.status === 'completed') {
    return (
      <div className="mx-auto max-w-6xl space-y-5 px-3 py-6 sm:px-6">
        <GameResultScreen
          claims={room.game.claims}
          calledCount={room.game.pickedNumbers.length}
          currentUid={uid}
          onPlayAgain={online.isHost ? () => void online.startGame() : undefined}
          onReturnLobby={() => void handleLeave()}
          title={`${room.meta.name} — Results`}
        />
        <NumberBoard
          pickedNumbers={room.game.pickedNumbers}
          currentNumber={room.game.currentNumber}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-maroon-800 px-3 py-1 text-[11px] font-bold text-saffron-200 shadow-sm">
            {room.meta.name}
          </span>
          <span className="rounded-full border border-maroon-700/30 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-maroon-900 shadow-sm">
            {room.meta.roomId}
          </span>
          {online.hostOffline && !online.isHost && (
            <button
              type="button"
              disabled={online.actionBusy}
              onClick={() => void online.requestHostTakeover()}
              className="gold-button inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold"
            >
              <Crown className="h-3 w-3" />
              Host Offline — Claim Host
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenVoice}
            className="maroon-button inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold"
          >
            <Volume2 className="h-3.5 w-3.5 text-saffron-300" />
            Voice
          </button>
          <button
            type="button"
            onClick={() => void handleLeave()}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-600/40 bg-rose-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Leave
          </button>
        </div>
      </div>

      <CurrentNumberDisplay
        currentNumber={room.game.currentNumber}
        calledCount={room.game.pickedNumbers.length}
        remainingCount={room.game.remainingCount}
        includeClassicCall={voice.settings.includeClassicCall}
        muted={voice.settings.muted}
        onRepeat={() => {
          if (room.game.currentNumber !== null) {
            voice.announce(
              room.game.currentNumber,
              `${cleanRoomId}-r${room.game.roundNumber}-${room.game.currentNumber}`,
              true,
            );
          }
        }}
        onToggleMute={voice.toggleMute}
      />

      <GameControls
        status={room.game.paused ? 'paused' : room.meta.status}
        autoPick={room.game.autoPick}
        intervalSeconds={room.game.intervalSeconds}
        autoMark={online.autoMark}
        canControlPicker={online.isHost}
        isExhausted={room.game.remainingCount <= 0}
        onPickNext={() => void online.pickNext()}
        onToggleAutoPick={() => void online.updateControls({ autoPick: !room.game.autoPick })}
        onTogglePause={() => void online.updateControls({ paused: !room.game.paused })}
        onSpeedChange={(speed: PickerSpeedSeconds) =>
          void online.updateControls({ intervalSeconds: speed })
        }
        onToggleAutoMark={() => online.setAutoMark((prev) => !prev)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {myTicket ? (
            <TambolaTicket
              ticket={myTicket}
              calledNumbers={room.game.pickedNumbers}
              currentNumber={room.game.currentNumber}
              manualMarks={online.manualMarks}
              autoMark={online.autoMark}
              onToggleMark={online.toggleMarkNumber}
              playerName={online.myPlayer?.displayName}
            />
          ) : (
            <div className="gold-frame rounded-2xl p-6 text-center text-sm text-parchment-200/75">
              Waiting for host ticket assignment...
            </div>
          )}

          <PreviousNumbersPanel pickedNumbers={room.game.pickedNumbers} />

          {myTicket && (
            <WinningClaimPanel
              grid={myTicket.grid}
              pickedNumbers={room.game.pickedNumbers}
              claims={room.game.claims}
              busy={online.actionBusy}
              onClaim={(pattern) => void online.submitClaim(pattern)}
            />
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <NumberBoard
            pickedNumbers={room.game.pickedNumbers}
            currentNumber={room.game.currentNumber}
          />
          <PlayerListPanel
            players={players}
            maxPlayers={room.meta.maxPlayers}
            currentUid={uid}
          />
        </div>
      </div>

      {online.feedback && (
        <Toast
          type={online.feedback.type}
          text={online.feedback.text}
          onClose={online.clearFeedback}
        />
      )}
    </div>
  );
};

function AppShell() {
  const auth = useAuth();
  const voice = useVoice();
  const navigate = useNavigate();
  const location = useLocation();
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [hostPasswords, setHostPasswords] = useState<Record<string, string>>({});

  // Android hardware back button handling via Capacitor
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (voiceModalOpen) {
        setVoiceModalOpen(false);
      } else if (authModalOpen) {
        setAuthModalOpen(false);
      } else if (profileOpen) {
        setProfileOpen(false);
      } else if (location.pathname !== '/') {
        navigate('/');
      } else {
        void CapApp.exitApp();
      }
    });
    return () => {
      void listenerPromise.then((h) => h.remove());
    };
  }, [voiceModalOpen, authModalOpen, profileOpen, location.pathname, navigate]);

  const handleSelectMode = (mode: LobbyDestination) => {
    navigate(`/${mode}`);
  };

  const handleEnterRoom = (roomId: string, hostPasswordOnce?: string) => {
    if (hostPasswordOnce) {
      setHostPasswords((prev) => ({ ...prev, [roomId]: hostPasswordOnce }));
    }
    navigate(`/room/${roomId}`);
  };

  const subtitle =
    location.pathname === '/'
      ? 'Traditional Housie'
      : location.pathname.startsWith('/computer')
        ? 'Play with Computer'
        : location.pathname.startsWith('/practice')
          ? 'Practice Mode'
          : location.pathname.startsWith('/online')
            ? 'Online Multiplayer'
            : location.pathname.startsWith('/friends')
              ? 'Friends Private Rooms'
              : location.pathname.startsWith('/room/')
                ? `Room ${location.pathname.replace('/room/', '')}`
                : 'Traditional Housie';

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        subtitle={subtitle}
        showBack={location.pathname !== '/'}
        onBack={() => {
          voice.stopVoice();
          navigate('/');
        }}
        muted={voice.settings.muted}
        onToggleMute={voice.toggleMute}
        onOpenVoice={() => setVoiceModalOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        profile={auth.profile}
        isFirebaseConfigured={auth.isFirebaseConfigured}
        isAuthenticated={auth.isAuthenticated}
      />

      <main className="flex-1 pb-8">
        <Routes>
          <Route
            path="/"
            element={
              <MainLobby
                onSelectMode={handleSelectMode}
                onOpenVoice={() => setVoiceModalOpen(true)}
                isFirebaseConfigured={auth.isFirebaseConfigured}
                gamesPlayed={auth.stats.gamesPlayed}
                gamesWon={auth.stats.gamesWon}
              />
            }
          />
          <Route
            path="/computer"
            element={
              <LocalGameScreen
                mode="computer"
                playerName={auth.profile.displayName}
                playerUid={auth.profile.uid}
                voice={voice}
                onRecordGame={auth.recordGame}
                onRecordBogie={auth.recordBogie}
                onExit={() => navigate('/')}
                onOpenVoice={() => setVoiceModalOpen(true)}
              />
            }
          />
          <Route
            path="/practice"
            element={
              <LocalGameScreen
                mode="practice"
                playerName={auth.profile.displayName}
                playerUid={auth.profile.uid}
                voice={voice}
                onRecordGame={auth.recordGame}
                onRecordBogie={auth.recordBogie}
                onExit={() => navigate('/')}
                onOpenVoice={() => setVoiceModalOpen(true)}
              />
            }
          />
          <Route
            path="/online"
            element={
              <OnlineRoomsView
                isFirebaseConfigured={auth.isFirebaseConfigured}
                isAuthenticated={auth.isAuthenticated}
                profile={auth.profile}
                onRequireAuth={() => setAuthModalOpen(true)}
                onEnterRoom={(roomId) => handleEnterRoom(roomId)}
              />
            }
          />
          <Route
            path="/friends"
            element={
              <FriendsRoomView
                isFirebaseConfigured={auth.isFirebaseConfigured}
                isAuthenticated={auth.isAuthenticated}
                profile={auth.profile}
                onRequireAuth={() => setAuthModalOpen(true)}
                onEnterRoom={handleEnterRoom}
              />
            }
          />
          <Route
            path="/room/:roomId"
            element={
              <RoomRouteScreen
                auth={auth}
                voice={voice}
                hostPasswords={hostPasswords}
                onRequireAuth={() => setAuthModalOpen(true)}
                onLeaveToLobby={() => navigate('/')}
                onOpenVoice={() => setVoiceModalOpen(true)}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-maroon-700/20 bg-maroon-900 px-4 py-3 text-center text-[11px] text-parchment-200/80">
        Tambola Housie • Free-to-Play Traditional 1–90 Game • Telugu &amp; English Voice • No real-money gambling or betting
      </footer>

      {/* Voice Settings Modal */}
      <Modal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        title="Voice Announcements"
        subtitle="Configure Telugu (తెలుగు) and English automatic calling"
        maxWidthClass="max-w-md"
      >
        <VoiceSettingsPanel
          settings={voice.settings}
          isSupported={voice.isSupported}
          hasTeluguVoice={voice.hasTeluguVoice}
          teluguVoices={voice.teluguVoices}
          englishVoices={voice.englishVoices}
          onChange={voice.updateSettings}
          onTest={voice.testVoice}
        />
      </Modal>

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        isFirebaseConfigured={auth.isFirebaseConfigured}
        loading={auth.loading}
        authError={auth.authError}
        onClearError={auth.clearError}
        onLogin={auth.login}
        onRegister={auth.register}
        onGuest={auth.loginGuest}
        onResetPassword={auth.sendResetEmail}
      />

      {/* Profile & Game History Modal */}
      <ProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={auth.profile}
        stats={auth.stats}
        history={auth.history}
        isAuthenticated={auth.isAuthenticated}
        isFirebaseConfigured={auth.isFirebaseConfigured}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={auth.logout}
        onSaveProfile={auth.updateProfileInfo}
        onClearLocalHistory={auth.resetLocalHistory}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
