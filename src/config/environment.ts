interface EnvironmentConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  siteUrl: string;
  isDevelopment: boolean;
  isProduction: boolean;
}

interface EnvironmentError {
  code: string;
  message: string;
  missingVariables?: string[];
}

/**
 * Validates and returns environment configuration
 * Throws an error if required environment variables are missing or invalid
 */
export const getEnvironmentConfig = (): EnvironmentConfig => {
  const missingVariables: string[] = [];
  
  // Get environment variables
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const siteUrl = import.meta.env.VITE_SITE_URL;
  
  // Check for required variables
  if (!supabaseUrl) {
    missingVariables.push('VITE_SUPABASE_URL');
  }
  
  if (!supabaseAnonKey) {
    missingVariables.push('VITE_SUPABASE_ANON_KEY');
  }
  
  // Validate Supabase URL format
  if (supabaseUrl && !supabaseUrl.startsWith('https://')) {
    throw new Error('VITE_SUPABASE_URL must be a valid HTTPS URL');
  }
  
  // Validate Supabase key format (basic JWT structure check)
  if (supabaseAnonKey && !supabaseAnonKey.includes('.')) {
    throw new Error('VITE_SUPABASE_ANON_KEY appears to be invalid (not a JWT token)');
  }
  
  if (missingVariables.length > 0) {
    const error: EnvironmentError = {
      code: 'MISSING_ENVIRONMENT_VARIABLES',
      message: `Missing required environment variables: ${missingVariables.join(', ')}`,
      missingVariables
    };
    throw new Error(error.message);
  }
  
  // Determine environment
  const isDevelopment = import.meta.env.DEV;
  const isProduction = import.meta.env.PROD;
  
  // Set default site URL if not provided
  const defaultSiteUrl = isDevelopment 
    ? 'http://localhost:8080' 
    : window.location.origin;
  
  return {
    supabaseUrl: supabaseUrl!,
    supabaseAnonKey: supabaseAnonKey!,
    siteUrl: siteUrl || defaultSiteUrl,
    isDevelopment,
    isProduction
  };
};

/**
 * Safely gets environment config with error handling
 * Returns null if configuration is invalid
 */
export const getSafeEnvironmentConfig = (): EnvironmentConfig | null => {
  try {
    return getEnvironmentConfig();
  } catch (error) {
    console.error('Environment configuration error:', error);
    return null;
  }
};

/**
 * Validates environment configuration without throwing
 * Returns validation result with error details
 */
export const validateEnvironmentConfig = (): { 
  isValid: boolean; 
  error?: string; 
  missingVariables?: string[] 
} => {
  try {
    getEnvironmentConfig();
    return { isValid: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const missingVariables = errorMessage.includes('Missing required environment variables') 
      ? errorMessage.split(': ')[1]?.split(', ') 
      : undefined;
    
    return { 
      isValid: false, 
      error: errorMessage,
      missingVariables 
    };
  }
};