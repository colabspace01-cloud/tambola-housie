import React from 'react';
import { Database, ShieldAlert } from 'lucide-react';
import { FIREBASE_MISSING_KEYS } from '@/services/firebase';

interface FirebaseSetupNoticeProps {
  compact?: boolean;
}

export const FirebaseSetupNotice: React.FC<FirebaseSetupNoticeProps> = ({ compact = false }) => {
  return (
    <div className="rounded-2xl border border-amber-400/40 bg-amber-950/55 p-4 text-left text-amber-100">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div className="space-y-2 text-xs leading-relaxed">
          <p className="text-sm font-bold text-amber-200">
            Firebase Not Configured Yet
          </p>
          <p>
            Computer Mode, Practice Mode, Telugu &amp; English Voice, and Ticket Generation work
            completely offline right now. To enable Online Multiplayer, Friends Private Rooms, and
            Cloud Authentication, add your Firebase project credentials to <code className="rounded bg-black/30 px-1 py-0.5 font-mono">.env</code> and deploy the Realtime Database rules &amp; Cloud Functions.
          </p>
          {!compact && (
            <>
              <div className="rounded-xl border border-amber-400/20 bg-black/30 p-3 font-mono text-[11px] text-amber-200/90">
                <p className="mb-1 flex items-center gap-1.5 font-sans font-bold text-amber-300">
                  <Database className="h-3.5 w-3.5" /> Missing keys in .env:
                </p>
                {FIREBASE_MISSING_KEYS.map((k) => (
                  <div key={k}>• {k}</div>
                ))}
              </div>
              <p className="text-amber-200/80">
                Copy <code className="rounded bg-black/30 px-1">.env.example</code> to{' '}
                <code className="rounded bg-black/30 px-1">.env</code> and follow{' '}
                <strong className="text-amber-100">FIREBASE_SETUP.md</strong>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
