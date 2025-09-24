/**
 * TestGoogleMaps - Test page for free location integration
 * 
 * This page allows testing the OpenStreetMap location components.
 * Access via /test-maps route (for development only).
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { SimpleLocationManager } from '@/components/location';
import { OpenStreetMapComponent } from '@/components/maps';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const TestGoogleMaps: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Free Location Integration Test</h1>
        <p className="text-muted-foreground">
          Test the free OpenStreetMap location components for the issue reporting system.
        </p>
      </div>

      <Tabs defaultValue="location-manager" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="location-manager">Simple Location Manager</TabsTrigger>
          <TabsTrigger value="map-component">OpenStreetMap Component</TabsTrigger>
        </TabsList>

        {/* Simple Location Manager Test */}
        <TabsContent value="location-manager">
          <Card>
            <CardHeader>
              <CardTitle>Simple Location Manager (Free)</CardTitle>
              <p className="text-sm text-muted-foreground">
                This is the main component used in the report form. It uses OpenStreetMap and Nominatim API 
                (completely free, no API keys required).
              </p>
            </CardHeader>
            <CardContent>
              <SimpleLocationManager
                onLocationChange={(location) => {
                  console.log('Location changed:', location);
                }}
                showMap={true}
                mapHeight="400px"
                required={true}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* OpenStreetMap Component Test */}
        <TabsContent value="map-component">
          <Card>
            <CardHeader>
              <CardTitle>OpenStreetMap Component</CardTitle>
              <p className="text-sm text-muted-foreground">
                Direct OpenStreetMap integration with location search and current location detection.
              </p>
            </CardHeader>
            <CardContent>
              <OpenStreetMapComponent
                onLocationSelect={(location) => {
                  console.log('Location selected:', location);
                }}
                height="400px"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Instructions */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Testing Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">🗺️ Simple Location Manager</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Test the complete location selection workflow</li>
                <li>• Try location search with Nominatim API</li>
                <li>• Test current location detection</li>
                <li>• Verify coordinates are captured correctly</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">🎯 OpenStreetMap Component</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Test location search functionality</li>
                <li>• Try different search terms for Indian locations</li>
                <li>• Test current location detection</li>
                <li>• View selected locations on OpenStreetMap</li>
              </ul>
            </div>
          </div>

          <Separator />

          <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg">
            <h4 className="font-medium text-green-800 dark:text-green-200 mb-2">
              🚀 Free & Ready for Production
            </h4>
            <p className="text-sm text-green-700 dark:text-green-300">
              The SimpleLocationManager component is now live in the issue reporting form! 
              It uses completely free services (OpenStreetMap + Nominatim API) with no billing 
              requirements, API keys, or usage limits. Perfect for civic applications!
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TestGoogleMaps;