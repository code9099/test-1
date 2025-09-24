/**
 * HeatmapMap - Custom map component for displaying issues as colored circles
 * 
 * This component shows issues on a map with circles colored by priority:
 * - Red circles: High priority issues
 * - Yellow circles: Medium priority issues
 * - Orange circles: Low priority issues
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Info, CheckCircle, MapPin } from 'lucide-react';

interface IssueData {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  status: string;
  location: string;
  latitude: number;
  longitude: number;
  created_at: string;
}

interface HeatmapMapProps {
  issues: IssueData[];
  height?: string;
  className?: string;
}

const HeatmapMap: React.FC<HeatmapMapProps> = ({ 
  issues, 
  height = '400px',
  className 
}) => {
  const [selectedIssue, setSelectedIssue] = useState<IssueData | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Delhi center coordinates
  const DELHI_CENTER = { lat: 28.6139, lng: 77.2090 };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#ef4444'; // red-500
      case 'medium': return '#eab308'; // yellow-500
      case 'low': return '#f97316'; // orange-500
      default: return '#6b7280'; // gray-500
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertTriangle className="h-3 w-3 text-red-600" />;
      case 'medium': return <Info className="h-3 w-3 text-yellow-600" />;
      case 'low': return <CheckCircle className="h-3 w-3 text-orange-600" />;
      default: return <MapPin className="h-3 w-3 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Calculate circle size based on priority
  const getCircleSize = (priority: string) => {
    switch (priority) {
      case 'high': return 12;
      case 'medium': return 10;
      case 'low': return 8;
      default: return 8;
    }
  };

  // Convert lat/lng to pixel coordinates on the map
  const latLngToPixel = (lat: number, lng: number, mapWidth: number, mapHeight: number) => {
    // Delhi bounds (approximate)
    const DELHI_BOUNDS = {
      north: 28.9,
      south: 28.4,
      east: 77.4,
      west: 77.0
    };

    // Clamp coordinates to Delhi bounds
    const clampedLat = Math.max(DELHI_BOUNDS.south, Math.min(DELHI_BOUNDS.north, lat));
    const clampedLng = Math.max(DELHI_BOUNDS.west, Math.min(DELHI_BOUNDS.east, lng));

    const x = ((clampedLng - DELHI_BOUNDS.west) / (DELHI_BOUNDS.east - DELHI_BOUNDS.west)) * mapWidth;
    const y = ((DELHI_BOUNDS.north - clampedLat) / (DELHI_BOUNDS.north - DELHI_BOUNDS.south)) * mapHeight;

    return { x, y };
  };

  const handleIssueClick = useCallback((issue: IssueData) => {
    setSelectedIssue(issue);
  }, []);

  const handleMapClick = useCallback(() => {
    setSelectedIssue(null);
  }, []);

  return (
    <div className={`relative ${className}`}>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Delhi Issue Heatmap
          </CardTitle>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>High Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span>Medium Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>Low Priority</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div 
            className="relative bg-gray-100 rounded-lg overflow-hidden"
            style={{ height }}
            onClick={handleMapClick}
          >
            {/* OpenStreetMap as background */}
            <div className="absolute inset-0">
              <iframe
                src={`https://www.openstreetmap.org/export/embed.html?bbox=77.0,28.4,77.4,28.9&layer=mapnik&marker=${DELHI_CENTER.lat},${DELHI_CENTER.lng}`}
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                marginHeight={0}
                marginWidth={0}
                onLoad={() => setMapLoaded(true)}
                className="opacity-80"
              />
            </div>

            {/* Issue markers overlay */}
            {mapLoaded && (
              <div className="absolute inset-0 pointer-events-none">
                {issues.map((issue) => {
                  const { x, y } = latLngToPixel(issue.latitude, issue.longitude, 100, 100);
                  const circleSize = getCircleSize(issue.priority);
                  const color = getPriorityColor(issue.priority);

                  return (
                    <div
                      key={issue.id}
                      className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer pointer-events-auto hover:scale-110 transition-transform duration-200"
                      style={{
                        left: `${x}%`,
                        top: `${y}%`,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleIssueClick(issue);
                      }}
                    >
                      {/* Circle marker */}
                      <div
                        className="rounded-full border-2 border-white shadow-lg"
                        style={{
                          width: `${circleSize}px`,
                          height: `${circleSize}px`,
                          backgroundColor: color,
                        }}
                      />
                      
                      {/* Pulse animation for high priority issues */}
                      {issue.priority === 'high' && (
                        <div
                          className="absolute inset-0 rounded-full border-2 border-red-500 animate-ping"
                          style={{
                            width: `${circleSize}px`,
                            height: `${circleSize}px`,
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Loading overlay */}
            {!mapLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  <span className="text-muted-foreground">Loading map...</span>
                </div>
              </div>
            )}
          </div>

          {/* Issue details popup */}
          {selectedIssue && (
            <div className="absolute top-4 right-4 w-80 bg-white rounded-lg shadow-lg border p-4 z-10">
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium text-sm">{selectedIssue.title}</h4>
                <button
                  onClick={() => setSelectedIssue(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              <p className="text-xs text-muted-foreground mb-2">{selectedIssue.location}</p>
              <div className="flex items-center gap-2 mb-2">
                {getPriorityIcon(selectedIssue.priority)}
                <Badge variant="outline" className={getStatusColor(selectedIssue.status)}>
                  {selectedIssue.status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Reported: {new Date(selectedIssue.created_at).toLocaleDateString()}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default HeatmapMap;
