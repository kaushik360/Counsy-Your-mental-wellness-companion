import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { User } from '../types';

export interface AuthResponse {
  success: boolean;
  message?: string;
  user?: User;
  requiresVerification?: boolean;
}

/** sessionStorage key where index.tsx keeps the tokens from an email verification link. */
export const EMAIL_LINK_STORAGE_KEY = 'counsy_email_link';

// Email links (verification, password reset) return to the site root. index.tsx moves
// the tokens out of the URL hash before the hash router starts.
const siteRoot = () => `${window.location.origin}/`;

export const avatarFor = (seed: string) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;

/** Usernames: lowercase letters, numbers, dot and underscore, 3 to 20 characters. */
export const normalizeUsername = (raw: string) =>
  raw.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 20);

type ProfileRow = {
  id: string;
  username: string;
  name: string;
  avatar_url: string | null;
  created_at: string;
};

const toUser = (authUser: SupabaseUser, profile: ProfileRow): User => ({
  id: authUser.id,
  email: authUser.email || '',
  username: profile.username,
  name: profile.name,
  avatarUrl: profile.avatar_url || avatarFor(profile.username),
  joinedDate: authUser.created_at,
});

/**
 * Make sure a signed-in user has a profile row (and a streak row).
 *
 * The profile is created from the details given at sign-up the first time the user
 * has a session (straight after sign-up, after the verification link, or at first
 * login). Profiles are private under row-level security, so a username can't be
 * checked in advance: if it was taken in the meantime, a few digits are added
 * instead of failing the sign-up.
 */
const ensureProfile = async (authUser: SupabaseUser): Promise<ProfileRow | null> => {
  const { data: existing, error: readError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();
  if (existing) return existing as ProfileRow;
  if (readError) {
    console.error('Could not load profile:', readError.message);
    return null;
  }

  const meta = authUser.user_metadata || {};
  let base = normalizeUsername(String(meta.username || authUser.email?.split('@')[0] || ''));
  if (base.length < 3) base = `${base}user`.slice(0, 20);
  const name = String(meta.name || base).trim().slice(0, 60) || base;

  for (let attempt = 0; attempt < 5; attempt++) {
    const username = attempt === 0 ? base : `${base.slice(0, 15)}${Math.floor(1000 + Math.random() * 9000)}`;
    const { data, error } = await supabase
      .from('profiles')
      .insert({ id: authUser.id, username, name, avatar_url: meta.avatar_url || avatarFor(username) })
      .select('*')
      .single();

    if (data && !error) {
      const { error: streakError } = await supabase.from('streaks').insert({ user_id: authUser.id });
      if (streakError && streakError.code !== '23505') console.error('Could not create streaks:', streakError.message);
      return data as ProfileRow;
    }

    if (error?.code !== '23505') {
      console.error('Could not create profile:', error?.message);
      return null;
    }

    // Unique violation: either the username is taken, or the profile was just
    // created by a parallel call. Check for the second case before retrying.
    const { data: again } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
    if (again) return again as ProfileRow;
  }
  return null;
};

// Sign up with email and password
export const signUp = async (
  email: string,
  password: string,
  username: string,
  name: string
): Promise<AuthResponse> => {
  try {
    const cleanUsername = normalizeUsername(username);
    if (cleanUsername.length < 3) {
      return { success: false, message: 'Usernames need at least 3 letters or numbers.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: siteRoot(),
        data: {
          username: cleanUsername,
          name: name.trim().slice(0, 60) || cleanUsername,
          avatar_url: avatarFor(cleanUsername),
        },
      },
    });

    if (error) {
      if (/already registered/i.test(error.message)) {
        return { success: false, message: 'This email is already registered. Try logging in instead.' };
      }
      return { success: false, message: error.message };
    }
    if (!data.user) return { success: false, message: 'Could not create your account. Please try again.' };

    // With email confirmation on, Supabase hides whether an email is already registered:
    // it returns a user with no identities and sends no email.
    if (!data.session && data.user.identities && data.user.identities.length === 0) {
      return { success: false, message: 'This email is already registered. Try logging in instead.' };
    }

    // No session means the user must click the verification link first
    if (!data.session) {
      return {
        success: true,
        message: `Verification email sent to ${email.trim()}. Please check your inbox and spam folder.`,
        requiresVerification: true,
      };
    }

    const profile = await ensureProfile(data.user);
    if (!profile) return { success: false, message: 'Your account was created, but we could not set up your profile. Please log in.' };
    return { success: true, user: toUser(data.user, profile) };
  } catch (error: any) {
    console.error('Signup error:', error?.message);
    return { success: false, message: error?.message || 'Failed to create account' };
  }
};

