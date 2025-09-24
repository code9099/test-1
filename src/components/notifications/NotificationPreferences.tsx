import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { 
  getNotificationPreferences, 
  updateNotificationPreferences,
  NotificationPreferences 
} from '@/integrations/supabase/notifications';
import { Bell, Mail, CheckCircle, AlertCircle } from 'lucide-react';

const NotificationPreferences = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      loadPreferences();
    }
  }, [user]);

  const loadPreferences = async () => {
    if (!user) return;

    try {
      const result = await getNotificationPreferences(user.id);
      if (result.success) {
        setPreferences(result.preferences);
      } else {
        console.error('Error loading preferences:', result.error);
      }
    } catch (error) {
      console.error('Unexpected error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (key: keyof NotificationPreferences) => {
    if (!user || !preferences) return;

    setSaving(true);
    try {
      const updatedPreferences = {
        ...preferences,
        [key]: !preferences[key]
      };

      const result = await updateNotificationPreferences(user.id, updatedPreferences);
      if (result.success) {
        setPreferences(updatedPreferences);
        toast({
          title: "Preferences Updated",
          description: "Your notification preferences have been saved.",
        });
      } else {
        toast({
          title: "Update Failed",
          description: result.error || "Failed to update preferences.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
      toast({
        title: "Update Failed",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Please sign in to manage your notification preferences.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Manage how you receive email notifications about your complaints and updates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="email-notifications" className="text-base font-medium">
                  Email Notifications
                </Label>
                <p className="text-sm text-muted-foreground">
                  Receive email notifications for all updates
                </p>
              </div>
              <Switch
                id="email-notifications"
                checked={preferences?.email_notifications ?? true}
                onCheckedChange={() => handleToggle('email_notifications')}
                disabled={saving}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="complaint-confirmation" className="text-base font-medium">
                  Complaint Confirmations
                </Label>
                <p className="text-sm text-muted-foreground">
                  Get confirmation emails when you submit complaints
                </p>
              </div>
              <Switch
                id="complaint-confirmation"
                checked={preferences?.complaint_confirmation ?? true}
                onCheckedChange={() => handleToggle('complaint_confirmation')}
                disabled={saving || !preferences?.email_notifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="status-updates" className="text-base font-medium">
                  Status Updates
                </Label>
                <p className="text-sm text-muted-foreground">
                  Receive emails when your complaint status changes
                </p>
              </div>
              <Switch
                id="status-updates"
                checked={preferences?.status_updates ?? true}
                onCheckedChange={() => handleToggle('status_updates')}
                disabled={saving || !preferences?.email_notifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="department-responses" className="text-base font-medium">
                  Department Responses
                </Label>
                <p className="text-sm text-muted-foreground">
                  Get notified when departments respond to your complaints
                </p>
              </div>
              <Switch
                id="department-responses"
                checked={preferences?.department_responses ?? true}
                onCheckedChange={() => handleToggle('department_responses')}
                disabled={saving || !preferences?.email_notifications}
              />
            </div>
          </div>

          {saving && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              Saving preferences...
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-medium text-blue-900">Notification Types</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• <strong>Complaint Confirmations:</strong> Confirmation when you submit a new complaint</li>
                  <li>• <strong>Status Updates:</strong> When your complaint status changes (pending → in progress → resolved)</li>
                  <li>• <strong>Department Responses:</strong> Official responses from government departments</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email History
          </CardTitle>
          <CardDescription>
            View your recent email notifications and their status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Email history will be available here soon.</p>
            <p className="text-sm">You can track all notifications sent to your email address.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationPreferences;
