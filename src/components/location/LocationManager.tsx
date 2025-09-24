/**
 * LocationManager - Complete location management component
 * 
 * This component combines LocationInput, LocationControls, and map integration
 * to provide a complete location selection experience.
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import LocationInput from './LocationInput';
import LocationControls from './LocationControls';
import { MapWrapper } from '../maps';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';
import { useGeocoding } from '@/hooks/useGeocoding';
import { 
  LocationData, 
  LocationState, 
  Coordinates 
} from '@/types/location';
import { 
  createInitialLocationState, 
  updateLocationState, 
  validateLocation 
} from '@/lib/locationUtils';
import { cn } from '@/lib/utils';

interface LocationManagerProps {
  onLocationChange?: (location: LocationState) => void;
  initialLocation?: Partial<LocationState>;
  showMap?: boolean;
  mapHeight?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const LocationManager: React.FC<LocationManagerProps> = ({
  onLocationChange,
  initialLocation,
  showMap = true,
  mapHeight = '300px',
  disabled = false,
  required = true,
  className,
}) => {
  // Initialize location state
  const [locationState, setLocationState] = useState<LocationState>(() => ({
    ...createInitialLocationState(),
    ...initialLocation,
  }));

  const { getCurrentLocation, isLoading: isGettingLocation } = useCurrentLocation();
  const { reverseGeocode } = useGeocoding();

  // Update parent component when location changes
  const updateLocation = useCallback((newState: LocationState) => {
    setLocationState(newState);
    onLocationChange?.(newState);
  }, [onLocationChange]);

  // Handle location input change
  const handleAddressChange = (address: string) => {
    const newState = { ...locationState, address };
    updateLocation(newState);
  };

  // Handle location selection from autocomplete or geocoding
  const handleLocationSelect = (locationData: LocationData) => {
    const newState = updateLocationState(locationState, locationData, 'autocomplete');
    updateLocation(newState);
  };

  // Handle map click
  const handleMapClick = async (coordinates: Coordinates) => {
    // Reverse geocode to get address
    const locationData = await reverseGeocode(coordinates);
    if (locationData) {
      const newState = updateLocationState(locationState, locationData, 'map_click');
      updateLocation(newState);
    }
  };

  // Handle current location request
  const handleUseCurrentLocation = async () => {
    const coordinates = await getCurrentLocation();
    if (coordinates) {
      // Reverse geocode to get address
      const locationData = await reverseGeocode(coordinates);
      if (locationData) {
        const newState = updateLocationState(locationState, locationData, 'current_location');
        updateLocation(newState);
      }
    }
  };

  // Handle clear location
  const handleClearLocation = () => {
    const newState = createInitialLocationState();
    updateLocation(newState);
  };

  // Get validation error
  const getValidationError = (): string | undefined => {
    if (!required) return undefined;
    
    const validation = validateLocation(locationState);
    return validation.isValid ? undefined : validation.error;
  };

  const validationError = getValidationError();
  const hasLocation = Boolean(locationState.latitude && locationState.longitude);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Location Input Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            Location {required && <span className="text-destructive">*</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Location Input */}
          <LocationInput
            value={locationState.address}
            onChange={handleAddressChange}
            onLocationSelect={handleLocationSelect}
            error={validationError}
            disabled={disabled}
            placeholder="Enter the location where the issue occurred..."
          />

          {/* Location Controls */}
          <LocationControls
            onUseCurrentLocation={handleUseCurrentLocation}
            onClearLocation={handleClearLocation}
            isLoadingLocation={isGettingLocation}
            hasLocation={hasLocation}
            disabled={disabled}
          />

          {/* Location Details */}
          {hasLocation && (
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Selected Location:</span>
                <span className="text-xs text-muted-foreground capitalize">
                  {locationState.locationType.replace('_', ' ')}
                  {locationState.isCurrentLocation && ' (Current)'}
                </span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-muted-foreground">
                  {locationState.address}
                </div>
                <div className="text-xs text-muted-foreground font-mono">
                  {locationState.latitude?.toFixed(6)}, {locationState.longitude?.toFixed(6)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map Section */}
      {showMap && (
        <Card>
          <CardContent className="p-0">
            <MapWrapper
              latitude={locationState.latitude || undefined}
              longitude={locationState.longitude || undefined}
              onLocationSelect={handleLocationSelect}
              onMapClick={handleMapClick}
              height={mapHeight}
              address={locationState.address}
              showFallbackAlert={false}
            />
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <div className="text-sm text-muted-foreground space-y-1">
        <p><strong>How to select location:</strong></p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>Type in the search box for autocomplete suggestions</li>
          <li>Click "Use Current Location" to detect your position automatically</li>
          {showMap && <li>Click directly on the map to select a specific location</li>}
          <li>Ensure the location is accurate before submitting your report</li>
        </ul>
      </div>
    </div>
  );
};

export default LocationManager;