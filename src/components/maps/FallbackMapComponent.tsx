/**
 * FallbackMapComponent - Static map display when Google Maps is unavailable
 * 
 * This component provides a fallback UI when Google Maps API is not available,
 * showing a static representation of the selected location.
 */

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin, Navigation, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GoogleMapComponentProps } from '@/types/location';

interface FallbackMapComponentProps extends Omit<GoogleMapComponentProps, 'onLocationSelect' | 'onMapClick'> {
  address?: string;
  showAlert?: boolean;
}

const FallbackMapComponent: React.FC<FallbackMapComponentProps> = ({
  latitude,
  longitude,
  currentLocation,
  height = '400px',
  className,
  address,
  showAlert = true,
}) => {
  return (
    <Card className={cn("relative", className)} style={{ height }}>
      <CardContent className="p-0 h-full">
        {/* Alert for unavailable maps */}
        {showAlert && (
          <div className="absolute top-4 left-4 right-4 z-10">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm">
                Interactive map is currently unavailable. Location details are shown below.
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Static map representation */}
        <div className="h-full bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950 dark:to-green-950 flex items-center justify-center relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          {/* Location information */}
          <div className="text-center z-10 p-6 max-w-md">
            {/* Current location indicator */}
            {currentLocation && (
              <div className="mb-4 p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Navigation className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <span className="font-medium text-blue-800 dark:text-blue-200">
                    Current Location
                  </span>
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
                </p>
              </div>
            )}

            {/* Selected location indicator */}
            {latitude && longitude && (
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md border">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <MapPin className="h-6 w-6 text-red-500" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    Selected Location
                  </span>
                </div>
                
                {address && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {address}
                  </p>
                )}
                
                <p className="text-xs text-gray-500 dark:text-gray-500 font-mono">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              </div>
            )}

            {/* No location selected */}
            {!latitude && !longitude && !currentLocation && (
              <div className="p-6 text-gray-500 dark:text-gray-400">
                <MapPin className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg font-medium mb-2">No Location Selected</p>
                <p className="text-sm">
                  Use the location input above to select a location
                </p>
              </div>
            )}
          </div>

          {/* Decorative elements */}
          <div className="absolute top-4 left-4 w-3 h-3 bg-green-400 rounded-full opacity-60"></div>
          <div className="absolute top-8 right-6 w-2 h-2 bg-blue-400 rounded-full opacity-60"></div>
          <div className="absolute bottom-6 left-8 w-4 h-4 bg-yellow-400 rounded-full opacity-40"></div>
          <div className="absolute bottom-4 right-4 w-2 h-2 bg-red-400 rounded-full opacity-60"></div>
        </div>

        {/* Location details overlay */}
        {(latitude && longitude) && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3 border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Coordinates:</span>
                <span className="font-mono text-gray-800 dark:text-gray-200">
                  {latitude.toFixed(4)}, {longitude.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FallbackMapComponent;