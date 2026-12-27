import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dbGetAllEntries, dbSet } from './softhourDB';

export type CloudSyncMode =
  | 'unconfigured'
  | 'signed-out'
  | 'connecting'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export interface CloudSyncStatus {
  mode: CloudSyncMode;
  userId: string | null;
  userEmail: string | null;
  lastSyncedAt: string | null;
  syncedCollections: number;
  errorMessage: string | null;
}

const TABLE_NAME = 'softhour_collections';

// Unique per-tab client ID so Realtime ignores our own echo writes
const CLIENT_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

type KeyListener = (payload: unknown) => void;
type StatusListener = (status: CloudSyncStatus) => void;

const keyListeners = new Map<string, Set<KeyListener>>();
const statusListeners = new Set<StatusListener>();
const pendingTimers = new Map<string, number>();
const pendingPayloads = new Map<string, unknown>();

let activeUserId: string | null = null;
let realtimeChannel: RealtimeChannel | null = null;
let initialized = false;

let currentStatus: CloudSyncStatus = {
  mode: isSupabaseConfigured ? 'signed-out' : 'unconfigured',
  userId: null,
  userEmail: null,
  lastSyncedAt: null,
  syncedCollections: 0,
  errorMessage: null,
};

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function updateStatus(patch: Partial<CloudSyncStatus>) {
  currentStatus = { ...currentStatus, ...patch };
  statusListeners.forEach((fn) => fn(currentStatus));
}

export function getCloudSyncStatus(): CloudSyncStatus {
  return currentStatus;
}

export function subscribeCloudSyncStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(currentStatus);
  return () => {
    statusListeners.delete(listener);
  };
}

export function subscribeRemoteCollection(key: string, listener: KeyListener): () => void {
  let set = keyListeners.get(key);
  if (!set) {
    set = new Set<KeyListener>();
    keyListeners.set(key, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      keyListeners.delete(key);
    }
  };
}

function emitRemoteUpdate(key: string, payload: unknown) {
  dbSet(key, payload);
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // IndexedDB safely holds large payloads
  }
  const set = keyListeners.get(key);
  if (set) {
    set.forEach((fn) => fn(payload));
  }
}

async function flushKey(key: string): Promise<void> {
  if (!supabase || !activeUserId) return;
  if (!pendingPayloads.has(key)) return;
  const payload = pendingPayloads.get(key);
  pendingPayloads.delete(key);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    pendingPayloads.set(key, payload);
    updateStatus({ mode: 'offline' });
    return;
  }

  updateStatus({ mode: 'syncing', errorMessage: null });
  const { error } = await supabase.from(TABLE_NAME).upsert(
    {
      user_id: activeUserId,
      collection_key: key,
      payload: payload === undefined ? null : payload,
      client_id: CLIENT_ID,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,collection_key' }
  );

  if (error) {
    pendingPayloads.set(key, payload);
    updateStatus({ mode: 'error', errorMessage: error.message });
    return;
  }

  updateStatus({
    mode: 'synced',
    lastSyncedAt: nowTimeLabel(),
    errorMessage: null,
  });
}

export function pushCollectionToCloud(key: string, value: unknown): void {
  if (!supabase || !activeUserId) return;
  if (!key.startsWith('softhour_')) return;

  pendingPayloads.set(key, value);
  const existing = pendingTimers.get(key);
  if (existing !== undefined) {
    window.clearTimeout(existing);
  }
  const timerId = window.setTimeout(() => {
    pendingTimers.delete(key);
    void flushKey(key);
  }, 350);
  pendingTimers.set(key, timerId);
}

export async function flushPendingCloudWrites(): Promise<void> {
  if (!supabase || !activeUserId) return;
  const keys = Array.from(pendingPayloads.keys());
  for (const key of keys) {
    const t = pendingTimers.get(key);
    if (t !== undefined) {
      window.clearTimeout(t);
      pendingTimers.delete(key);
    }
    await flushKey(key);
  }
}

export async function pullAndMergeCloud(forcePushLocal = false): Promise<void> {
  if (!supabase || !activeUserId) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    updateStatus({ mode: 'offline' });
    return;
  }

  updateStatus({ mode: 'syncing', errorMessage: null });

  try {
    const localEntries = await dbGetAllEntries();
    // Include localStorage softhour_* keys as fallback if IndexedDB hasn't flushed yet
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('softhour_') && localEntries[k] === undefined) {
        try {
          localEntries[k] = JSON.parse(localStorage.getItem(k) || 'null');
        } catch {
          // ignore invalid JSON
        }
      }
    }

    if (forcePushLocal) {
      const rows = Object.entries(localEntries)
        .filter(([k]) => k.startsWith('softhour_'))
        .map(([collection_key, payload]) => ({
          user_id: activeUserId!,
          collection_key,
          payload: payload === undefined ? null : payload,
          client_id: CLIENT_ID,
          updated_at: new Date().toISOString(),
        }));
      if (rows.length > 0) {
        const { error } = await supabase
          .from(TABLE_NAME)
          .upsert(rows, { onConflict: 'user_id,collection_key' });
        if (error) throw error;
      }
      updateStatus({
        mode: 'synced',
        syncedCollections: rows.length,
        lastSyncedAt: nowTimeLabel(),
        errorMessage: null,
      });
      return;
    }

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('collection_key, payload, updated_at')
      .eq('user_id', activeUserId);

    if (error) throw error;

    const remoteMap = new Map<string, unknown>();
    for (const row of data || []) {
      remoteMap.set(row.collection_key, row.payload);
      emitRemoteUpdate(row.collection_key, row.payload);
    }

    // Upload any local-only softhour_* collections so initial sign-in seeds the cloud seamlessly
    const missingInCloud = Object.entries(localEntries)
      .filter(([k]) => k.startsWith('softhour_') && !remoteMap.has(k))
      .map(([collection_key, payload]) => ({
        user_id: activeUserId!,
        collection_key,
        payload: payload === undefined ? null : payload,
        client_id: CLIENT_ID,
        updated_at: new Date().toISOString(),
      }));

    if (missingInCloud.length > 0) {
      const { error: seedError } = await supabase
        .from(TABLE_NAME)
        .upsert(missingInCloud, { onConflict: 'user_id,collection_key' });
      if (seedError) throw seedError;
    }

    updateStatus({
      mode: 'synced',
      syncedCollections: remoteMap.size + missingInCloud.length,
      lastSyncedAt: nowTimeLabel(),
      errorMessage: null,
    });
  } catch (err) {
    updateStatus({
      mode: 'error',
      errorMessage: err instanceof Error ? err.message : 'Cloud sync failed',
    });
  }
}

