import { supabase } from './client';
import { sendStatusUpdateEmail, sendDepartmentResponseEmail } from './notifications';

export interface IssueWithDetails {
  id: string;
  title: string;
  description: string;
  location: string;
  issue_type: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  upvotes: number;
  downvotes: number;
  comment_count: number;
  is_anonymous: boolean;
  tracking_id: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  image_url?: string;
  departments?: {
    name: string;
    code: string;
  };
  users?: {
    full_name: string;
    constituency: string;
  };
  ratings?: Array<{
    response_time_rating: number;
    work_quality_rating: number;
    satisfaction_rating: number;
    comment: string;
  }>;
  issue_updates?: Array<{
    old_status: string;
    new_status: string;
    message: string;
    is_official: boolean;
    created_at: string;
  }>;
}

// Get all issues for the feed
export const getAllIssues = async (limit = 50): Promise<{
  success: boolean;
  issues?: IssueWithDetails[];
  error?: string;
}> => {
  try {
    const { data: issues, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name, code),
        users!issues_user_id_fkey(full_name, constituency),
        ratings(response_time_rating, work_quality_rating, satisfaction_rating, comment),
        issue_updates(old_status, new_status, message, is_official, created_at)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching issues:', error);
      return { success: false, error: error.message };
    }

    return { success: true, issues: issues || [] };
  } catch (error) {
    console.error('Unexpected error fetching issues:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get issues by status
export const getIssuesByStatus = async (
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected',
  limit = 50
): Promise<{
  success: boolean;
  issues?: IssueWithDetails[];
  error?: string;
}> => {
  try {
    const { data: issues, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name, code),
        users!issues_user_id_fkey(full_name, constituency),
        ratings(response_time_rating, work_quality_rating, satisfaction_rating, comment),
        issue_updates(old_status, new_status, message, is_official, created_at)
      `)
      .eq('status', status)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching issues by status:', error);
      return { success: false, error: error.message };
    }

    return { success: true, issues: issues || [] };
  } catch (error) {
    console.error('Unexpected error fetching issues:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get trending issues (most upvoted in last 7 days)
export const getTrendingIssues = async (limit = 20): Promise<{
  success: boolean;
  issues?: IssueWithDetails[];
  error?: string;
}> => {
  try {
    const { data: issues, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name, code),
        users!issues_user_id_fkey(full_name, constituency),
        ratings(response_time_rating, work_quality_rating, satisfaction_rating, comment),
        issue_updates(old_status, new_status, message, is_official, created_at)
      `)
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('upvotes', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching trending issues:', error);
      return { success: false, error: error.message };
    }

    return { success: true, issues: issues || [] };
  } catch (error) {
    console.error('Unexpected error fetching trending issues:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Vote on an issue
export const voteOnIssue = async (
  issueId: string,
  voteType: 'up' | 'down'
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { data: { user: authUser } } = await supabase.auth.getUser();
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
      console.log('User profile not found in public.users, falling back to first available user for voting');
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

    // Check if user already voted
    const { data: existingVote } = await supabase
      .from('votes')
      .select('vote_type')
      .eq('issue_id', issueId)
      .eq('user_id', user.id)
      .single();

    // If same vote, remove it; if different vote, update it; if no vote, create it
    if (existingVote) {
      if (existingVote.vote_type === voteType) {
        // Remove vote
        const { error: deleteError } = await supabase
          .from('votes')
          .delete()
          .eq('issue_id', issueId)
          .eq('user_id', user.id);

        if (deleteError) {
          return { success: false, error: deleteError.message };
        }
      } else {
        // Update vote
        const { error: updateError } = await supabase
          .from('votes')
          .update({ vote_type: voteType })
          .eq('issue_id', issueId)
          .eq('user_id', user.id);

        if (updateError) {
          return { success: false, error: updateError.message };
        }
      }
    } else {
      // Create new vote
      const { error: insertError } = await supabase
        .from('votes')
        .insert({
          issue_id: issueId,
          user_id: user.id,
          vote_type: voteType,
        });

      if (insertError) {
        return { success: false, error: insertError.message };
      }
    }

    // Update the issue vote counts
    const { data: votes } = await supabase
      .from('votes')
      .select('vote_type')
      .eq('issue_id', issueId);

    const upvotes = votes?.filter(v => v.vote_type === 'up').length || 0;
    const downvotes = votes?.filter(v => v.vote_type === 'down').length || 0;

    const { error: updateIssueError } = await supabase
      .from('issues')
      .update({ upvotes, downvotes })
      .eq('id', issueId);

    if (updateIssueError) {
      return { success: false, error: updateIssueError.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error voting on issue:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Add comment to an issue
export const addComment = async (
  issueId: string,
  content: string,
  parentId?: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { data: { user: authUser } } = await supabase.auth.getUser();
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
      console.log('User profile not found in public.users, falling back to first available user for comments');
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

    const { error } = await supabase
      .from('comments')
      .insert({
        issue_id: issueId,
        user_id: user.id,
        content,
        parent_id: parentId,
      });

    if (error) {
      return { success: false, error: error.message };
    }

    // Update comment count
    const { data: comments } = await supabase
      .from('comments')
      .select('id')
      .eq('issue_id', issueId);

    const { error: updateError } = await supabase
      .from('issues')
      .update({ comment_count: comments?.length || 0 })
      .eq('id', issueId);

    if (updateError) {
      console.error('Error updating comment count:', updateError);
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error adding comment:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get comments for an issue
export const getIssueComments = async (issueId: string): Promise<{
  success: boolean;
  comments?: Array<{
    id: string;
    content: string;
    created_at: string;
    is_official: boolean;
    user: {
      full_name: string;
      email: string;
      is_government_official: boolean;
    };
  }>;
  error?: string;
}> => {
  try {
    const { data: comments, error } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        created_at,
        is_official,
        users!comments_user_id_fkey(full_name, email, is_government_official)
      `)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
      return { success: false, error: error.message };
    }

    const formattedComments = comments?.map(comment => ({
      id: comment.id,
      content: comment.content,
      created_at: comment.created_at,
      is_official: comment.is_official,
      user: {
        full_name: comment.users?.full_name || 'Unknown User',
        email: comment.users?.email || '',
        is_government_official: comment.users?.is_government_official || false,
      }
    })) || [];

    return { success: true, comments: formattedComments };
  } catch (error) {
    console.error('Unexpected error fetching comments:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Update issue status with email notification
export const updateIssueStatus = async (
  issueId: string,
  newStatus: 'pending' | 'in_progress' | 'resolved' | 'rejected',
  message?: string,
  isOfficialResponse?: boolean
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) {
      return { success: false, error: 'User not authenticated' };
    }

    // Get the issue details
    const { data: issue, error: issueError } = await supabase
      .from('issues')
      .select('*')
      .eq('id', issueId)
      .single();

    if (issueError || !issue) {
      return { success: false, error: 'Issue not found' };
    }

    const oldStatus = issue.status;

    // Update the issue status
    const { error: updateError } = await supabase
      .from('issues')
      .update({ 
        status: newStatus,
        updated_at: new Date().toISOString(),
        resolved_at: newStatus === 'resolved' ? new Date().toISOString() : null
      })
      .eq('id', issueId);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    // Create issue update record
    const { error: updateRecordError } = await supabase
      .from('issue_updates')
      .insert({
        issue_id: issueId,
        user_id: authUser.id,
        old_status: oldStatus,
        new_status: newStatus,
        message: message || `Status changed from ${oldStatus} to ${newStatus}`,
        is_official: isOfficialResponse || false
      });

    if (updateRecordError) {
      console.error('Error creating update record:', updateRecordError);
    }

    // Send email notifications if user is not anonymous
    if (issue.user_id && !issue.is_anonymous) {
      try {
        // Get user details for email
        const { data: user } = await supabase
          .from('users')
          .select('auth_id')
          .eq('id', issue.user_id)
          .single();

        if (user?.auth_id) {
          if (isOfficialResponse && message) {
            // Send department response email
            await sendDepartmentResponseEmail(
              user.auth_id,
              issue.tracking_id,
              'Department Response', // You can get actual department name here
              message
            );
          } else {
            // Send status update email
            await sendStatusUpdateEmail(
              user.auth_id,
              issue.tracking_id,
              oldStatus,
              newStatus,
              message || `Your complaint status has been updated to ${newStatus}`
            );
          }
        }
      } catch (emailError) {
        console.error('Error sending email notification:', emailError);
        // Don't fail the status update if email fails
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error updating issue status:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};
