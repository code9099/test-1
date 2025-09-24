/**
 * LocationControlsTest - Test component for location controls functionality
 * 
 * This component tests the LocationControls and LocationManager components
 * with various scenarios and user interactions.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import LocationControls from './LocationControls';
import LocationManager from './LocationManager';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';
import { LocationState, Coordinates } from '@/types/location';
import { MapPin, Navigation, Clock } from 'lucide-react';

const LocationControlsTest: React.FC = () => {
  const [hasTestLocation, setHasTestLocation] = useState(false);
  const [locationState, setLocationState] = useState<LocationState | null>(null);
  const [currentCoords, setCurrentCoords] = useState<Coordinates | null>(null);
  
  const { 
    getCurrentLocation, 
    isLoading, 
    error, 
    coordinates, 
    permissionState 
  } = useCurrentLocation({
    onSuccess: (coords) => {
      setCurrentCoords(coords);
      console.log('Current location detected:', coords);
    },
    onError: (error) => {
      console.error('Location error:', error);
    }
  });

  const handleUseCurrentLocation = async () => {
    await getCurrentLocation();
  };

  const handleClearLocation = () => {
    setHasTestLocation(false);
    setCurrentCoords(null);
    setLocationState(null);
  };

  const setTestLocation = () => {
    setHasTestLocation(true);
    setCurrentCoords({ lat: 28.6139, lng: 77.2090 }); // New Delhi
  };

  const handleLocationManagerChange = (location: LocationState) => {
    setLocationState(location);
    console.log('Location manager state changed:', location);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Basic LocationControls Test */}
      <Card>
        <CardHeader>
          <CardTitle>LocationControls Component Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <LocationControls
            onUseCurrentLocation={handleUseCurrentLocation}
            onClearLocation={handleClearLocation}
            isLoadingLocation={isLoading}
            hasLocation={hasTestLocation || !!currentCoords}
          />

          {/* Status Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
            <div>
              <h4 className="font-medium mb-2">Current Status:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span>Loading:</span>
                  <Badge variant={isLoading ? "default" : "secondary"}>
                    {isLoading ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span>Has Location:</span>
                  <Badge variant={hasTestLocation || !!currentCoords ? "default" : "secondary"}>
                    {hasTestLocation || !!currentCoords ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span>Permission:</span>
                  <Badge variant={permissionState === 'granted' ? "default" : "secondary"}>
                    {permissionState}
                  </Badge>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Coordinates:</h4>
              {currentCoords ? (
                <div className="text-sm space-y-1">
                  <div>Lat: {currentCoords.lat.toFixed(6)}</div>
                  <div>Lng: {currentCoords.lng.toFixed(6)}</div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No coordinates</div>
              )}
              
              {error && (
                <div className="text-sm text-destructive mt-2">
                  Error: {error}
                </div>
              )}
            </div>
          </div>

          {/* Test Actions */}
          <div className="flex gap-2 flex-wrap">
            <Button onClick={setTestLocation} variant="outline" size="sm">
              Set Test Location
            </Button>
            <Button onClick={handleClearLocation} variant="outline" size="sm">
              Clear All
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Complete LocationManager Test */}
      <Card>
        <CardHeader>
          <CardTitle>Complete LocationManager Test</CardTitle>
        </CardHeader>
        <CardContent>
          <LocationManager
            onLocationChange={handleLocationManagerChange}
            showMap={true}
            mapHeight="350px"
            required={true}
          />

          {/* Location Manager State Display */}
          {locationState && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-3">LocationManager State:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div>
                    <span className="font-medium">Address:</span>
                    <div className="text-muted-foreground">{locationState.address || 'Not set'}</div>
                  </div>
                  <div>
                    <span className="font-medium">Coordinates:</span>
                    <div className="text-muted-foreground font-mono">
                      {locationState.latitude && locationState.longitude
                        ? `${locationState.latitude.toFixed(6)}, ${locationState.longitude.toFixed(6)}`
                        : 'Not set'
                      }
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Type:</span>
                    <Badge variant="outline" className="capitalize">
                      {locationState.locationType.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Valid:</span>
                    <Badge variant={locationState.isValid ? "default" : "destructive"}>
                      {locationState.isValid ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Current Location:</span>
                    <Badge variant={locationState.isCurrentLocation ? "default" : "secondary"}>
                      {locationState.isCurrentLocation ? "Yes" : "No"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Test Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <Navigation className="h-4 w-4 mt-0.5 text-blue-500" />
              <div>
                <strong>Current Location Test:</strong> Click "Use Current Location" to test geolocation API. 
                Your browser will ask for permission.
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5 text-green-500" />
              <div>
                <strong>Manual Location Test:</strong> Type in the location search box to test autocomplete functionality.
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 mt-0.5 text-orange-500" />
              <div>
                <strong>Map Click Test:</strong> Click anywhere on the map to select a location and test reverse geocoding.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LocationControlsTest;