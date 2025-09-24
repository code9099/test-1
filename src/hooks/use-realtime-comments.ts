import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useRealtimeComments = (issueId: string) => {
  const [commentCount, setCommentCount] = useState<number>(0);

  useEffect(() => {
    if (!issueId) return;

    // Fetch initial comment count
    const fetchCommentCount = async () => {
      const { data: comments } = await supabase
        .from('comments')
        .select('id')
        .eq('issue_id', issueId);

      setCommentCount(comments?.length || 0);
    };

    fetchCommentCount();

    // Subscribe to comment changes for this specific issue
    const channel = supabase
      .channel(`comments-${issueId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `issue_id=eq.${issueId}`,
        },
        () => {
          // Refetch comment count when any comment changes
          fetchCommentCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [issueId]);

  return commentCount;
};
