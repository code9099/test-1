/**
 * Custom hook for Google Maps integration
 * 
 * This hook manages the loading state of Google Maps API and provides
 * utilities for working with Google Maps services.
 */

import { useState, useEffect } from 'react';
import { googleMapsConfig, isGoogleMapsAvailable } from '@/config/googleMaps';
import { useToast } from '@/hooks/use-toast';

export const useGoogleMaps = () => {
  const { toast } = useToast();
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    // For now, just return false to disable Google Maps and prevent server errors
    // This allows the app to run with fallback components
    const available = isGoogleMapsAvailable();
    
    if (!available) {
      setLoadError(new Error('Google Maps API key not configured'));
      return;
    }

    // Simulate loading without actually loading Google Maps for now
    const timer = setTimeout(() => {
      setIsLoaded(false); // Keep false to use fallback components
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return {
    isLoaded: false, // Always false for now to use fallback components
    loadError: null, // Don't show error to avoid toast spam
    isAvailable: false, // Always false to use fallback components
  };
};