function stopRealtime() {
  if (supabase && realtimeChannel) {
    void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

function startRealtime(userId: string) {
  if (!supabase) return;
  stopRealtime();

  realtimeChannel = supabase
    .channel(`softhour-sync-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
        filter: `user_id=eq.${userId}`,
      },
      (change) => {
        if (change.eventType === 'INSERT' || change.eventType === 'UPDATE') {
          const row = change.new as {
            collection_key?: string;
            payload?: unknown;
            client_id?: string | null;
          };
          if (!row?.collection_key) return;
          if (row.client_id && row.client_id === CLIENT_ID) return;
          emitRemoteUpdate(row.collection_key, row.payload);
          updateStatus({
            mode: 'synced',
            lastSyncedAt: nowTimeLabel(),
          });
        }
      }
    )
    .subscribe((state) => {
      if (state === 'SUBSCRIBED') {
        updateStatus({ mode: 'synced', errorMessage: null });
      }
    });
}

async function applySession(session: Session | null) {
  const user = session?.user ?? null;
  if (!user) {
    activeUserId = null;
    stopRealtime();
    pendingTimers.forEach((t) => window.clearTimeout(t));
    pendingTimers.clear();
    pendingPayloads.clear();
    updateStatus({
      mode: isSupabaseConfigured ? 'signed-out' : 'unconfigured',
      userId: null,
      userEmail: null,
      syncedCollections: 0,
      errorMessage: null,
    });
    return;
  }

  const isSameUser = activeUserId === user.id;
  activeUserId = user.id;
  updateStatus({
    mode: 'connecting',
    userId: user.id,
    userEmail: user.email ?? null,
    errorMessage: null,
  });

  if (!isSameUser || !realtimeChannel) {
    startRealtime(user.id);
    await pullAndMergeCloud(false);
  }
}

export function initCloudSync(): void {
  if (initialized || !supabase) return;
  initialized = true;

  void supabase.auth.getSession().then(({ data }) => {
    void applySession(data.session);
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    void applySession(session);
  });

  // Catch up cleanly whenever iPhone wakes up or reconnects to Wi-Fi/5G
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      if (activeUserId) {
        void flushPendingCloudWrites().then(() => pullAndMergeCloud(false));
      }
    });
    window.addEventListener('offline', () => {
      if (activeUserId) {
        updateStatus({ mode: 'offline' });
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && activeUserId) {
        void flushPendingCloudWrites().then(() => pullAndMergeCloud(false));
      }
    });
  }
}

export async function sendMagicLinkEmail(email: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Cloud sync is not configured.' };
  const cleaned = email.trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@')) {
    return { error: 'Please enter a valid email address.' };
  }
  const redirectTo = Capacitor.isNativePlatform()
    ? 'softhour://auth-callback'
    : typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : undefined;

  const { error } = await supabase.auth.signInWithOtp({
    email: cleaned,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: true,
    },
  });
  return { error: error ? error.message : null };
}

export async function handleAuthDeepLinkUrl(urlStr: string): Promise<void> {
  if (!supabase || !urlStr) return;
  try {
    const parsed = new URL(urlStr);
    // Support PKCE (?code=...) as well as implicit hash (#access_token=...&refresh_token=...)
    const code = parsed.searchParams.get('code');
    if (code) {
      await supabase.auth.exchangeCodeForSession(code);
      return;
    }
    const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    if (accessToken && refreshToken) {
      await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
    }
  } catch {
    // Ignore malformed deep links
  }
}

export async function verifyEmailOtpCode(
  email: string,
  token: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Cloud sync is not configured.' };
  const cleanedEmail = email.trim().toLowerCase();
  const cleanedToken = token.trim().replace(/\s+/g, '');
  if (!cleanedEmail || cleanedToken.length < 6) {
    return { error: 'Enter the 6-digit code from your email.' };
  }
  const { error } = await supabase.auth.verifyOtp({
    email: cleanedEmail,
    token: cleanedToken,
    type: 'email',
  });
  return { error: error ? error.message : null };
}

export async function signOutCloudSync(): Promise<void> {
  if (!supabase) return;
  await flushPendingCloudWrites();
  await supabase.auth.signOut();
}
