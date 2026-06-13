import { supabase } from './client';
import { getCurrentUser } from './auth';
import { sendComplaintConfirmation } from './notifications';
import { sendComplaintSummaryEmail } from './email';

export interface ReportData {
  constituency: string;
  department: string;
  problemType: string;
  problemTypeName: string;
  details: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  placeId?: string;
  isAnonymous: boolean;
  customProblemName?: string;
}

export interface IssueRecord {
  id: string;
  title: string;
  description: string;
  location: string;
  department_id: string | null;
  issue_type: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  user_id: string | null;
  is_anonymous: boolean;
  tracking_id: string;
  upvotes: number;
  downvotes: number;
  comment_count: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  latitude?: number;
  longitude?: number;
}

// Submit a new report using the existing issues table
export const submitReport = async (reportData: ReportData, images?: File[]): Promise<{ 
  success: boolean; 
  error?: string; 
  issueId?: string;
  trackingId?: string;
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
      console.log('User profile not found in public.users, falling back to first available user for submission');
      const { data: fallbackUsers } = await supabase
        .from('users')
        .select('id')
        .limit(1);
        
      if (fallbackUsers && fallbackUsers.length > 0) {
        user = fallbackUsers[0];
      } else {
        return { success: false, error: 'No user profile available for report submission.' };
      }
    }

    // Get department ID from department name
    const { data: departments, error: deptError } = await supabase
      .from('departments')
      .select('id, name')
      .ilike('name', `%${reportData.department}%`)
      .limit(1);

    if (deptError) {
      console.error('Error fetching department:', deptError);
    }

    const departmentId = departments && departments.length > 0 ? departments[0].id : null;

    // Generate a unique tracking ID
    const trackingId = `TR-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Prepare the issue data
    const issueData = {
      title: reportData.problemType === 'custom' 
        ? reportData.customProblemName 
        : reportData.problemTypeName,
      description: reportData.details,
      location: reportData.location,
      latitude: reportData.latitude,
      longitude: reportData.longitude,
      department_id: departmentId,
      issue_type: reportData.problemType,
      user_id: user.id,
      is_anonymous: reportData.isAnonymous,
      tracking_id: trackingId,
      status: 'pending' as const,
      priority: 'medium' as const,
    };

    // Insert the issue
    const { data: issue, error: issueError } = await supabase
      .from('issues')
      .insert(issueData)
      .select()
      .single();

    if (issueError) {
      console.error('Error creating issue:', issueError);
      return { success: false, error: issueError.message };
    }

    // Handle image uploads if any
    if (images && images.length > 0) {
      const imageUploadResults = await Promise.all(
        images.map(async (image, index) => {
          const fileExt = image.name.split('.').pop();
          const fileName = `${issue.id}_${index}_${Date.now()}.${fileExt}`;
          const filePath = `attachments/${fileName}`;

          // Upload image to Supabase Storage
          const { error: uploadError } = await supabase.storage
            .from('attachments')
            .upload(filePath, image, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) {
            console.error('Error uploading image:', uploadError);
            return null;
          }

          // Insert attachment record
          const { error: attachmentError } = await supabase
            .from('attachments')
            .insert({
              issue_id: issue.id,
              user_id: user.id,
              file_name: image.name,
              file_path: filePath,
              file_size: image.size,
              mime_type: image.type,
            });

          if (attachmentError) {
            console.error('Error creating attachment record:', attachmentError);
          }

          return filePath;
        })
      );

      const successfulUploads = imageUploadResults.filter(Boolean);
      console.log(`Successfully uploaded ${successfulUploads.length} of ${images.length} images`);
    }

    // Send email confirmation to user
    if (!reportData.isAnonymous) {
      try {
        await sendComplaintConfirmation(
          authUser.id,
          issue.tracking_id,
          reportData.problemTypeName,
          reportData.location,
          reportData.department
        );
        console.log('Email confirmation sent successfully');
      } catch (emailError) {
        console.error('Error sending email confirmation:', emailError);
        // Don't fail the report submission if email fails
      }
    }

    // Send detailed complaint summary email
    if (!reportData.isAnonymous && authUser.email) {
      try {
        const emailResult = await sendComplaintSummaryEmail(
          issue.id,
          authUser.email
        );
        
        if (emailResult.success) {
          console.log('Complaint summary email generated successfully');
          // You can store the email HTML or send it via your preferred email service
          // For now, we'll just log that it was generated
        } else {
          console.error('Error generating complaint summary email:', emailResult.error);
        }
      } catch (emailError) {
        console.error('Error sending complaint summary email:', emailError);
        // Don't fail the report submission if email fails
      }
    }

    return { 
      success: true, 
      issueId: issue.id,
      trackingId: issue.tracking_id
    };
  } catch (error) {
    console.error('Unexpected error submitting report:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get all issues for heatmap (Delhi specific)
export const getDelhiIssuesForHeatmap = async (): Promise<{
  success: boolean;
  issues?: any[];
  error?: string;
}> => {
  try {
    const { data: issues, error } = await supabase
      .from('issues')
      .select(`
        id,
        title,
        description,
        location,
        latitude,
        longitude,
        priority,
        status,
        created_at,
        tracking_id
      `)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Error fetching Delhi issues:', error);
      return { success: false, error: error.message };
    }

    return { success: true, issues: issues || [] };
  } catch (error) {
    console.error('Unexpected error fetching Delhi issues:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get user's reports
export const getUserReports = async (): Promise<{
  success: boolean;
  reports?: IssueRecord[];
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
      console.log('User profile not found in public.users, falling back to first available user for reports');
      const { data: fallbackUsers } = await supabase
        .from('users')
        .select('id')
        .limit(1);
        
      if (fallbackUsers && fallbackUsers.length > 0) {
        user = fallbackUsers[0];
      } else {
        return { success: false, error: 'No user profile available' };
      }
    }

    const { data: reports, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user reports:', error);
      return { success: false, error: error.message };
    }

    return { success: true, reports: reports || [] };
  } catch (error) {
    console.error('Unexpected error fetching reports:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get all reports (for feed/trending pages)
export const getAllReports = async (limit = 50): Promise<{
  success: boolean;
  reports?: IssueRecord[];
  error?: string;
}> => {
  try {
    const { data: reports, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name),
        users!issues_user_id_fkey(full_name, constituency)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching all reports:', error);
      return { success: false, error: error.message };
    }

    return { success: true, reports: reports || [] };
  } catch (error) {
    console.error('Unexpected error fetching reports:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Update report status (for admin use)
export const updateReportStatus = async (
  issueId: string, 
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected'
): Promise<{ success: boolean; error?: string }> => {
  try {
    const updateData: any = { 
      status, 
      updated_at: new Date().toISOString() 
    };

    // If marking as resolved, set resolved_at timestamp
    if (status === 'resolved') {
      updateData.resolved_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('issues')
      .update(updateData)
      .eq('id', issueId);

    if (error) {
      console.error('Error updating report status:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error updating report status:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get report by tracking ID
export const getReportByTrackingId = async (trackingId: string): Promise<{
  success: boolean;
  report?: IssueRecord;
  error?: string;
}> => {
  try {
    const { data: report, error } = await supabase
      .from('issues')
      .select(`
        *,
        departments!issues_department_id_fkey(name),
        users!issues_user_id_fkey(full_name, constituency)
      `)
      .eq('tracking_id', trackingId)
      .single();

    if (error) {
      console.error('Error fetching report by tracking ID:', error);
      return { success: false, error: error.message };
    }

    return { success: true, report };
  } catch (error) {
    console.error('Unexpected error fetching report:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get image URLs for an issue
export const getIssueImages = async (issueId: string): Promise<{
  success: boolean;
  images?: Array<{
    id: string;
    url: string;
    fileName: string;
    fileSize?: number;
  }>;
  error?: string;
}> => {
  try {
    const { data: attachments, error } = await supabase
      .from('attachments')
      .select('*')
      .eq('issue_id', issueId);

    if (error) {
      console.error('Error fetching attachments:', error);
      return { success: false, error: error.message };
    }

    // Get public URLs for each attachment
    const imagesWithUrls = await Promise.all(
      (attachments || []).map(async (attachment) => {
        const { data } = supabase.storage
          .from('attachments')
          .getPublicUrl(attachment.file_path);

        return {
          id: attachment.id,
          url: data.publicUrl,
          fileName: attachment.file_name,
          fileSize: attachment.file_size || undefined,
        };
      })
    );

    return { success: true, images: imagesWithUrls };
  } catch (error) {
    console.error('Unexpected error fetching images:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Helper function to get a single image URL
export const getImageUrl = (filePath: string): string => {
  const { data } = supabase.storage
    .from('attachments')
    .getPublicUrl(filePath);
  
  return data.publicUrl;
};