// Sign in with email and password
export const signIn = async (email: string, password: string): Promise<AuthResponse> => {
  try {
    if (!email.includes('@')) {
      return { success: false, message: 'Please use your email address to log in.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });

    if (error) {
      if (/email not confirmed/i.test(error.message)) {
        return {
          success: false,
          message: 'Please verify your email address first. Check your inbox for the verification link.',
          requiresVerification: true,
        };
      }
      if (/invalid login credentials/i.test(error.message)) {
        return { success: false, message: 'Invalid email or password. Please check your details.' };
      }
      return { success: false, message: error.message };
    }
    if (!data.user) return { success: false, message: 'Login failed. Please try again.' };

    const profile = await ensureProfile(data.user);
    if (!profile) return { success: false, message: 'Could not load your profile. Please try again.' };
    return { success: true, user: toUser(data.user, profile) };
  } catch (error: any) {
    console.error('Login error:', error?.message);
    return { success: false, message: error?.message || 'Login failed' };
  }
};

// Sign out
export const signOut = async (): Promise<void> => {
  await supabase.auth.signOut();
};

// Get the signed-in user (creating their profile on first use)
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const profile = await ensureProfile(session.user);
    return profile ? toUser(session.user, profile) : null;
  } catch (error: any) {
    console.error('Get current user error:', error?.message);
    return null;
  }
};

// Send a password reset email.
// The link returns to the site root; index.tsx spots the recovery tokens and
// opens the Reset Password page (the app uses hash routing, so the tokens can't
// be appended to a /#/route URL).
export const sendPasswordReset = async (email: string): Promise<AuthResponse> => {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: siteRoot() });
    if (error) throw error;
    return {
      success: true,
      message: `If an account exists for ${email}, we've sent a password reset link. Check your inbox and spam folder.`,
    };
  } catch (error: any) {
    console.error('Password reset error:', error?.message);
    return { success: false, message: error?.message || 'Could not send the reset email. Please try again.' };
  }
};

// Set a new password for the signed-in (or recovering) user.
export const updatePassword = async (newPassword: string): Promise<AuthResponse> => {
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return { success: true, message: 'Your password has been updated.' };
  } catch (error: any) {
    console.error('Update password error:', error?.message);
    return { success: false, message: error?.message || 'Could not update your password.' };
  }
};

// Resend email verification
export const resendVerification = async (email: string): Promise<AuthResponse> => {
  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: siteRoot() },
    });
    if (error) throw error;
    return { success: true, message: 'Verification email sent! Please check your inbox.' };
  } catch (error: any) {
    console.error('Resend verification error:', error?.message);
    return { success: false, message: error?.message || 'Failed to resend verification email' };
  }
};

// Finish signing in after the user clicks the verification link in their email.
export const handleEmailVerification = async (): Promise<AuthResponse> => {
  try {
    let stored: { access_token?: string; refresh_token?: string; error?: string } | null = null;
    try {
      const raw = sessionStorage.getItem(EMAIL_LINK_STORAGE_KEY);
      sessionStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
      stored = raw ? JSON.parse(raw) : null;
    } catch {
      stored = null;
    }

    if (stored?.error) {
      return { success: false, message: 'This email link is invalid or has expired. Try logging in, or request a new link.' };
    }
    if (stored?.access_token && stored.refresh_token) {
      const { error } = await supabase.auth.setSession({
        access_token: stored.access_token,
        refresh_token: stored.refresh_token,
      });
      if (error) throw error;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { success: false, message: 'Your email may already be verified. Please log in.' };
    }

    const profile = await ensureProfile(session.user);
    if (!profile) return { success: false, message: 'Could not set up your profile. Please log in.' };
    return { success: true, user: toUser(session.user, profile) };
  } catch (error: any) {
    console.error('Email verification error:', error?.message);
    return { success: false, message: error?.message || 'Email verification failed' };
  }
};

export const updateProfile = async (userId: string, updates: {
  name?: string;
  avatar_url?: string;
}): Promise<AuthResponse> => {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw error;
    if (!profile) throw new Error('Profile not found');

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) throw new Error('You are signed out. Please log in again.');

    return { success: true, user: toUser(authUser, profile as ProfileRow) };
  } catch (error: any) {
    console.error('Update profile error:', error?.message);
    return { success: false, message: error?.message || 'Failed to update profile' };
  }
};

/**
 * Permanently delete the signed-in user's account and all their data.
 * Uses the delete_my_account() database function from supabase-setup.sql.
 * If that function hasn't been added yet, it deletes all of the user's data
 * instead and says the login itself still exists.
 */
export const deleteAccount = async (): Promise<AuthResponse> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return { success: false, message: 'Please log in again first.' };

    const { error } = await supabase.rpc('delete_my_account');
    if (!error) {
      await supabase.auth.signOut().catch(() => undefined);
      return { success: true, message: 'Your account and all your data have been deleted.' };
    }

    console.error('delete_my_account failed, deleting data instead:', error.message);
    const id = session.user.id;
    const results = await Promise.all([
      supabase.from('journal_entries').delete().eq('user_id', id),
      supabase.from('mood_entries').delete().eq('user_id', id),
      supabase.from('chat_messages').delete().eq('user_id', id),
    ]);
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    await supabase.auth.signOut().catch(() => undefined);
    return {
      success: true,
      message: 'Your journal, moods and chats have been deleted. To remove your login too, email kaushikmendhe360@gmail.com.',
    };
  } catch (error: any) {
    console.error('Delete account error:', error?.message);
    return { success: false, message: error?.message || 'Could not delete your account. Please try again.' };
  }
};
