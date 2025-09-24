# Deployment Guide

## Vercel Environment Variables

When deploying to Vercel, you need to set the following environment variables in your Vercel dashboard:

### Required Variables

1. **VITE_SUPABASE_URL**
   - Your Supabase project URL
   - Example: `https://your-project.supabase.co`

2. **VITE_SUPABASE_ANON_KEY**
   - Your Supabase anonymous/public key
   - Found in your Supabase project settings under API

3. **VITE_SITE_URL**
   - Your production domain URL
   - Example: `https://your-app.vercel.app`
   - This is crucial for OAuth redirects to work properly

### Setting Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Navigate to Settings → Environment Variables
3. Add each variable with the appropriate value
4. Make sure to set them for "Production", "Preview", and "Development" environments

### OAuth Configuration

Make sure your Supabase project has the correct redirect URLs configured:

1. Go to your Supabase project dashboard
2. Navigate to Authentication → URL Configuration
3. Add your Vercel domain to the "Site URL" and "Redirect URLs"
   - Site URL: `https://your-app.vercel.app`
   - Redirect URLs: `https://your-app.vercel.app/**`

### Troubleshooting

#### "p is not a function" errors
- This was caused by dynamic imports in the AuthContext
- Fixed by replacing dynamic imports with static imports

#### Authentication not working on Vercel
- Usually caused by missing or incorrect environment variables
- Check that all required environment variables are set in Vercel
- Verify that the VITE_SITE_URL matches your actual domain

#### OAuth redirects failing
- Ensure VITE_SITE_URL is set to your production domain
- Check that redirect URLs are configured in Supabase
- Verify that the domain matches exactly (including https://)

### Build Validation

The application will now validate environment variables at build time and provide clear error messages if any are missing or invalid.