import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, LogOut, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';

const fieldClass =
  'w-full rounded-xl border border-white/[0.12] bg-navy-deep/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20';
const labelClass = 'mb-1.5 block text-xs font-medium text-ink-muted';

export function AccountModal() {
  const {
    user,
    displayName,
    email: accountEmail,
    isSupabaseConfigured,
    accountModalOpen,
    accountModalMode,
    openAccountModal,
    closeAccountModal,
    signUpDirect,
    signIn,
    signOut,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!accountModalOpen) return;
    setError(null);
    setNotice(null);
    setShowPassword(false);
    setPassword('');
    if (accountModalMode === 'signup') {
      setName(displayName !== 'Guest' ? displayName : '');
    }
  }, [accountModalOpen, accountModalMode, displayName]);

  const isSignup = accountModalMode === 'signup';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const result = isSignup
        ? await signUpDirect({ name, email, password })
        : await signIn({ email, password });

      if (result.error) {
        setError(result.error);
      } else if (result.notice) {
        setNotice(result.notice);
      } else {
        setPassword('');
        closeAccountModal();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      closeAccountModal();
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    const initials = (displayName || accountEmail || '?')
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');

    return (
      <Modal
        open={accountModalOpen}
        onClose={closeAccountModal}
        busy={busy}
        size="md"
        title="Your account"
        subtitle="Signed in directly with your email."
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60"
            >
              <LogOut size={14} />
              Sign out
            </button>
            <button
              type="button"
              onClick={closeAccountModal}
              className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow"
            >
              Done
            </button>
          </div>
        }
      >
        <div className="flex flex-col items-center py-2 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 font-display text-xl font-semibold text-accent shadow-glow">
            {initials || '?'}
          </span>
          <h3 className="mt-3 font-display text-lg font-semibold text-ink">{displayName}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-muted">
            <Mail size={13} className="text-ink-faint" />
            {accountEmail}
          </p>
          <Badge tone={isSupabaseConfigured ? 'green' : 'amber'} className="mt-3">
            {isSupabaseConfigured ? 'Saved to Supabase' : 'Preview session (in-memory)'}
          </Badge>
        </div>

        <div className="mt-4 rounded-xl border border-white/[0.08] bg-navy-deep/60 p-3.5 text-xs leading-relaxed text-ink-muted">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <ShieldCheck size={14} className="text-accent" />
            Password protection
          </p>
          <p className="mt-1 text-ink-faint">
            Your password is stored in encrypted/hashed form and never saved as plain text in
            browser storage.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={accountModalOpen}
      onClose={closeAccountModal}
      busy={busy}
      size="md"
      title={isSignup ? 'Create account' : 'Sign in with email'}
      subtitle="No confirmation email — sign in directly and save your account."
      footer={
        <div className="flex w-full items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={closeAccountModal}
            disabled={busy}
            className="rounded-xl border border-white/[0.14] px-4 py-2 text-sm text-ink-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="account-auth-form"
            disabled={busy}
            className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? 'Please wait…' : isSignup ? 'Save & sign in' : 'Sign in'}
          </button>
        </div>
      }
    >
      {/* Mode toggle */}
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-navy-deep/70 p-1">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setNotice(null);
            openAccountModal('signin');
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            !isSignup ? 'bg-accent/20 text-accent' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setNotice(null);
            openAccountModal('signup');
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            isSignup ? 'bg-accent/20 text-accent' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Create account
        </button>
      </div>

      <form id="account-auth-form" onSubmit={handleSubmit} className="space-y-4">
        {isSignup && (
          <div>
            <label htmlFor="auth-name" className={labelClass}>
              Full name *
            </label>
            <div className="relative">
              <UserIcon
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
              />
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={`${fieldClass} pl-10`}
                autoFocus
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className={labelClass}>
            Email address *
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`${fieldClass} pl-10`}
              autoFocus={!isSignup}
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password" className={labelClass}>
            Password *
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
              className={`${fieldClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-faint hover:text-ink"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            Running in preview mode without Supabase keys — accounts are securely hashed in memory
            for this session. Connect your Supabase URL &amp; anon key in environment settings to
            persist accounts in your database.
          </p>
        )}

        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </p>
        )}

        {notice && (
          <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            {notice}
          </p>
        )}
      </form>
    </Modal>
  );
}
