import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  isSupabaseConfigured,
  registerSupabaseAppStateListener,
  supabase,
} from '@/lib/supabase';
import {
  fetchUserProfile,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  updateUserProfile,
} from '@/services/authService';
import { CurrencyCode, Profile } from '@/types/receipt';

interface AuthContextValue {
  isConfigured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  defaultCurrency: CurrencyCode;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  savePreferences: (updates: {
    full_name?: string;
    default_currency?: CurrencyCode;
    monthly_budget_alert_percent?: number;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [localCurrency, setLocalCurrency] = useState<CurrencyCode>('PKR');

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const data = await fetchUserProfile(userId);
      setProfile(data);
      if (data?.default_currency) {
        setLocalCurrency(data.default_currency);
      }
    } catch {
      // Profile fetch errors shouldn't block auth session hydration
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const stopAppState = registerSupabaseAppStateListener();

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        if (data.session?.user?.id) {
          void loadProfile(data.session.user.id);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      if (nextSession?.user?.id) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      stopAppState();
      authListener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const res = await signUpWithEmail(email, password, fullName);
    // Returns true if email confirmation is required (no active session yet)
    return !res.session;
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setSession(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await loadProfile(session.user.id);
    }
  }, [session?.user?.id, loadProfile]);

  const savePreferences = useCallback(
    async (updates: {
      full_name?: string;
      default_currency?: CurrencyCode;
      monthly_budget_alert_percent?: number;
    }) => {
      if (updates.default_currency) {
        setLocalCurrency(updates.default_currency);
      }
      if (!session?.user?.id) return;
      const updated = await updateUserProfile(session.user.id, updates);
      setProfile(updated);
    },
    [session?.user?.id]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      profile,
      defaultCurrency: profile?.default_currency ?? localCurrency,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      savePreferences,
    }),
    [loading, session, profile, localCurrency, signIn, signUp, signOut, refreshProfile, savePreferences]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
