/**
 * Custom hook for current location detection
 * 
 * This hook handles geolocation API operations with proper error handling,
 * permission management, and user feedback.
 */

import { useState, useCallback } from 'react';
import { Coordinates, DEFAULT_GEOLOCATION_OPTIONS } from '@/types/location';
import { isGeolocationSupported } from '@/lib/locationUtils';
import { useToast } from './use-toast';

interface CurrentLocationState {
  isLoading: boolean;
  error: string | null;
  coordinates: Coordinates | null;
  permissionState: 'unknown' | 'granted' | 'denied' | 'prompt';
}

interface UseCurrentLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  onSuccess?: (coordinates: Coordinates) => void;
  onError?: (error: string) => void;
}

export const useCurrentLocation = (options: UseCurrentLocationOptions = {}) => {
  const { toast } = useToast();
  const [state, setState] = useState<CurrentLocationState>({
    isLoading: false,
    error: null,
    coordinates: null,
    permissionState: 'unknown',
  });

  // Get current location
  const getCurrentLocation = useCallback(async (): Promise<Coordinates | null> => {
    if (!isGeolocationSupported()) {
      const error = 'Geolocation is not supported by this browser';
      setState(prev => ({ ...prev, error }));
      toast({
        title: "Location Unavailable",
        description: error,
        variant: "destructive",
      });
      options.onError?.(error);
      return null;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Check permission state if available
      if ('permissions' in navigator) {
        try {
          const permission = await navigator.permissions.query({ name: 'geolocation' });
          setState(prev => ({ ...prev, permissionState: permission.state }));

          if (permission.state === 'denied') {
            const error = 'Location access denied. Please enable location permissions.';
            setState(prev => ({ ...prev, isLoading: false, error }));
            toast({
              title: "Location Access Denied",
              description: "Please enable location permissions in your browser settings.",
              variant: "destructive",
            });
            options.onError?.(error);
            return null;
          }
        } catch (permissionError) {
          console.warn('Could not check geolocation permission:', permissionError);
        }
      }

      // Get current position
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: options.enableHighAccuracy ?? DEFAULT_GEOLOCATION_OPTIONS.enableHighAccuracy,
            timeout: options.timeout ?? DEFAULT_GEOLOCATION_OPTIONS.timeout,
            maximumAge: options.maximumAge ?? DEFAULT_GEOLOCATION_OPTIONS.maximumAge,
          }
        );
      });

      const coordinates: Coordinates = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };

      setState(prev => ({
        ...prev,
        isLoading: false,
        coordinates,
        permissionState: 'granted',
        error: null,
      }));

      toast({
        title: "Location Detected",
        description: "Your current location has been found successfully.",
      });

      options.onSuccess?.(coordinates);
      return coordinates;

    } catch (error) {
      let errorMessage = 'Failed to get current location';

      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            setState(prev => ({ ...prev, permissionState: 'denied' }));
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
          default:
            errorMessage = 'Unknown location error occurred';
        }
      }

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
        coordinates: null
      }));

      toast({
        title: "Location Error",
        description: errorMessage,
        variant: "destructive",
      });

      options.onError?.(errorMessage);
      return null;
    }
  }, [options, toast]);

  // Watch position (for continuous tracking)
  const watchPosition = useCallback((
    onPositionChange: (coordinates: Coordinates) => void
  ): number | null => {
    if (!isGeolocationSupported()) {
      return null;
    }

    return navigator.geolocation.watchPosition(
      (position) => {
        const coordinates: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        onPositionChange(coordinates);
      },
      (error) => {
        console.error('Watch position error:', error);
      },
      {
        enableHighAccuracy: options.enableHighAccuracy ?? DEFAULT_GEOLOCATION_OPTIONS.enableHighAccuracy,
        timeout: options.timeout ?? DEFAULT_GEOLOCATION_OPTIONS.timeout,
        maximumAge: options.maximumAge ?? DEFAULT_GEOLOCATION_OPTIONS.maximumAge,
      }
    );
  }, [options]);

  // Clear watch
  const clearWatch = useCallback((watchId: number) => {
    if (isGeolocationSupported()) {
      navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setState({
      isLoading: false,
      error: null,
      coordinates: null,
      permissionState: 'unknown',
    });
  }, []);

  return {
    getCurrentLocation,
    watchPosition,
    clearWatch,
    reset,
    isLoading: state.isLoading,
    error: state.error,
    coordinates: state.coordinates,
    permissionState: state.permissionState,
    isSupported: isGeolocationSupported(),
  };
};