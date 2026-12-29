import {
  createClient,
  type AuthChangeEvent,
  type Session,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

interface MockProfile {
  id: string;
  display_name: string | null;
  email: string | null;
  timezone: string;
  created_at: string;
}

interface MockAccount {
  user: User;
  passwordHash: string;
  salt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPreviewPassword(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) ?? []
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

function createMockSupabase(): SupabaseClient {
  console.warn(
    '[Workspace] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — using in-memory preview auth store.'
  );

  let currentSession: Session | null = null;
  const accounts = new Map<string, MockAccount>();
  const profiles = new Map<string, MockProfile>();
  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

  const notify = (event: AuthChangeEvent, session: Session | null) => {
    listeners.forEach((cb) => cb(event, session));
  };

  const buildSession = (user: User): Session => ({
    access_token: `preview-${crypto.randomUUID()}`,
    refresh_token: `preview-refresh-${crypto.randomUUID()}`,
    expires_in: 3600,
    token_type: 'bearer',
    user,
  });

  const mock = {
    auth: {
      getSession: async () => ({ data: { session: currentSession }, error: null }),
      getUser: async () => ({ data: { user: currentSession?.user ?? null }, error: null }),
      onAuthStateChange: (cb: (event: AuthChangeEvent, session: Session | null) => void) => {
        listeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(cb);
              },
            },
          },
        };
      },
      signUp: async ({
        email,
        password,
        options,
      }: {
        email: string;
        password: string;
        options?: { data?: { display_name?: string } };
      }) => {
        const normalizedEmail = email.trim().toLowerCase();
        if (accounts.has(normalizedEmail)) {
          return {
            data: { user: null, session: null },
            error: { message: 'An account with this email already exists. Please sign in.' },
          };
        }

        const now = new Date().toISOString();
        const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
        const passwordHash = await hashPreviewPassword(password, salt);
        const displayName =
          options?.data?.display_name?.trim() || normalizedEmail.split('@')[0] || 'User';

        const user = {
          id: `preview-${crypto.randomUUID()}`,
          app_metadata: {},
          user_metadata: { display_name: displayName },
          aud: 'authenticated',
          created_at: now,
          email: normalizedEmail,
        } as User;

        accounts.set(normalizedEmail, { user, passwordHash, salt });
        profiles.set(user.id, {
          id: user.id,
          display_name: displayName,
          email: normalizedEmail,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          created_at: now,
        });

        currentSession = buildSession(user);
        notify('SIGNED_IN', currentSession);
        return { data: { user, session: currentSession }, error: null };
      },
      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        const normalizedEmail = email.trim().toLowerCase();
        const account = accounts.get(normalizedEmail);
        if (!account) {
          return {
            data: { user: null, session: null },
            error: { message: 'No account found for this email yet. Switch to Create account.' },
          };
        }
        const attemptHash = await hashPreviewPassword(password, account.salt);
        if (attemptHash !== account.passwordHash) {
          return {
            data: { user: null, session: null },
            error: { message: 'Incorrect email or password.' },
          };
        }
        currentSession = buildSession(account.user);
        notify('SIGNED_IN', currentSession);
        return { data: { user: account.user, session: currentSession }, error: null };
      },
      signOut: async () => {
        currentSession = null;
        notify('SIGNED_OUT', null);
        return { error: null };
      },
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      updateUser: async (attrs: { data?: { display_name?: string } }) => {
        if (currentSession?.user && attrs.data?.display_name) {
          currentSession.user = {
            ...currentSession.user,
            user_metadata: {
              ...currentSession.user.user_metadata,
              display_name: attrs.data.display_name,
            },
          };
        }
        return { data: { user: currentSession?.user ?? null }, error: null };
      },
    },
    from: (table: string) => ({
      select: () => ({
        eq: (_col: string, val: string) => ({
          maybeSingle: async () => ({
            data: table === 'profiles' ? profiles.get(val) ?? null : null,
            error: null,
          }),
        }),
      }),
      upsert: async (values: Partial<MockProfile> & { id: string }) => {
        if (table === 'profiles') {
          const existing = profiles.get(values.id) ?? {
            id: values.id,
            display_name: null,
            email: null,
            timezone: 'UTC',
            created_at: new Date().toISOString(),
          };
          profiles.set(values.id, { ...existing, ...values });
        }
        return { data: null, error: null };
      },
      update: (values: Partial<MockProfile>) => ({
        eq: async (_col: string, val: string) => {
          if (table === 'profiles') {
            const existing = profiles.get(val) ?? {
              id: val,
              display_name: null,
              email: null,
              timezone: 'UTC',
              created_at: new Date().toISOString(),
            };
            profiles.set(val, { ...existing, ...values });
          }
          return { data: null, error: null };
        },
      }),
    }),
  };

  return mock as unknown as SupabaseClient;
}

export const supabase: SupabaseClient =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : createMockSupabase();
