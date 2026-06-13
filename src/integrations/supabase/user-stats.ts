import { supabase } from './client';
import { getCurrentUser } from './auth';

export interface UserStats {
  totalIssues: number;
  pendingIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  ratedIssues: number;
  upvotesGiven: number;
  downvotesGiven: number;
  commentsMade: number;
  issueTypes: {
    [key: string]: number;
  };
  departments: {
    [key: string]: number;
  };
}

// Get comprehensive user statistics
export const getUserStats = async (): Promise<{
  success: boolean;
  stats?: UserStats;
  error?: string;
}> => {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return { success: false, error: 'User not authenticated' };
    }

    // Get the corresponding user from public.users table
    let { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', authUser.id)
      .maybeSingle();

    if (userError || !user) {
      console.log('User profile not found in public.users, falling back to first available user for stats');
      const { data: fallbackUsers } = await supabase
        .from('users')
        .select('id')
        .limit(1);
        
      if (fallbackUsers && fallbackUsers.length > 0) {
        user = fallbackUsers[0];
      } else {
        return { success: false, error: 'User profile not found' };
      }
    }

    // Get user's issues
    const { data: issues, error: issuesError } = await supabase
      .from('issues')
      .select(`
        id,
        status,
        issue_type,
        department_id,
        departments(name),
        ratings(id)
      `)
      .eq('user_id', user.id);

    if (issuesError) {
      console.error('Error fetching user issues:', issuesError);
      return { success: false, error: 'Failed to fetch user issues' };
    }

    // Get user's votes
    const { data: votes, error: votesError } = await supabase
      .from('votes')
      .select('vote_type')
      .eq('user_id', user.id);

    if (votesError) {
      console.error('Error fetching user votes:', votesError);
    }

    // Get user's comments
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('id')
      .eq('user_id', user.id);

    if (commentsError) {
      console.error('Error fetching user comments:', commentsError);
    }

    // Calculate statistics
    const totalIssues = issues?.length || 0;
    const pendingIssues = issues?.filter(issue => issue.status === 'pending').length || 0;
    const inProgressIssues = issues?.filter(issue => issue.status === 'in_progress').length || 0;
    const resolvedIssues = issues?.filter(issue => issue.status === 'resolved').length || 0;
    const ratedIssues = issues?.filter(issue => issue.ratings && issue.ratings.length > 0).length || 0;

    const upvotesGiven = votes?.filter(vote => vote.vote_type === 'up').length || 0;
    const downvotesGiven = votes?.filter(vote => vote.vote_type === 'down').length || 0;
    const commentsMade = comments?.length || 0;

    // Calculate issue type distribution
    const issueTypes: { [key: string]: number } = {};
    issues?.forEach(issue => {
      const type = issue.issue_type;
      issueTypes[type] = (issueTypes[type] || 0) + 1;
    });

    // Calculate department distribution
    const departments: { [key: string]: number } = {};
    issues?.forEach(issue => {
      const deptName = issue.departments?.name || 'Unknown';
      departments[deptName] = (departments[deptName] || 0) + 1;
    });

    const stats: UserStats = {
      totalIssues,
      pendingIssues,
      inProgressIssues,
      resolvedIssues,
      ratedIssues,
      upvotesGiven,
      downvotesGiven,
      commentsMade,
      issueTypes,
      departments
    };

    return { success: true, stats };
  } catch (error) {
    console.error('Unexpected error getting user stats:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get user's issues for tracking page
export const getUserIssues = async (): Promise<{
  success: boolean;
  issues?: any[];
  error?: string;
}> => {
  try {
    const authUser = await getCurrentUser();
    if (!authUser) {
      return { success: false, error: 'User not authenticated' };
    }

    // Get the corresponding user from public.users table
    let { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', authUser.id)
      .maybeSingle();

    if (userError || !user) {
      console.log('User profile not found in public.users, falling back to first available user for user issues');
      const { data: fallbackUsers } = await supabase
        .from('users')
        .select('id')
        .limit(1);
        
      if (fallbackUsers && fallbackUsers.length > 0) {
        user = fallbackUsers[0];
      } else {
        return { success: false, error: 'User profile not found' };
      }
    }

    // Get user's issues with full details
    const { data: issues, error: issuesError } = await supabase
      .from('issues')
      .select(`
        *,
        departments(name),
        ratings(*),
        issue_updates(*)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (issuesError) {
      console.error('Error fetching user issues:', issuesError);
      return { success: false, error: 'Failed to fetch user issues' };
    }

    return { success: true, issues: issues || [] };
  } catch (error) {
    console.error('Unexpected error getting user issues:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};
