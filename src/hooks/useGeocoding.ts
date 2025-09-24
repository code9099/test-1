/**
 * Custom hook for geocoding operations
 * 
 * This hook provides functions for forward and reverse geocoding
 * using Google Maps Geocoding API.
 */

import { useState, useCallback } from 'react';
import { useGoogleMaps } from './useGoogleMaps';
import { LocationData, Coordinates } from '@/types/location';
import { createLocationData } from '@/lib/locationUtils';
import { useToast } from './use-toast';

interface GeocodingState {
  isLoading: boolean;
  error: string | null;
}

export const useGeocoding = () => {
  const { isLoaded, isAvailable } = useGoogleMaps();
  const { toast } = useToast();
  const [state, setState] = useState<GeocodingState>({
    isLoading: false,
    error: null,
  });

  // Forward geocoding: address to coordinates
  const geocodeAddress = useCallback(async (
    address: string
  ): Promise<LocationData | null> => {
    if (!isLoaded || !isAvailable) {
      toast({
        title: "Geocoding Unavailable",
        description: "Please enter coordinates manually",
        variant: "destructive",
      });
      return null;
    }

    setState({ isLoading: true, error: null });

    try {
      const geocoder = new google.maps.Geocoder();
      
      const result = await new Promise<google.maps.GeocoderResult[]>((resolve, reject) => {
        geocoder.geocode(
          { 
            address,
            componentRestrictions: { country: 'IN' }
          },
          (results, status) => {
            if (status === 'OK' && results) {
              resolve(results);
            } else {
              reject(new Error(`Geocoding failed: ${status}`));
            }
          }
        );
      });

      if (result.length > 0) {
        const location = result[0];
        const locationData = createLocationData(
          {
            lat: location.geometry.location.lat(),
            lng: location.geometry.location.lng(),
          },
          location.formatted_address,
          location.place_id
        );
        
        setState({ isLoading: false, error: null });
        return locationData;
      }
      
      setState({ isLoading: false, error: 'No results found' });
      return null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Geocoding failed';
      setState({ isLoading: false, error: errorMessage });
      
      toast({
        title: "Geocoding Error",
        description: errorMessage,
        variant: "destructive",
      });
      
      return null;
    }
  }, [isLoaded, isAvailable, toast]);

  // Reverse geocoding: coordinates to address
  const reverseGeocode = useCallback(async (
    coordinates: Coordinates
  ): Promise<LocationData | null> => {
    if (!isLoaded || !isAvailable) {
      return createLocationData(
        coordinates,
        `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
      );
    }

    setState({ isLoading: true, error: null });

    try {
      const geocoder = new google.maps.Geocoder();
      
      const result = await new Promise<google.maps.GeocoderResult[]>((resolve, reject) => {
        geocoder.geocode(
          { location: coordinates },
          (results, status) => {
            if (status === 'OK' && results) {
              resolve(results);
            } else {
              reject(new Error(`Reverse geocoding failed: ${status}`));
            }
          }
        );
      });

      if (result.length > 0) {
        const location = result[0];
        const locationData = createLocationData(
          coordinates,
          location.formatted_address,
          location.place_id
        );
        
        setState({ isLoading: false, error: null });
        return locationData;
      }
      
      // Fallback to coordinates if no address found
      const fallbackData = createLocationData(
        coordinates,
        `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
      );
      
      setState({ isLoading: false, error: null });
      return fallbackData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Reverse geocoding failed';
      setState({ isLoading: false, error: errorMessage });
      
      // Return coordinates as fallback
      return createLocationData(
        coordinates,
        `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
      );
    }
  }, [isLoaded, isAvailable]);

  return {
    geocodeAddress,
    reverseGeocode,
    isLoading: state.isLoading,
    error: state.error,
    isAvailable: isLoaded && isAvailable,
  };
};