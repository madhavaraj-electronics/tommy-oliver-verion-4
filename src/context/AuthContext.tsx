import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const DISPLAY_NAME_KEY = 'workspace_display_name';

export type AccountModalMode = 'signin' | 'signup';

interface AuthResult {
  error: string | null;
  notice?: string | null;
}

interface AuthContextValue {
  user: User | null;
  userId: string | null;
  displayName: string;
  email: string;
  timezone: string;
  loading: boolean;
  isSupabaseConfigured: boolean;
  accountModalOpen: boolean;
  accountModalMode: AccountModalMode;
  openAccountModal: (mode?: AccountModalMode) => void;
  closeAccountModal: () => void;
  signUpDirect: (params: { name: string; email: string; password: string }) => Promise<AuthResult>;
  signIn: (params: { email: string; password: string }) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getDefaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

async function saveProfileRow(params: {
  id: string;
  displayName: string;
  email: string;
  timezone: string;
}): Promise<void> {
  const { error } = await supabase.from('profiles').upsert({
    id: params.id,
    display_name: params.displayName,
    email: params.email,
    timezone: params.timezone,
  });
  // Fallback if the user has not run the migration adding the email column yet.
  if (error && error.message.toLowerCase().includes('email')) {
    await supabase.from('profiles').upsert({
      id: params.id,
      display_name: params.displayName,
      timezone: params.timezone,
    });
  }
}

async function loadProfileName(user: User): Promise<string> {
  const fallback =
    (user.user_metadata?.display_name as string | undefined)?.trim() ||
    user.email?.split('@')[0] ||
    'User';
  try {
    const { data } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();
    const row = data as { display_name?: string | null } | null;
    if (row?.display_name?.trim()) return row.display_name.trim();
  } catch {
    // Use metadata fallback cleanly if profile row is unavailable.
  }
  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const timezone = getDefaultTimezone();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>(
    () => localStorage.getItem(DISPLAY_NAME_KEY) || 'Guest'
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState<AccountModalMode>('signin');

  const applyUserProfile = useCallback(async (nextUser: User | null) => {
    setUser(nextUser);
    if (!nextUser) {
      setDisplayName(localStorage.getItem(DISPLAY_NAME_KEY) || 'Guest');
      return;
    }
    const resolvedName = await loadProfileName(nextUser);
    setDisplayName(resolvedName);
    localStorage.setItem(DISPLAY_NAME_KEY, resolvedName);
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        await applyUserProfile(data.session?.user ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      void applyUserProfile(session?.user ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [applyUserProfile]);

  const openAccountModal = useCallback((mode: AccountModalMode = 'signin') => {
    setAccountModalMode(mode);
    setAccountModalOpen(true);
  }, []);

  const closeAccountModal = useCallback(() => {
    setAccountModalOpen(false);
  }, []);

  const signUpDirect = useCallback(
    async ({
      name,
      email,
      password,
    }: {
      name: string;
      email: string;
      password: string;
    }): Promise<AuthResult> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();

      if (!cleanName) return { error: 'Please enter your name.' };
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { error: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            display_name: cleanName,
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      let activeSession = data.session;
      let activeUser = data.user;

      // Attempt immediate password sign-in if signUp succeeded without returning a session.
      if (!activeSession && activeUser) {
        const signInAttempt = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (!signInAttempt.error && signInAttempt.data.session) {
          activeSession = signInAttempt.data.session;
          activeUser = signInAttempt.data.user;
        }
      }

      if (activeSession && activeUser) {
        await saveProfileRow({
          id: activeUser.id,
          displayName: cleanName,
          email: cleanEmail,
          timezone,
        });
        setUser(activeUser);
        setDisplayName(cleanName);
        localStorage.setItem(DISPLAY_NAME_KEY, cleanName);
        return { error: null };
      }

      // Supabase project still enforces email confirmation on its dashboard.
      return {
        error: null,
        notice:
          'Account created in Supabase, but your Supabase project still has "Confirm email" enabled. Turn it off once in Supabase Dashboard → Authentication → Sign In / Providers → Email to sign in directly without emails.',
      };
    },
    [timezone]
  );

  const signIn = useCallback(
    async ({ email, password }: { email: string; password: string }): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { error: 'Please enter your password.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { error: error.message };
      }
      await applyUserProfile(data.user ?? null);
      return { error: null };
    },
    [applyUserProfile]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const updateDisplayName = useCallback(
    async (name: string): Promise<AuthResult> => {
      const trimmed = name.trim();
      if (!trimmed) return { error: 'Display name cannot be empty.' };

      localStorage.setItem(DISPLAY_NAME_KEY, trimmed);
      setDisplayName(trimmed);

      if (user) {
        await supabase.auth.updateUser({ data: { display_name: trimmed } });
        await saveProfileRow({
          id: user.id,
          displayName: trimmed,
          email: user.email || '',
          timezone,
        });
      }
      return { error: null };
    },
    [user, timezone]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        userId: user?.id ?? null,
        displayName,
        email: user?.email ?? '',
        timezone,
        loading,
        isSupabaseConfigured,
        accountModalOpen,
        accountModalMode,
        openAccountModal,
        closeAccountModal,
        signUpDirect,
        signIn,
        signOut,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
