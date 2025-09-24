import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { 
  AuthUser, 
  convertToAuthUser, 
  getCurrentUser, 
  onAuthStateChange,
  signIn as authSignIn,
  signUp as authSignUp,
  signOut as authSignOut,
  updateProfile as authUpdateProfile,
  signInWithOAuth as authSignInWithOAuth
} from '@/integrations/supabase/auth';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (data: any) => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
  updateProfile: (updates: any) => Promise<{ error: any }>;
  signInWithOAuth: (provider: 'google' | 'github' | 'facebook') => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Get initial user and handle OAuth callback
    const initializeAuth = async () => {
      try {
        console.log('Initializing auth 123...');
        // First, get the current session
        const { data: { session }, error } = await supabase.auth.getSession();

        console.log('Session:', session?.user?.email, 'Error:', error);

        if (session?.user && !error && isMounted) {
          console.log('Setting user:', session.user.email);
          setUser(convertToAuthUser(session.user));
          // Clean up OAuth hash if present
          if (window.location.hash.includes('access_token')) {
            console.log('Cleaning up OAuth hash');
            window.history.replaceState(null, '', window.location.pathname);
          }
        } else if (isMounted) {
          console.log('No user session');
          setUser(null);
        }
      } catch (error) {
        console.error('Error getting session:', error);
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          console.log('Setting loading to false');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Safety timeout to prevent infinite loading
    const timeout = setTimeout(() => {
      if (isMounted) {
        console.log('Auth timeout - setting loading to false');
        setLoading(false);
      }
    }, 5000); // 5 second timeout

    // Listen for auth state changes
    const { data: { subscription } } = onAuthStateChange(async (event, session) => {
      console.log('Auth state change:', event, session?.user?.email);
      
      if (!isMounted) return;

      if (event === 'SIGNED_IN' && session?.user) {
        setUser(convertToAuthUser(session.user));
        // Clean up OAuth hash if present
        if (window.location.hash.includes('access_token')) {
          window.history.replaceState(null, '', window.location.pathname);
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        setUser(convertToAuthUser(session.user));
      }
      
      setLoading(false);
    });

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await authSignIn({ email, password });
      return { error };
    } catch (error) {
      console.error('Sign in error:', error);
      return { error };
    }
  };

  const signUp = async (data: any) => {
    try {
      const { error } = await authSignUp(data);
      return { error };
    } catch (error) {
      console.error('Sign up error:', error);
      return { error };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await authSignOut();
      return { error };
    } catch (error) {
      console.error('Sign out error:', error);
      return { error };
    }
  };

  const updateProfile = async (updates: any) => {
    try {
      const { error } = await authUpdateProfile(updates);
      return { error };
    } catch (error) {
      console.error('Update profile error:', error);
      return { error };
    }
  };

  const signInWithOAuth = async (provider: 'google' | 'github' | 'facebook') => {
    try {
      const { error } = await authSignInWithOAuth(provider);
      return { error };
    } catch (error) {
      console.error('OAuth sign in error:', error);
      return { error };
    }
  };

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    updateProfile,
    signInWithOAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
