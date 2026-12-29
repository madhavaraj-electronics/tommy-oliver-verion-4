import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Globe, LogIn, LogOut, Mail, Moon, Palette, Shield } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${
        on ? 'bg-accent' : 'bg-white/[0.12]'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${
          on ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

function SettingRow({
  icon: Icon,
  title,
  description,
  control,
}: {
  icon: typeof Bell;
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
        <Icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-ink-faint">{description}</p>
      </div>
      {control}
    </div>
  );
}

export function SettingsPage() {
  const {
    user,
    displayName: authName,
    email,
    timezone,
    isSupabaseConfigured,
    openAccountModal,
    signOut,
    updateDisplayName,
  } = useAuth();

  const [displayName, setDisplayName] = useState(authName);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [notifications, setNotifications] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [aiMemory, setAiMemory] = useState(true);

  useEffect(() => {
    setDisplayName(authName);
  }, [authName]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaved(false);
    setProfileError(null);
    const res = await updateDisplayName(displayName);
    if (res.error) setProfileError(res.error);
    else setProfileSaved(true);
  };

  const initials = (displayName || email || '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const inputClass =
    'rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none';

  return (
    <div className="animate-fade-up">
      <PageHeader title="Settings" subtitle="Your profile, account, appearance and privacy." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 font-display text-2xl font-semibold text-accent shadow-glow">
              {initials || '?'}
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-ink">
              {displayName || 'Your profile'}
            </h2>
            {email && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                <Mail size={12} className="text-ink-faint" />
                {email}
              </p>
            )}
            <Badge tone={user ? (isSupabaseConfigured ? 'green' : 'amber') : 'neutral'} className="mt-3">
              {user
                ? isSupabaseConfigured
                  ? 'Account saved in Supabase'
                  : 'Preview session'
                : 'Guest workspace'}
            </Badge>
          </div>
          <div className="mt-6 space-y-3 border-t border-white/[0.06] pt-5 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-faint">Time zone</span>
              <span className="text-ink-muted">{timezone}</span>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/20"
              >
                <LogOut size={14} />
                Sign out
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openAccountModal('signin')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-ink hover:border-accent/40"
                >
                  <LogIn size={13} />
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAccountModal('signup')}
                  className="rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-navy-deep hover:brightness-110"
                >
                  Create account
                </button>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="px-5 pt-5 pb-1">
              <h2 className="font-display font-semibold text-ink">Profile details</h2>
            </div>
            <form onSubmit={saveProfile} className="space-y-4 px-5 pb-5 pt-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-faint">
                  Display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setProfileSaved(false);
                  }}
                  placeholder="How should we call you?"
                  className={`${inputClass} w-full`}
                />
              </div>
              {profileError && <p className="text-xs text-red-300">{profileError}</p>}
              {profileSaved && <p className="text-xs text-accent">Profile saved.</p>}
              <button
                type="submit"
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-navy-deep transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
              >
                Save profile
              </button>
            </form>
          </Card>

          <Card className="divide-y divide-white/[0.05] overflow-hidden">
            <div className="px-5 pt-5 pb-1">
              <h2 className="font-display font-semibold text-ink">Appearance & notifications</h2>
            </div>
            <SettingRow
              icon={Moon}
              title="Dark theme"
              description="Midnight navy is the default theme."
              control={<Badge tone="accent">Always on</Badge>}
            />
            <SettingRow
              icon={Bell}
              title="Daily reminders"
              description="A nudge each morning with today's tasks."
              control={<Toggle on={notifications} onToggle={() => setNotifications((v) => !v)} />}
            />
            <SettingRow
              icon={Globe}
              title="Weekly digest email"
              description="A Sunday summary of your week."
              control={<Toggle on={weeklyDigest} onToggle={() => setWeeklyDigest((v) => !v)} />}
            />
          </Card>

          <Card className="divide-y divide-white/[0.05] overflow-hidden">
            <div className="px-5 pt-5 pb-1">
              <h2 className="flex items-center gap-2 font-display font-semibold text-ink">
                <Shield size={16} className="text-accent" />
                Privacy & AI
              </h2>
            </div>
            <SettingRow
              icon={Palette}
              title="Assistant memory"
              description="Let the AI remember preferences across chats. Your data is never shared with anyone else."
              control={<Toggle on={aiMemory} onToggle={() => setAiMemory((v) => !v)} />}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
