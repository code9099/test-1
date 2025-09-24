/**
 * DelhiHeatmap - Heatmap component for Delhi showing issue priorities
 * 
 * This component displays a heatmap of Delhi with issues color-coded by priority:
 * - Red: High priority issues
 * - Orange: Low priority issues  
 * - Yellow: Medium priority issues
 */

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, AlertTriangle, Info, CheckCircle, Map } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getDelhiIssuesForHeatmap } from '@/integrations/supabase/reports';
import HeatmapMap from './HeatmapMap';

// Delhi coordinates and areas
const DELHI_AREAS = [
  { name: 'New Delhi', lat: 28.6139, lng: 77.2090, issues: 0 },
  { name: 'Old Delhi', lat: 28.6562, lng: 77.2410, issues: 0 },
  { name: 'South Delhi', lat: 28.4595, lng: 77.0266, issues: 0 },
  { name: 'North Delhi', lat: 28.7041, lng: 77.1025, issues: 0 },
  { name: 'East Delhi', lat: 28.6289, lng: 77.2065, issues: 0 },
  { name: 'West Delhi', lat: 28.6562, lng: 77.2410, issues: 0 },
  { name: 'Central Delhi', lat: 28.6139, lng: 77.2090, issues: 0 },
  { name: 'Shahdara', lat: 28.6711, lng: 77.2905, issues: 0 },
  { name: 'Dwarka', lat: 28.5650, lng: 77.0590, issues: 0 },
  { name: 'Rohini', lat: 28.7438, lng: 77.0672, issues: 0 },
  { name: 'Pitampura', lat: 28.6980, lng: 77.1425, issues: 0 },
  { name: 'Janakpuri', lat: 28.6292, lng: 77.0811, issues: 0 },
  { name: 'Lajpat Nagar', lat: 28.5675, lng: 77.2431, issues: 0 },
  { name: 'Saket', lat: 28.5245, lng: 77.2065, issues: 0 },
  { name: 'Vasant Vihar', lat: 28.5562, lng: 77.1000, issues: 0 },
];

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

interface DelhiHeatmapProps {
  variant?: 'button' | 'sidebar';
}

