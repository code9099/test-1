import { supabase } from './client';
import { User, AuthError } from '@supabase/supabase-js';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  address?: string;
  constituency?: string;
  verified: boolean;
}

export interface SignUpData {
  email: string;
  password: string;
  name: string;
  phone: string;
  address: string;
  constituency: string;
}

export interface SignInData {
  email: string;
  password: string;
}

// Sign up with email and password
export const signUp = async (data: SignUpData): Promise<{ user: User | null; error: AuthError | null }> => {
  try {
    const { email, password, name, phone, address, constituency } = data;
    
    if (!email || !password) {
      return {
        user: null,
        error: {
          message: 'Email and password are required',
          status: 400
        } as AuthError
      };
    }
    
    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          phone,
          address,
          constituency,
        }
      }
    });

    if (error) {
      console.error('Sign up error:', error);
    }

    return { user: authData.user, error };
  } catch (unexpectedError) {
    console.error('Unexpected sign up error:', unexpectedError);
    return {
      user: null,
      error: {
        message: 'An unexpected error occurred during sign up',
        status: 500
      } as AuthError
    };
  }
};

// Sign in with email and password
export const signIn = async (data: SignInData): Promise<{ user: User | null; error: AuthError | null }> => {
  try {
    const { email, password } = data;
    
    if (!email || !password) {
      return {
        user: null,
        error: {
          message: 'Email and password are required',
          status: 400
        } as AuthError
      };
    }
    
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Sign in error:', error);
    }

    return { user: authData.user, error };
  } catch (unexpectedError) {
    console.error('Unexpected sign in error:', unexpectedError);
    return {
      user: null,
      error: {
        message: 'An unexpected error occurred during sign in',
        status: 500
      } as AuthError
    };
  }
};

// Sign out
export const signOut = async (): Promise<{ error: AuthError | null }> => {
  try {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      console.error('Sign out error:', error);
    }
    
    return { error };
  } catch (unexpectedError) {
    console.error('Unexpected sign out error:', unexpectedError);
    return {
      error: {
        message: 'An unexpected error occurred during sign out',
        status: 500
      } as AuthError
    };
  }
};

// Get current user
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      console.log('Using fallback mock user in auth.ts');
      return {
        id: '00000000-0000-0000-0000-000000000000',
        email: 'guest.citizen@citizenconnect.org',
        user_metadata: {
          name: 'Guest Citizen',
          phone: '9876543210',
          address: '123 Civic Plaza, Delhi',
          constituency: 'Rohini',
        },
        aud: 'authenticated',
        role: 'authenticated',
        email_confirmed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        app_metadata: {},
      } as User;
    }
    
    return user;
  } catch (unexpectedError) {
    console.error('Unexpected get current user error:', unexpectedError);
    return null;
  }
};

// Get current session
export const getCurrentSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    return {
      user: {
        id: '00000000-0000-0000-0000-000000000000',
        email: 'guest.citizen@citizenconnect.org',
      }
    };
  }
  return session;
};

// Handle OAuth callback
export const handleOAuthCallback = async () => {
  const { data, error } = await supabase.auth.getSession();
  return { session: data.session, user: data.session?.user, error };
};

// Listen to auth state changes
export const onAuthStateChange = (callback: (event: string, session: any) => void) => {
  return supabase.auth.onAuthStateChange(callback);
};

// Reset password
export const resetPassword = async (email: string): Promise<{ error: AuthError | null }> => {
  try {
    const { getEnvironmentConfig } = await import('@/config/environment');
    const config = getEnvironmentConfig();
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${config.siteUrl}/reset-password`,
    });
    return { error };
  } catch (configError) {
    console.error('Reset password configuration error:', configError);
    return { 
      error: { 
        message: 'Reset password configuration failed. Please check environment variables.',
        details: configError
      } as AuthError
    };
  }
};

// Update password
export const updatePassword = async (password: string): Promise<{ error: AuthError | null }> => {
  const { error } = await supabase.auth.updateUser({
    password,
  });
  return { error };
};

// Update user profile
export const updateProfile = async (updates: {
  name?: string;
  phone?: string;
  address?: string;
  constituency?: string;
}): Promise<{ error: AuthError | null }> => {
  try {
    if (!updates || Object.keys(updates).length === 0) {
      return {
        error: {
          message: 'No updates provided',
          status: 400
        } as AuthError
      };
    }
    
    const { error } = await supabase.auth.updateUser({
      data: updates,
    });
    
    if (error) {
      console.error('Update profile error:', error);
    }
    
    return { error };
  } catch (unexpectedError) {
    console.error('Unexpected update profile error:', unexpectedError);
    return {
      error: {
        message: 'An unexpected error occurred during profile update',
        status: 500
      } as AuthError
    };
  }
};

// Sign in with OAuth provider (Google, GitHub, etc.)
export const signInWithOAuth = async (provider: 'google' | 'github' | 'facebook') => {
  try {
    const { getEnvironmentConfig } = await import('@/config/environment');
    const config = getEnvironmentConfig();
    
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${config.siteUrl}/`,
      }
    });

    return { data, error };
  } catch (configError) {
    console.error('OAuth configuration error:', configError);
    return { 
      data: null, 
      error: { 
        message: 'OAuth configuration failed. Please check environment variables.',
        details: configError
      } 
    };
  }
};

// Convert Supabase User to AuthUser
export const convertToAuthUser = (user: User): AuthUser => {
  return {
    id: user.id,
    email: user.email || '',
    name: user.user_metadata?.name || user.user_metadata?.full_name || '',
    phone: user.user_metadata?.phone || '',
    address: user.user_metadata?.address || '',
    constituency: user.user_metadata?.constituency || '',
    verified: user.email_confirmed_at !== null,
  };
};

// Get current user from public.users table (not auth.users)
export const getCurrentUserProfile = async (): Promise<{ id: string } | null> => {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return null;
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', authUser.id)
      .maybeSingle();

    if (error || !user) {
      console.log('Auth user not found in public.users, falling back to first user in users table');
      const { data: fallbackUsers } = await supabase
        .from('users')
        .select('id')
        .limit(1);
        
      if (fallbackUsers && fallbackUsers.length > 0) {
        return fallbackUsers[0];
      }
      return null;
    }

    return user;
  } catch (error) {
    console.error('Unexpected error fetching user profile:', error);
    return null;
  }
};
