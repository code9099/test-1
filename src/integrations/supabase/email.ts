import { supabase } from './client'

export interface EmailComplaintSummary {
  complaintId: string
  recipientEmail: string
}

export const sendComplaintSummaryEmail = async (
  complaintId: string,
  recipientEmail: string
): Promise<{
  success: boolean
  error?: string
  emailHTML?: string
  complaintSummary?: any
}> => {
  try {
    // First, get the complaint details to generate email content
    const { data: issue, error: issueError } = await supabase
      .from('issues')
      .select(`
        id,
        title,
        description,
        location,
        issue_type,
        tracking_id,
        status,
        created_at,
        is_anonymous,
        users!issues_user_id_fkey(full_name, email, constituency),
        departments!issues_department_id_fkey(name)
      `)
      .eq('id', complaintId)
      .single()

    if (issueError || !issue) {
      return {
        success: false,
        error: 'Complaint not found'
      }
    }

    // Fetch attached images
    const { data: attachments } = await supabase
      .from('attachments')
      .select('file_path')
      .eq('issue_id', complaintId)

    // Prepare complaint summary
    const complaintSummary = {
      id: issue.id,
      title: issue.title,
      description: issue.description,
      location: issue.location,
      department: issue.departments?.name || 'Unknown Department',
      problemType: issue.issue_type,
      trackingId: issue.tracking_id,
      status: issue.status,
      createdAt: issue.created_at,
      user: {
        full_name: issue.is_anonymous ? 'Anonymous User' : (issue.users?.full_name || 'Unknown User'),
        email: issue.users?.email || '',
        constituency: issue.users?.constituency || 'Unknown'
      },
      images: attachments?.map(att => {
        const { data } = supabase.storage
          .from('issue-images')
          .getPublicUrl(att.file_path)
        return data.publicUrl
      }) || []
    }

    // Generate email HTML
    const emailHTML = generateEmailHTML(complaintSummary)

    // Generate plain text version for email clients that don't support HTML
    const plainTextContent = `
Complaint Summary - ${complaintSummary.trackingId}

Issue Title: ${complaintSummary.title}
Description: ${complaintSummary.description}
Location: ${complaintSummary.location}
Department: ${complaintSummary.department}
Status: ${complaintSummary.status}
Reported By: ${complaintSummary.user.full_name}
Date: ${new Date(complaintSummary.createdAt).toLocaleDateString()}

Thank you for helping improve our community!
This is an automated message from the Municipal Complaint System.
    `.trim()

    // Send email using the existing send-email function
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: recipientEmail,
        subject: `Complaint Summary - ${complaintSummary.trackingId}`,
        content: emailHTML,
        plainText: plainTextContent,
        type: 'complaint_summary'
      }
    })

    if (error) {
      console.error('Error calling Edge Function:', error)
      return {
        success: false,
        error: error.message || 'Failed to send email'
      }
    }

    return {
      success: true,
      emailHTML: emailHTML,
      complaintSummary: complaintSummary
    }
  } catch (error) {
    console.error('Unexpected error sending complaint summary email:', error)
    return {
      success: false,
      error: 'An unexpected error occurred while sending email'
    }
  }
}

