import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useRealtimeIssues = () => {
  const [issueUpdates, setIssueUpdates] = useState<{
    newIssue?: any;
    updatedIssue?: any;
    timestamp: number;
  } | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Subscribe to new issues
    const newIssuesChannel = supabase
      .channel('new-issues')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'issues',
        },
        (payload) => {
          setIssueUpdates({
            newIssue: payload.new,
            timestamp: Date.now(),
          });
          
          // Show toast notification for new issues
          toast({
            title: "New Issue Reported",
            description: `"${payload.new.title}" has been reported in your area.`,
            duration: 5000,
          });
        }
      )
      .subscribe();

    // Subscribe to issue status updates
    const statusUpdatesChannel = supabase
      .channel('issue-status-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'issues',
        },
        (payload) => {
          // Check if status changed
          if (payload.old.status !== payload.new.status) {
            setIssueUpdates({
              updatedIssue: payload.new,
              timestamp: Date.now(),
            });

            // Show toast for status changes
            const statusMessages = {
              'in_progress': 'is now being worked on',
              'resolved': 'has been resolved',
              'rejected': 'has been reviewed',
            };

            const message = statusMessages[payload.new.status as keyof typeof statusMessages] || 'has been updated';

            toast({
              title: "Issue Status Updated",
              description: `"${payload.new.title}" ${message}.`,
              duration: 5000,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(newIssuesChannel);
      supabase.removeChannel(statusUpdatesChannel);
    };
  }, [toast]);

  return issueUpdates;
};
