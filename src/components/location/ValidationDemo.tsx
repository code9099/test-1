/**
 * ValidationDemo - Demonstration of location validation functions
 * 
 * This component showcases all the location validation, formatting,
 * and utility functions for testing and development purposes.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  validateCoordinates,
  validateIndianCoordinates,
  validateAddress,
  validateCoordinatesWithPrecision,
  normalizeAddress,
  parseAddressComponents,
  validateLocationForReporting,
  formatLocationForDisplay,
  areLocationsSimilar,
  generateLocationHash,
  validateLocationForStorage,
  calculateDistance,
  createInitialLocationState,
  updateLocationState,
} from '@/lib/locationUtils';
import { LocationState, LocationData } from '@/types/location';
import { CheckCircle, XCircle, Info } from 'lucide-react';

const ValidationDemo: React.FC = () => {
  const [testAddress, setTestAddress] = useState('Block A, Connaught Place, New Delhi, Delhi 110001');
  const [testLat, setTestLat] = useState('28.613900');
  const [testLng, setTestLng] = useState('77.209000');
  const [locationState, setLocationState] = useState<LocationState>(createInitialLocationState());

  // Test data
  const testLocations = [
    'India Gate, New Delhi',
    'Gateway of India, Mumbai',
    'Bangalore Palace, Bengaluru',
    'Marina Beach, Chennai',
    'Charminar, Hyderabad',
  ];

  const testCoordinates = [
    { lat: 28.6129, lng: 77.2295, name: 'India Gate' },
    { lat: 18.9220, lng: 72.8347, name: 'Gateway of India' },
    { lat: 12.9988, lng: 77.5928, name: 'Bangalore Palace' },
    { lat: 13.0487, lng: 80.2785, name: 'Marina Beach' },
    { lat: 17.3616, lng: 78.4747, name: 'Charminar' },
  ];

  // Run validation tests
  const runValidationTests = () => {
    const lat = parseFloat(testLat);
    const lng = parseFloat(testLng);

    const results = {
      basicCoords: validateCoordinates(lat, lng),
      indianCoords: validateIndianCoordinates(lat, lng),
      address: validateAddress(testAddress),
      precision: validateCoordinatesWithPrecision(lat, lng, 4),
      normalized: normalizeAddress(testAddress),
      components: parseAddressComponents(testAddress),
    };

    // Update location state for comprehensive testing
    const locationData: LocationData = {
      address: testAddress,
      latitude: lat,
      longitude: lng,
    };

    const newLocationState = updateLocationState(locationState, locationData, 'manual');
    setLocationState(newLocationState);

    return results;
  };

  const [validationResults, setValidationResults] = useState<any>(null);

  const handleRunTests = () => {
    const results = runValidationTests();
    setValidationResults(results);
  };

  const setTestLocation = (address: string) => {
    setTestAddress(address);
  };

  const setTestCoordinates = (lat: number, lng: number) => {
    setTestLat(lat.toString());
    setTestLng(lng.toString());
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Location Validation Functions Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Input Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="test-address">Test Address</Label>
              <Input
                id="test-address"
                value={testAddress}
                onChange={(e) => setTestAddress(e.target.value)}
                placeholder="Enter address to test..."
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="test-lat">Latitude</Label>
                <Input
                  id="test-lat"
                  value={testLat}
                  onChange={(e) => setTestLat(e.target.value)}
                  placeholder="28.613900"
                />
              </div>
              <div>
                <Label htmlFor="test-lng">Longitude</Label>
                <Input
                  id="test-lng"
                  value={testLng}
                  onChange={(e) => setTestLng(e.target.value)}
                  placeholder="77.209000"
                />
              </div>
            </div>
          </div>

          {/* Quick Test Buttons */}
          <div className="space-y-3">
            <div>
              <h4 className="font-medium mb-2">Quick Test Addresses:</h4>
              <div className="flex flex-wrap gap-2">
                {testLocations.map((location, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setTestLocation(location)}
                  >
                    {location.split(',')[0]}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Quick Test Coordinates:</h4>
              <div className="flex flex-wrap gap-2">
                {testCoordinates.map((coord, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setTestCoordinates(coord.lat, coord.lng)}
                  >
                    {coord.name}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Run Tests Button */}
          <Button onClick={handleRunTests} className="w-full">
            Run Validation Tests
          </Button>
        </CardContent>
      </Card>

      {/* Results Section */}
      {validationResults && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Validation Results */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Validation Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span>Valid Coordinates:</span>
                  <Badge variant={validationResults.basicCoords ? "default" : "destructive"}>
                    {validationResults.basicCoords ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <XCircle className="h-3 w-3 mr-1" />
                    )}
                    {validationResults.basicCoords ? 'Valid' : 'Invalid'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Within India:</span>
                  <Badge variant={validationResults.indianCoords ? "default" : "destructive"}>
                    {validationResults.indianCoords ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <XCircle className="h-3 w-3 mr-1" />
                    )}
                    {validationResults.indianCoords ? 'Yes' : 'No'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Address Valid:</span>
                  <Badge variant={validationResults.address.isValid ? "default" : "destructive"}>
                    {validationResults.address.isValid ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <XCircle className="h-3 w-3 mr-1" />
                    )}
                    {validationResults.address.isValid ? 'Valid' : 'Invalid'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Precision OK:</span>
                  <Badge variant={validationResults.precision.isValid ? "default" : "destructive"}>
                    {validationResults.precision.isValid ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <XCircle className="h-3 w-3 mr-1" />
                    )}
                    {validationResults.precision.isValid ? 'Valid' : 'Invalid'}
                  </Badge>
                </div>
              </div>

              {(!validationResults.address.isValid || !validationResults.precision.isValid) && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    {validationResults.address.error || validationResults.precision.error}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Address Processing Results */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Address Processing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Normalized Address:</Label>
                <div className="p-2 bg-muted rounded text-sm">
                  {validationResults.normalized}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Address Components:</Label>
                <div className="space-y-2 text-sm">
                  {Object.entries(validationResults.components).map(([key, value]) => (
                    value && (
                      <div key={key} className="flex justify-between">
                        <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                        <span className="text-muted-foreground">{value as string}</span>
                      </div>
                    )
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Location State Testing */}
      {locationState.address && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Location State Validation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Current Location State:</h4>
                <div className="space-y-2 text-sm">
                  <div>Address: {locationState.address}</div>
                  <div>Coordinates: {locationState.latitude}, {locationState.longitude}</div>
                  <div>Type: {locationState.locationType}</div>
                  <div>Valid: {locationState.isValid ? 'Yes' : 'No'}</div>
                  <div>Hash: {generateLocationHash(locationState)}</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Validation Results:</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span>For Reporting:</span>
                    <Badge variant={validateLocationForReporting(locationState).isValid ? "default" : "destructive"}>
                      {validateLocationForReporting(locationState).isValid ? 'Valid' : 'Invalid'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>For Storage:</span>
                    <Badge variant={validateLocationForStorage(locationState).isValid ? "default" : "destructive"}>
                      {validateLocationForStorage(locationState).isValid ? 'Valid' : 'Invalid'}
                    </Badge>
                  </div>
                </div>

                <div className="mt-3">
                  <h5 className="font-medium mb-1">Display Formats:</h5>
                  <div className="space-y-1 text-sm">
                    <div>Short: {formatLocationForDisplay(locationState, 'short')}</div>
                    <div>Medium: {formatLocationForDisplay(locationState, 'medium')}</div>
                    <div>Full: {formatLocationForDisplay(locationState, 'full')}</div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ValidationDemo;