const DelhiHeatmap: React.FC<DelhiHeatmapProps> = ({ variant = 'button' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [issues, setIssues] = useState<IssueData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const { toast } = useToast();

  // Mock data for demonstration - replace with actual API call
  const mockIssues: IssueData[] = [
    {
      id: '1',
      title: 'Broken Street Light',
      priority: 'high',
      status: 'pending',
      location: 'Connaught Place, New Delhi',
      latitude: 28.6139,
      longitude: 77.2090,
      created_at: '2024-01-15'
    },
    {
      id: '2',
      title: 'Pothole on Main Road',
      priority: 'medium',
      status: 'in_progress',
      location: 'Lajpat Nagar, Delhi',
      latitude: 28.5675,
      longitude: 77.2431,
      created_at: '2024-01-14'
    },
    {
      id: '3',
      title: 'Garbage Not Collected',
      priority: 'low',
      status: 'pending',
      location: 'Dwarka, Delhi',
      latitude: 28.5650,
      longitude: 77.0590,
      created_at: '2024-01-13'
    },
    {
      id: '4',
      title: 'Water Pipeline Leak',
      priority: 'high',
      status: 'pending',
      location: 'Rohini, Delhi',
      latitude: 28.7438,
      longitude: 77.0672,
      created_at: '2024-01-12'
    },
    {
      id: '5',
      title: 'Traffic Signal Not Working',
      priority: 'high',
      status: 'resolved',
      location: 'Saket, Delhi',
      latitude: 28.5245,
      longitude: 77.2065,
      created_at: '2024-01-11'
    },
    {
      id: '6',
      title: 'Sewage Overflow',
      priority: 'high',
      status: 'pending',
      location: 'Pitampura, Delhi',
      latitude: 28.6980,
      longitude: 77.1425,
      created_at: '2024-01-10'
    },
    {
      id: '7',
      title: 'Street Light Flickering',
      priority: 'medium',
      status: 'pending',
      location: 'Janakpuri, Delhi',
      latitude: 28.6292,
      longitude: 77.0811,
      created_at: '2024-01-09'
    },
    {
      id: '8',
      title: 'Sidewalk Damaged',
      priority: 'low',
      status: 'in_progress',
      location: 'Vasant Vihar, Delhi',
      latitude: 28.5562,
      longitude: 77.1000,
      created_at: '2024-01-08'
    },
    {
      id: '9',
      title: 'Electricity Pole Leaning',
      priority: 'high',
      status: 'pending',
      location: 'Shahdara, Delhi',
      latitude: 28.6711,
      longitude: 77.2905,
      created_at: '2024-01-07'
    },
    {
      id: '10',
      title: 'Park Bench Broken',
      priority: 'low',
      status: 'resolved',
      location: 'Central Delhi',
      latitude: 28.6139,
      longitude: 77.2090,
      created_at: '2024-01-06'
    }
  ];

  useEffect(() => {
    const fetchIssues = async () => {
      setLoading(true);
      try {
        const result = await getDelhiIssuesForHeatmap();
        if (result.success && result.issues) {
          setIssues(result.issues);
        } else {
          // Fallback to mock data if API fails
          setIssues(mockIssues);
          console.warn('Using mock data for heatmap:', result.error);
        }
      } catch (error) {
        console.error('Error fetching issues for heatmap:', error);
        setIssues(mockIssues);
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'medium': return <Info className="h-4 w-4 text-yellow-600" />;
      case 'low': return <CheckCircle className="h-4 w-4 text-orange-600" />;
      default: return <MapPin className="h-4 w-4 text-gray-600" />;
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

  const highPriorityIssues = issues.filter(issue => issue.priority === 'high');
  const mediumPriorityIssues = issues.filter(issue => issue.priority === 'medium');
  const lowPriorityIssues = issues.filter(issue => issue.priority === 'low');

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {variant === 'sidebar' ? (
          <button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors text-muted-foreground hover:bg-secondary hover:text-foreground">
            <MapPin size={20} />
            <span>Delhi Heatmap</span>
          </button>
        ) : (
          <Button variant="outline" size="sm" className="gap-2">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
            </div>
            Delhi Heatmap
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Delhi Issue Heatmap
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2 text-muted-foreground">Loading Delhi issues...</span>
            </div>
          )}
          
          {!loading && (
            <>
              {/* Priority Summary */}
              <div className="grid grid-cols-3 gap-4">
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-red-800 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  High Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-800">{highPriorityIssues.length}</div>
                <p className="text-xs text-red-600">Critical issues</p>
              </CardContent>
            </Card>

            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-yellow-800 flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Medium Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-800">{mediumPriorityIssues.length}</div>
                <p className="text-xs text-yellow-600">Moderate issues</p>
              </CardContent>
            </Card>

            <Card className="border-orange-200 bg-orange-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-orange-800 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Low Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-800">{lowPriorityIssues.length}</div>
                <p className="text-xs text-orange-600">Minor issues</p>
              </CardContent>
            </Card>
          </div>

          {/* Issues by Priority */}
          <Tabs defaultValue="map" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="map" className="flex items-center gap-2">
                <Map className="h-4 w-4" />
                Map View
              </TabsTrigger>
              <TabsTrigger value="high" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                High ({highPriorityIssues.length})
              </TabsTrigger>
              <TabsTrigger value="medium" className="flex items-center gap-2">
                <Info className="h-4 w-4" />
                Medium ({mediumPriorityIssues.length})
              </TabsTrigger>
              <TabsTrigger value="low" className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Low ({lowPriorityIssues.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="map" className="space-y-4">
              <HeatmapMap 
                issues={issues} 
                height="500px"
                className="w-full"
              />
            </TabsContent>

            <TabsContent value="high" className="space-y-2">
              {highPriorityIssues.map((issue) => (
                <Card key={issue.id} className="border-l-4 border-l-red-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-medium">{issue.title}</h4>
                        <p className="text-sm text-muted-foreground">{issue.location}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(issue.status)}>
                            {issue.status.replace('_', ' ')}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getPriorityIcon(issue.priority)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="medium" className="space-y-2">
              {mediumPriorityIssues.map((issue) => (
                <Card key={issue.id} className="border-l-4 border-l-yellow-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-medium">{issue.title}</h4>
                        <p className="text-sm text-muted-foreground">{issue.location}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(issue.status)}>
                            {issue.status.replace('_', ' ')}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getPriorityIcon(issue.priority)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="low" className="space-y-2">
              {lowPriorityIssues.map((issue) => (
                <Card key={issue.id} className="border-l-4 border-l-orange-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-medium">{issue.title}</h4>
                        <p className="text-sm text-muted-foreground">{issue.location}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(issue.status)}>
                            {issue.status.replace('_', ' ')}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getPriorityIcon(issue.priority)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
                         </TabsContent>
           </Tabs>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DelhiHeatmap;
