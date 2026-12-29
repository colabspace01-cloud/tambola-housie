import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Mail, User as UserIcon } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { validateAccountPassword, validateDisplayName, validateEmail } from '@/core/roomUtils';
import { FirebaseSetupNotice } from '@/components/setup/FirebaseSetupNotice';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  isFirebaseConfigured: boolean;
  loading: boolean;
  authError: string | null;
  onClearError: () => void;
  onLogin: (email: string, password: string) => Promise<boolean>;
  onRegister: (email: string, password: string, displayName: string) => Promise<boolean>;
  onGuest: (displayName?: string) => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
}

type AuthTab = 'login' | 'register' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  isFirebaseConfigured,
  loading,
  authError,
  onClearError,
  onLogin,
  onRegister,
  onGuest,
  onResetPassword,
}) => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setLocalError(null);
    setResetSent(false);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }

    if (tab === 'reset') {
      const ok = await onResetPassword(email);
      if (ok) setResetSent(true);
      return;
    }

    const passErr = validateAccountPassword(password);
    if (passErr) {
      setLocalError(passErr);
      return;
    }

    if (tab === 'register') {
      const nameErr = validateDisplayName(displayName);
      if (nameErr) {
        setLocalError(nameErr);
        return;
      }
      const ok = await onRegister(email, password, displayName);
      if (ok) onClose();
    } else {
      const ok = await onLogin(email, password);
      if (ok) onClose();
    }
  };

  const handleGuest = async () => {
    setLocalError(null);
    const ok = await onGuest(displayName.trim() || undefined);
    if (ok) onClose();
  };

  const activeError = localError || authError;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Player Account"
      subtitle="Sign in for online multiplayer, private rooms & synced history."
      maxWidthClass="max-w-md"
    >
      {!isFirebaseConfigured ? (
        <div className="space-y-4">
          <FirebaseSetupNotice compact />
          <div className="rounded-xl border border-saffron-400/20 bg-maroon-950/60 p-4">
            <label className="mb-1.5 block text-xs font-bold text-saffron-200">
              Continue as Local Guest
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your display name"
              maxLength={32}
              className="mb-3 w-full rounded-xl border border-saffron-400/30 bg-maroon-900 px-3 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
            />
            <button
              type="button"
              onClick={() => void handleGuest()}
              className="gold-button w-full rounded-xl py-2.5 text-sm font-extrabold transition"
            >
              Play as Guest
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-saffron-400/20 bg-maroon-950/70 p-1">
            {(['login', 'register', 'reset'] as AuthTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`rounded-lg py-2 text-xs font-bold capitalize transition ${
                  tab === t ? 'bg-saffron-400 text-maroon-950' : 'text-parchment-200/70 hover:text-saffron-200'
                }`}
              >
                {t === 'reset' ? 'Reset' : t}
              </button>
            ))}
          </div>

          {activeError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-400/50 bg-rose-950/65 p-3 text-xs text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{activeError}</span>
            </div>
          )}

          {resetSent && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/65 p-3 text-xs text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <span>Password reset link sent to your email.</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            {tab === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-saffron-200">
                  Display Name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3 h-4 w-4 text-parchment-200/45" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Srinivas"
                    required
                    maxLength={32}
                    className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 py-2.5 pl-9 pr-3 text-sm text-parchment-50 outline-none focus:border-saffron-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-parchment-200/45" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 py-2.5 pl-9 pr-3 text-sm text-parchment-50 outline-none focus:border-saffron-400"
                />
              </div>
            </div>

            {tab !== 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-saffron-200">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-parchment-200/45" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 py-2.5 pl-9 pr-3 text-sm text-parchment-50 outline-none focus:border-saffron-400"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-button w-full rounded-xl py-2.5 text-sm font-extrabold transition disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : tab === 'login'
                  ? 'Sign In'
                  : tab === 'register'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </button>
          </form>

          <div className="relative py-1 text-center text-[11px] uppercase tracking-wider text-parchment-200/50">
            <span className="bg-maroon-900 px-2">or</span>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGuest()}
            className="maroon-button w-full rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-50"
          >
            Continue as Guest
          </button>
        </div>
      )}
    </Modal>
  );
};