// Helper function to generate email HTML
function generateEmailHTML(complaint: any): string {
  const statusColor = {
    pending: '#f59e0b',
    in_progress: '#3b82f6',
    resolved: '#10b981',
    rejected: '#ef4444'
  }[complaint.status] || '#6b7280'

  const statusText = {
    pending: 'Pending Review',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    rejected: 'Rejected'
  }[complaint.status] || 'Unknown'

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Complaint Summary - ${complaint.trackingId}</title>
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0; 
            padding: 0; 
            background-color: #f5f5f5; 
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background-color: #ffffff; 
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); 
            border-radius: 12px; 
            overflow: hidden; 
        }
        .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 40px 30px; 
            text-align: center; 
        }
        .header h1 { 
            margin: 0 0 10px 0; 
            font-size: 28px; 
            font-weight: 600; 
        }
        .header p { 
            margin: 0; 
            font-size: 16px; 
            opacity: 0.9; 
        }
        .content { 
            padding: 40px 30px; 
        }
        .tracking-id { 
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); 
            padding: 20px; 
            border-radius: 12px; 
            text-align: center; 
            border: 2px solid #e2e8f0; 
            margin-bottom: 30px; 
        }
        .tracking-id .label { 
            font-size: 14px; 
            color: #64748b; 
            margin-bottom: 8px; 
            text-transform: uppercase; 
            letter-spacing: 1px; 
        }
        .tracking-id .id { 
            font-family: 'Courier New', monospace; 
            font-size: 20px; 
            font-weight: bold; 
            color: #1e293b; 
        }
        .status-badge { 
            display: inline-block; 
            padding: 12px 24px; 
            border-radius: 25px; 
            color: white; 
            font-weight: 600; 
            font-size: 14px; 
            text-transform: uppercase; 
            letter-spacing: 0.5px; 
            background-color: ${statusColor}; 
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); 
            margin-bottom: 30px; 
        }
        .detail-section { 
            margin-bottom: 25px; 
        }
        .detail-label { 
            font-weight: 600; 
            color: #1e293b; 
            margin-bottom: 8px; 
            font-size: 14px; 
            text-transform: uppercase; 
            letter-spacing: 0.5px; 
        }
        .detail-value { 
            color: #475569; 
            font-size: 16px; 
            line-height: 1.5; 
            padding: 12px 16px; 
            background-color: #f8fafc; 
            border-radius: 8px; 
            border-left: 4px solid #667eea; 
        }
        .footer { 
            margin-top: 40px; 
            padding-top: 30px; 
            border-top: 2px solid #e2e8f0; 
            text-align: center; 
            color: #64748b; 
        }
        .footer p { 
            margin: 8px 0; 
            font-size: 14px; 
        }
        .footer .highlight { 
            color: #667eea; 
            font-weight: 600; 
        }
        @media only screen and (max-width: 600px) {
            .container { margin: 10px; }
            .header { padding: 30px 20px; }
            .content { padding: 30px 20px; }
            .header h1 { font-size: 24px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🏛️ Complaint Summary</h1>
            <p>Your issue has been successfully reported and is being reviewed</p>
        </div>
        
        <div class="content">
            <div class="tracking-id">
                <div class="label">Tracking ID</div>
                <div class="id">${complaint.trackingId}</div>
            </div>
            
            <div style="text-align: center; margin-bottom: 30px;">
                <span class="status-badge">${statusText}</span>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Issue Title</div>
                <div class="detail-value">${complaint.title}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Description</div>
                <div class="detail-value">${complaint.description}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Location</div>
                <div class="detail-value">📍 ${complaint.location}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Department</div>
                <div class="detail-value">🏢 ${complaint.department}</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Reported By</div>
                <div class="detail-value">👤 ${complaint.user.full_name} (${complaint.user.constituency})</div>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">Date Reported</div>
                <div class="detail-value">📅 ${new Date(complaint.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })}</div>
            </div>
            
            <div class="footer">
                <p class="highlight">Thank you for helping improve our community! 🏘️</p>
                <p>You can track the progress of this issue using the tracking ID above.</p>
                <p><small>This is an automated message from the <strong>जनConnect</strong> Municipal Complaint System.</small></p>
            </div>
        </div>
    </div>
</body>
</html>
  `
}

// Function to send email using browser's mailto functionality as fallback
export const sendEmailViaMailto = (
  subject: string,
  body: string,
  recipientEmail: string
): void => {
  const mailtoLink = `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  window.open(mailtoLink, '_blank')
}

// Function to copy email content to clipboard
export const copyEmailToClipboard = async (emailHTML: string): Promise<boolean> => {
  try {
    // Convert HTML to plain text for clipboard
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = emailHTML
    const plainText = tempDiv.textContent || tempDiv.innerText || ''
    
    await navigator.clipboard.writeText(plainText)
    return true
  } catch (error) {
    console.error('Error copying to clipboard:', error)
    return false
  }
}
