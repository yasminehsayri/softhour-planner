import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Share,
  Smartphone,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  pullAndMergeCloud,
  sendMagicLinkEmail,
  signOutCloudSync,
  verifyEmailOtpCode,
  type CloudSyncStatus,
} from '../db/cloudSync';

interface CloudSyncModalProps {
  open: boolean;
  status: CloudSyncStatus;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({ open, status, onClose }) => {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [showIphoneGuide, setShowIphoneGuide] = useState(true);

  if (!open) return null;

  const isSignedIn = Boolean(status.userId);

  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setFeedback(null);
    setBusy(true);
    const res = await sendMagicLinkEmail(email);
    setBusy(false);
    if (res.error) {
      setErrorText(res.error);
      return;
    }
    setLinkSent(true);
    setFeedback('Magic Link sent! Check your inbox — tap the link OR type the 6-digit code below.');
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setFeedback(null);
    setBusy(true);
    const res = await verifyEmailOtpCode(email, otpCode);
    setBusy(false);
    if (res.error) {
      setErrorText(res.error);
      return;
    }
    setOtpCode('');
    setFeedback('Signed in! Your PC & iPhone data are now syncing live.');
  };

  const handleManualSync = async (forcePush = false) => {
    setBusy(true);
    setErrorText(null);
    await pullAndMergeCloud(forcePush);
    setBusy(false);
    setFeedback(
      forcePush
        ? 'Uploaded all data from this device to the cloud.'
        : 'Everything is up to date across your devices.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(26, 20, 22, 0.52)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="animate-modal-pop soft-card w-full max-w-[490px] max-h-[90vh] overflow-y-auto p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isSignedIn
                  ? 'rgba(111, 155, 120, 0.16)'
                  : 'rgba(201, 106, 122, 0.14)',
                color: isSignedIn ? 'var(--accent-sage)' : 'var(--accent-rose)',
              }}
            >
              {status.mode === 'offline' ? <CloudOff size={21} /> : <Cloud size={21} />}
            </div>
            <div>
              <h2 className="font-serif-display text-[25px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                PC &amp; iPhone Live Sync
              </h2>
              <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                Real-time Supabase cloud sync — edit anywhere, update everywhere instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
            aria-label="Close Cloud Sync"
          >
            <X size={16} />
          </button>
        </div>

        {/* Status Card */}
        {isSignedIn ? (
          <div className="space-y-4">
            <div
              className="p-4 rounded-2xl space-y-2.5"
              style={{
                backgroundColor: 'rgba(111, 155, 120, 0.12)',
                border: '1px solid rgba(111, 155, 120, 0.35)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold" style={{ color: 'var(--accent-sage)' }}>
                  <CheckCircle2 size={14} />
                  {status.mode === 'syncing'
                    ? 'Syncing changes…'
                    : status.mode === 'offline'
                    ? 'Offline (changes queued)'
                    : 'Live Realtime Connected'}
                </span>
                {status.lastSyncedAt && (
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                    Last sync {status.lastSyncedAt}
                  </span>
                )}
              </div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {status.userEmail}
              </div>
              <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
                {status.syncedCollections} synced collections · Protected by private Row-Level Security.
              </p>
            </div>

            {feedback && (
              <p className="text-[12px] font-medium px-3 py-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--accent-sage)' }}>
                {feedback}
              </p>
            )}
            {(errorText || status.errorMessage) && (
              <p className="text-[12px] font-medium px-3 py-2 rounded-xl bg-red-500/10 text-red-500">
                {errorText || status.errorMessage}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleManualSync(false)}
                className="h-10 px-4 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--accent-sage)',
                  color: '#FFFFFF',
                }}
              >
                <RefreshCw size={14} className={busy ? 'animate-spin' : ''} />
                <span>Sync now</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleManualSync(true)}
                className="h-10 px-4 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <UploadCloud size={14} />
                <span>Push this device</span>
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                await signOutCloudSync();
                setLinkSent(false);
                setFeedback(null);
              }}
              className="w-full h-9 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-red-500/10 text-red-500 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sign out of Cloud Sync</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleSendLink} className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-[12px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  Sign in with Magic Link (no password needed)
                </span>
                <div className="relative">
                  <Mail
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--ink-muted)' }}
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl text-[13.5px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={busy || !email.trim()}
                className="w-full h-11 rounded-xl text-[13px] font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                <Mail size={15} />
                <span>{busy ? 'Sending…' : linkSent ? 'Resend Magic Link' : 'Send Magic Link to Email'}</span>
              </button>
            </form>

            {linkSent && (
              <form
                onSubmit={handleVerifyCode}
                className="p-3.5 rounded-2xl space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  <KeyRound size={13} style={{ color: 'var(--accent-rose)' }} />
                  <span>Using the iPhone Home Screen App? Enter the 6-digit code:</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="flex-1 h-10 px-3 rounded-xl text-[14px] tracking-widest font-bold outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={busy || otpCode.trim().length < 6}
                    className="px-4 h-10 rounded-xl text-[12.5px] font-bold text-white cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: 'var(--accent-sage)' }}
                  >
                    Verify
                  </button>
                </div>
              </form>
            )}

            {feedback && (
              <p className="text-[12px] font-medium px-3 py-2 rounded-xl" style={{ backgroundColor: 'rgba(111, 155, 120, 0.14)', color: 'var(--accent-sage)' }}>
                {feedback}
              </p>
            )}
            {errorText && (
              <p className="text-[12px] font-medium px-3 py-2 rounded-xl bg-red-500/10 text-red-500">
                {errorText}
              </p>
            )}
          </div>
        )}

        {/* iPhone App Install Guide */}
        <div
          className="rounded-2xl p-4 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card-soft)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setShowIphoneGuide((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[12.5px] font-bold" style={{ color: 'var(--ink-primary)' }}>
              <Smartphone size={15} style={{ color: 'var(--accent-rose)' }} />
              Install on iPhone (Full-Screen App)
            </span>
            <span className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
              {showIphoneGuide ? 'Hide' : 'Show'}
            </span>
          </button>

          {showIphoneGuide && (
            <ol className="space-y-1.5 text-[12px] pl-4 list-decimal" style={{ color: 'var(--ink-secondary)' }}>
              <li>
                Open this site in <strong>Safari</strong> on your iPhone.
              </li>
              <li className="flex items-center gap-1 flex-wrap">
                Tap the <Share size={12} className="inline mx-0.5" /> <strong>Share</strong> button, then tap{' '}
                <strong>Add to Home Screen</strong>.
              </li>
              <li>
                Open the new <strong>Softhour</strong> icon on your Home Screen and sign in with the{' '}
                <strong>same email</strong> — every change syncs live between iPhone &amp; PC!
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
};
