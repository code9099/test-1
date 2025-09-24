import { validateEnvironmentConfig } from '@/config/environment';

/**
 * Validates that the deployment is properly configured
 * Call this function to check if all required environment variables are set
 */
export const validateDeployment = (): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check environment configuration
  const envValidation = validateEnvironmentConfig();
  if (!envValidation.isValid) {
    errors.push(`Environment configuration error: ${envValidation.error}`);
  }

  // Check if we're in production and site URL is still localhost
  if (import.meta.env.PROD) {
    const siteUrl = import.meta.env.VITE_SITE_URL;
    if (siteUrl && siteUrl.includes('localhost')) {
      warnings.push('VITE_SITE_URL is set to localhost in production. OAuth redirects may not work properly.');
    }
  }

  // Check Supabase URL format
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (supabaseUrl && !supabaseUrl.includes('.supabase.co')) {
    warnings.push('VITE_SUPABASE_URL does not appear to be a standard Supabase URL.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Logs deployment validation results to console
 */
export const logDeploymentValidation = (): void => {
  const validation = validateDeployment();
  
  if (validation.isValid) {
    console.log('✅ Deployment validation passed');
  } else {
    console.error('❌ Deployment validation failed');
    validation.errors.forEach(error => console.error(`  Error: ${error}`));
  }
  
  if (validation.warnings.length > 0) {
    console.warn('⚠️ Deployment warnings:');
    validation.warnings.forEach(warning => console.warn(`  Warning: ${warning}`));
  }
};