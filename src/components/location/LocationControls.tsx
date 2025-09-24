/**
 * LocationControls - Control buttons for location operations
 * 
 * This component provides "Use Current Location" and "Clear Location" buttons
 * with proper geolocation handling and user feedback.
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { LocationControlsProps } from '@/types/location';
import { isGeolocationSupported } from '@/lib/locationUtils';
import { cn } from '@/lib/utils';
import { 
  Navigation, 
  X, 
  Loader2, 
  AlertCircle, 
  MapPin,
  Crosshair,
  Info
} from 'lucide-react';

const LocationControls: React.FC<LocationControlsProps> = ({
  onUseCurrentLocation,
  onClearLocation,
  isLoadingLocation = false,
  hasLocation = false,
  disabled = false,
}) => {
  const [permissionState, setPermissionState] = useState<'unknown' | 'granted' | 'denied' | 'prompt'>('unknown');
  const [showPermissionHelp, setShowPermissionHelp] = useState(false);

  // Check if geolocation is supported
  const geolocationSupported = isGeolocationSupported();

  // Handle current location request
  const handleCurrentLocation = async () => {
    if (!geolocationSupported) {
      setShowPermissionHelp(true);
      return;
    }

    // Check permission state if available
    if ('permissions' in navigator) {
      try {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        setPermissionState(permission.state);
        
        if (permission.state === 'denied') {
          setShowPermissionHelp(true);
          return;
        }
      } catch (error) {
        console.warn('Could not check geolocation permission:', error);
      }
    }

    onUseCurrentLocation();
  };

  // Handle clear location
  const handleClearLocation = () => {
    onClearLocation();
    setShowPermissionHelp(false);
  };

  return (
    <div className="space-y-3">
      {/* Control Buttons */}
      <div className="flex flex-wrap gap-2">
        {/* Use Current Location Button */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCurrentLocation}
          disabled={disabled || isLoadingLocation || !geolocationSupported}
          className={cn(
            "flex items-center gap-2",
            isLoadingLocation && "cursor-not-allowed"
          )}
        >
          {isLoadingLocation ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Navigation className="h-4 w-4" />
          )}
          {isLoadingLocation ? 'Getting Location...' : 'Use Current Location'}
        </Button>

        {/* Clear Location Button */}
        {hasLocation && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearLocation}
            disabled={disabled || isLoadingLocation}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Clear Location
          </Button>
        )}

        {/* Manual Location Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowPermissionHelp(!showPermissionHelp)}
          disabled={disabled}
          className="flex items-center gap-2 text-muted-foreground"
        >
          <Info className="h-4 w-4" />
          Help
        </Button>
      </div>

      {/* Geolocation Not Supported Alert */}
      {!geolocationSupported && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Your browser doesn't support location detection. Please enter your location manually.
          </AlertDescription>
        </Alert>
      )}

      {/* Permission Help Card */}
      {showPermissionHelp && (
        <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Crosshair className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
                    Location Access Help
                  </h4>
                  
                  {permissionState === 'denied' ? (
                    <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                      <p>Location access has been blocked. To enable it:</p>
                      <ol className="list-decimal list-inside space-y-1 ml-2">
                        <li>Click the location icon in your browser's address bar</li>
                        <li>Select "Allow" for location access</li>
                        <li>Refresh the page and try again</li>
                      </ol>
                    </div>
                  ) : !geolocationSupported ? (
                    <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                      <p>Your browser doesn't support automatic location detection.</p>
                      <p>Please type your address in the location field above or click on the map to select your location.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                      <p>Click "Use Current Location" to automatically detect your position.</p>
                      <p>Your browser will ask for permission to access your location.</p>
                      <div className="mt-3 p-2 bg-blue-100 dark:bg-blue-900 rounded text-xs">
                        <strong>Privacy:</strong> Your location is only used to help you report issues accurately. 
                        We don't store or share your location data.
                      </div>
                    </div>
                  )}
                </div>

                {/* Alternative Methods */}
                <div className="border-t border-blue-200 dark:border-blue-800 pt-3">
                  <h5 className="font-medium text-blue-800 dark:text-blue-200 mb-2 text-sm">
                    Alternative Methods:
                  </h5>
                  <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3 w-3" />
                      <span>Type your address in the search box above</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Crosshair className="h-3 w-3" />
                      <span>Click directly on the map to select a location</span>
                    </div>
                  </div>
                </div>

                {/* Close Button */}
                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPermissionHelp(false)}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                  >
                    Got it
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State Info */}
      {isLoadingLocation && (
        <Alert>
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertDescription>
            Detecting your current location... This may take a few seconds.
          </AlertDescription>
        </Alert>
      )}

      {/* Location Status */}
      {hasLocation && !isLoadingLocation && (
        <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
          <MapPin className="h-4 w-4" />
          <span>Location selected</span>
        </div>
      )}
    </div>
  );
};

export default LocationControls;