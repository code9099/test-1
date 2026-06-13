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
  const [user, setUser] = useState<AuthUser | null>({
    id: "00000000-0000-0000-0000-000000000000",
    email: "guest.citizen@citizenconnect.org",
    name: "Guest Citizen",
    phone: "9876543210",
    address: "123 Civic Plaza, Delhi",
    constituency: "Rohini",
    verified: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Auth checks and listeners are bypassed for anonymous guest access
    console.log('Auth initialized in guest citizen mode');
  }, []);

  const signIn = async (email: string, password: string) => {
    console.log('Sign in mocked in guest mode:', email);
    setUser({
      id: "00000000-0000-0000-0000-000000000000",
      email: email || "guest.citizen@citizenconnect.org",
      name: email.split('@')[0] || "Guest Citizen",
      phone: "9876543210",
      address: "123 Civic Plaza, Delhi",
      constituency: "Rohini",
      verified: true
    });
    return { error: null };
  };

  const signUp = async (data: any) => {
    console.log('Sign up mocked in guest mode:', data);
    setUser({
      id: "00000000-0000-0000-0000-000000000000",
      email: data.email || "guest.citizen@citizenconnect.org",
      name: data.name || "Guest Citizen",
      phone: data.phone || "9876543210",
      address: data.address || "123 Civic Plaza, Delhi",
      constituency: data.constituency || "Rohini",
      verified: true
    });
    return { error: null };
  };

  const signOut = async () => {
    console.log('Sign out mocked in guest mode');
    setUser({
      id: "00000000-0000-0000-0000-000000000000",
      email: "guest.citizen@citizenconnect.org",
      name: "Guest Citizen",
      phone: "9876543210",
      address: "123 Civic Plaza, Delhi",
      constituency: "Rohini",
      verified: true
    });
    return { error: null };
  };

  const updateProfile = async (updates: any) => {
    console.log('Profile update mocked in guest mode:', updates);
    setUser(prev => prev ? { ...prev, ...updates } : null);
    return { error: null };
  };

  const signInWithOAuth = async (provider: 'google' | 'github' | 'facebook') => {
    console.log('OAuth login mocked in guest mode for provider:', provider);
    setUser({
      id: "00000000-0000-0000-0000-000000000000",
      email: `${provider}@citizenconnect.org`,
      name: `OAuth ${provider.charAt(0).toUpperCase() + provider.slice(1)} User`,
      phone: "9876543210",
      address: "123 Civic Plaza, Delhi",
      constituency: "Rohini",
      verified: true
    });
    return { error: null };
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
