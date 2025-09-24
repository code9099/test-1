import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { getEnvironmentConfig } from '@/config/environment';

// Get environment configuration with validation
const createSupabaseClient = () => {
  try {
    const config = getEnvironmentConfig();
    
    return createClient<Database>(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        storage: localStorage,
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    throw new Error(
      'Supabase client initialization failed. Please check your environment variables: ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be properly configured.'
    );
  }
};

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createSupabaseClient();