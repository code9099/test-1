import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useRealtimeVotes = (issueId: string) => {
  const [voteData, setVoteData] = useState<{
    upvotes: number;
    downvotes: number;
  } | null>(null);

  useEffect(() => {
    if (!issueId) return;

    // Fetch initial vote counts
    const fetchVoteCounts = async () => {
      const { data: votes } = await supabase
        .from('votes')
        .select('vote_type')
        .eq('issue_id', issueId);

      if (votes) {
        const upvotes = votes.filter(v => v.vote_type === 'up').length;
        const downvotes = votes.filter(v => v.vote_type === 'down').length;
        setVoteData({ upvotes, downvotes });
      }
    };

    fetchVoteCounts();

    // Subscribe to vote changes for this specific issue
    const channel = supabase
      .channel(`votes-${issueId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `issue_id=eq.${issueId}`,
        },
        () => {
          // Refetch vote counts when any vote changes
          fetchVoteCounts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [issueId]);

  return voteData;
};
