import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff } from 'lucide-react';

export const RealtimeStatus = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  useEffect(() => {
    // Create a test channel to check realtime connection
    const channel = supabase
      .channel('realtime-status-test')
      .on('presence', { event: 'sync' }, () => {
        setIsConnected(true);
        setStatus('connected');
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setIsConnected(true);
          setStatus('connected');
        } else if (status === 'CHANNEL_ERROR') {
          setIsConnected(false);
          setStatus('disconnected');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getStatusInfo = () => {
    switch (status) {
      case 'connected':
        return {
          icon: <Wifi className="h-3 w-3" />,
          text: 'Live',
          color: 'bg-green-500 text-white'
        };
      case 'connecting':
        return {
          icon: <Wifi className="h-3 w-3 animate-pulse" />,
          text: 'Connecting...',
          color: 'bg-yellow-500 text-white'
        };
      case 'disconnected':
        return {
          icon: <WifiOff className="h-3 w-3" />,
          text: 'Offline',
          color: 'bg-red-500 text-white'
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <Badge className={`${statusInfo.color} text-xs flex items-center gap-1`}>
      {statusInfo.icon}
      {statusInfo.text}
    </Badge>
  );
};
