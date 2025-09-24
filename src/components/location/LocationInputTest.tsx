/**
 * LocationInputTest - Test component for location input functionality
 * 
 * This component is used for testing the location input and autocomplete
 * functionality during development.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import LocationInput from './LocationInput';
import LocationSearch from './LocationSearch';
import { LocationData } from '@/types/location';

const LocationInputTest: React.FC = () => {
  const [basicValue, setBasicValue] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [error, setError] = useState<string>('');

  const handleLocationSelect = (location: LocationData) => {
    setSelectedLocation(location);
    setError('');
    console.log('Location selected:', location);
  };

  const handleBasicChange = (value: string) => {
    setBasicValue(value);
    if (error) setError('');
  };

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (error) setError('');
  };

  const validateLocation = () => {
    if (!selectedLocation) {
      setError('Please select a valid location');
      return false;
    }
    return true;
  };

  const clearAll = () => {
    setBasicValue('');
    setSearchValue('');
    setSelectedLocation(null);
    setError('');
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Location Input Test Components</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Location Input */}
          <div>
            <h3 className="text-lg font-medium mb-3">Basic Location Input</h3>
            <LocationInput
              value={basicValue}
              onChange={handleBasicChange}
              onLocationSelect={handleLocationSelect}
              error={error}
              placeholder="Enter location for issue reporting..."
            />
          </div>

          <Separator />

          {/* Advanced Location Search */}
          <div>
            <h3 className="text-lg font-medium mb-3">Advanced Location Search</h3>
            <LocationSearch
              value={searchValue}
              onChange={handleSearchChange}
              onLocationSelect={handleLocationSelect}
              error={error}
            />
          </div>

          <Separator />

          {/* Selected Location Display */}
          {selectedLocation && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-3">Selected Location Details:</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Address:</span> {selectedLocation.address}
                </div>
                <div>
                  <span className="font-medium">Latitude:</span> {selectedLocation.latitude}
                </div>
                <div>
                  <span className="font-medium">Longitude:</span> {selectedLocation.longitude}
                </div>
                {selectedLocation.placeId && (
                  <div>
                    <span className="font-medium">Place ID:</span> {selectedLocation.placeId}
                  </div>
                )}
                {selectedLocation.formattedAddress && (
                  <div>
                    <span className="font-medium">Formatted Address:</span> {selectedLocation.formattedAddress}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button onClick={validateLocation} variant="default">
              Validate Location
            </Button>
            <Button onClick={clearAll} variant="outline">
              Clear All
            </Button>
            <Button 
              onClick={() => {
                setBasicValue('Connaught Place, New Delhi');
                setSearchValue('Connaught Place, New Delhi');
              }} 
              variant="outline"
            >
              Set Test Location
            </Button>
          </div>

          {/* Instructions */}
          <div className="text-sm text-muted-foreground space-y-1">
            <p><strong>Test Instructions:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Type in the location inputs to test autocomplete functionality</li>
              <li>Select suggestions from the dropdown to see location data</li>
              <li>Try the advanced search to see recent searches and popular locations</li>
              <li>Check the console for detailed location selection logs</li>
              <li>Test both with and without internet connection to see fallback behavior</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LocationInputTest;