import { supabase } from './client';

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  text_content: string;
  is_active: boolean;
}

export interface EmailNotification {
  id: string;
  user_id: string;
  template_name: string;
  recipient_email: string;
  subject: string;
  content: string;
  status: 'pending' | 'sent' | 'failed';
  sent_at: string | null;
  error_message: string | null;
  metadata: any;
  created_at: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  email_notifications: boolean;
  complaint_confirmation: boolean;
  status_updates: boolean;
  department_responses: boolean;
}

// Send complaint confirmation email
export const sendComplaintConfirmation = async (
  userId: string,
  trackingId: string,
  issueType: string,
  location: string,
  department: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { data, error } = await supabase.rpc('send_complaint_confirmation', {
      p_user_id: userId,
      p_tracking_id: trackingId,
      p_issue_type: issueType,
      p_location: location,
      p_department: department
    });

    if (error) {
      console.error('Error sending complaint confirmation:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error sending complaint confirmation:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Send status update email
export const sendStatusUpdateEmail = async (
  userId: string,
  trackingId: string,
  oldStatus: string,
  newStatus: string,
  updateMessage: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // Get user details
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      return { success: false, error: 'User not found' };
    }

    // Get email template
    const { data: template, error: templateError } = await supabase
      .from('email_templates')
      .select('*')
      .eq('name', 'status_update')
      .eq('is_active', true)
      .single();

    if (templateError || !template) {
      return { success: false, error: 'Email template not found' };
    }

    // Build tracking URL
    const trackingUrl = `${window.location.origin}/tracking/${trackingId}`;

    // Replace template variables
    let subject = template.subject;
    let content = template.html_content;

    content = content.replace(/{{user_name}}/g, user.user.user_metadata?.name || 'User');
    content = content.replace(/{{tracking_id}}/g, trackingId);
    content = content.replace(/{{old_status}}/g, oldStatus);
    content = content.replace(/{{new_status}}/g, newStatus);
    content = content.replace(/{{update_message}}/g, updateMessage);
    content = content.replace(/{{tracking_url}}/g, trackingUrl);

    // Send email notification
    const { data, error } = await supabase.rpc('send_email_notification', {
      p_user_id: userId,
      p_template_name: 'status_update',
      p_recipient_email: user.user.email || '',
      p_subject: subject,
      p_content: content,
      p_metadata: {
        tracking_id: trackingId,
        old_status: oldStatus,
        new_status: newStatus,
        update_message: updateMessage
      }
    });

    if (error) {
      console.error('Error sending status update email:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error sending status update email:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Send department response email
export const sendDepartmentResponseEmail = async (
  userId: string,
  trackingId: string,
  department: string,
  responseMessage: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // Get user details
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      return { success: false, error: 'User not found' };
    }

    // Get email template
    const { data: template, error: templateError } = await supabase
      .from('email_templates')
      .select('*')
      .eq('name', 'department_response')
      .eq('is_active', true)
      .single();

    if (templateError || !template) {
      return { success: false, error: 'Email template not found' };
    }

    // Build tracking URL
    const trackingUrl = `${window.location.origin}/tracking/${trackingId}`;

    // Replace template variables
    let subject = template.subject;
    let content = template.html_content;

    content = content.replace(/{{user_name}}/g, user.user.user_metadata?.name || 'User');
    content = content.replace(/{{tracking_id}}/g, trackingId);
    content = content.replace(/{{department}}/g, department);
    content = content.replace(/{{response_message}}/g, responseMessage);
    content = content.replace(/{{tracking_url}}/g, trackingUrl);

    // Send email notification
    const { data, error } = await supabase.rpc('send_email_notification', {
      p_user_id: userId,
      p_template_name: 'department_response',
      p_recipient_email: user.user.email || '',
      p_subject: subject,
      p_content: content,
      p_metadata: {
        tracking_id: trackingId,
        department: department,
        response_message: responseMessage
      }
    });

    if (error) {
      console.error('Error sending department response email:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error sending department response email:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get user notification preferences
export const getNotificationPreferences = async (userId: string): Promise<{
  success: boolean;
  preferences?: NotificationPreferences;
  error?: string;
}> => {
  try {
    const { data: preferences, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error fetching notification preferences:', error);
      return { success: false, error: error.message };
    }

    return { success: true, preferences: preferences || null };
  } catch (error) {
    console.error('Unexpected error fetching notification preferences:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Update user notification preferences
export const updateNotificationPreferences = async (
  userId: string,
  preferences: Partial<NotificationPreferences>
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.error('Error updating notification preferences:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error updating notification preferences:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};

// Get email notification history
export const getEmailNotificationHistory = async (userId: string): Promise<{
  success: boolean;
  notifications?: EmailNotification[];
  error?: string;
}> => {
  try {
    const { data: notifications, error } = await supabase
      .from('email_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching email notification history:', error);
      return { success: false, error: error.message };
    }

    return { success: true, notifications: notifications || [] };
  } catch (error) {
    console.error('Unexpected error fetching email notification history:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
};
