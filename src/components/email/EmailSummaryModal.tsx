import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { sendComplaintSummaryEmail, sendEmailViaMailto, copyEmailToClipboard } from '@/integrations/supabase/email'
import { Mail, Copy, Send, Download, Eye, EyeOff } from 'lucide-react'

interface EmailSummaryModalProps {
  isOpen: boolean
  onClose: () => void
  complaintId: string
  recipientEmail?: string
}

export const EmailSummaryModal = ({ 
  isOpen, 
  onClose, 
  complaintId, 
  recipientEmail = '' 
}: EmailSummaryModalProps) => {
  const [email, setEmail] = useState(recipientEmail)
  const [isLoading, setIsLoading] = useState(false)
  const [emailHTML, setEmailHTML] = useState<string>('')
  const [complaintSummary, setComplaintSummary] = useState<any>(null)
  const [showPreview, setShowPreview] = useState(false)
  const { toast } = useToast()

  const generateEmail = async () => {
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter a valid email address.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const result = await sendComplaintSummaryEmail(complaintId, email)
      
      if (result.success && result.emailHTML) {
        setEmailHTML(result.emailHTML)
        setComplaintSummary(result.complaintSummary)
        toast({
          title: "Email Generated",
          description: "Complaint summary email has been generated successfully.",
        })
      } else {
        toast({
          title: "Generation Failed",
          description: result.error || "Failed to generate email content.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error generating email:', error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while generating the email.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendViaMailto = () => {
    if (!emailHTML) {
      toast({
        title: "No Email Content",
        description: "Please generate the email content first.",
        variant: "destructive",
      })
      return
    }

    const subject = `Complaint Summary - ${complaintSummary?.trackingId || 'Issue Report'}`
    const plainText = emailHTML.replace(/<[^>]*>/g, '') // Remove HTML tags
    
    sendEmailViaMailto(subject, plainText, email)
    toast({
      title: "Email Client Opened",
      description: "Your default email client has been opened with the complaint summary.",
    })
  }

  const handleCopyToClipboard = async () => {
    if (!emailHTML) {
      toast({
        title: "No Email Content",
        description: "Please generate the email content first.",
        variant: "destructive",
      })
      return
    }

    const success = await copyEmailToClipboard(emailHTML)
    if (success) {
      toast({
        title: "Copied to Clipboard",
        description: "Email content has been copied to your clipboard.",
      })
    } else {
      toast({
        title: "Copy Failed",
        description: "Failed to copy email content to clipboard.",
        variant: "destructive",
      })
    }
  }

  const handleDownloadHTML = () => {
    if (!emailHTML) {
      toast({
        title: "No Email Content",
        description: "Please generate the email content first.",
        variant: "destructive",
      })
      return
    }

    const blob = new Blob([emailHTML], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `complaint-summary-${complaintSummary?.trackingId || 'report'}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "Downloaded",
      description: "Email HTML file has been downloaded.",
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Complaint Summary Email
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Email Configuration */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Recipient Email</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter recipient email address"
                  className="flex-1"
                />
                <Button 
                  onClick={generateEmail} 
                  disabled={isLoading || !email.trim()}
                  className="whitespace-nowrap"
                >
                  {isLoading ? 'Generating...' : 'Generate Email'}
                </Button>
              </div>
            </div>
          </div>

          {/* Complaint Summary Info */}
          {complaintSummary && (
            <div className="bg-muted/50 rounded-lg p-4">
              <h3 className="font-semibold mb-3">Complaint Details</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Tracking ID:</span>
                  <Badge variant="outline" className="ml-2 font-mono">
                    {complaintSummary.trackingId}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium">Status:</span>
                  <Badge className="ml-2">
                    {complaintSummary.status}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium">Title:</span>
                  <span className="ml-2">{complaintSummary.title}</span>
                </div>
                <div>
                  <span className="font-medium">Department:</span>
                  <span className="ml-2">{complaintSummary.department}</span>
                </div>
              </div>
            </div>
          )}

          {/* Email Actions */}
          {emailHTML && (
            <div className="space-y-4">
              <Separator />
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Email Actions</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {showPreview ? 'Hide Preview' : 'Show Preview'}
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={handleSendViaMailto} variant="outline">
                  <Send className="h-4 w-4 mr-2" />
                  Open Email Client
                </Button>
                <Button onClick={handleCopyToClipboard} variant="outline">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy to Clipboard
                </Button>
                <Button onClick={handleDownloadHTML} variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download HTML
                </Button>
              </div>
            </div>
          )}

          {/* Email Preview */}
          {showPreview && emailHTML && (
            <div className="space-y-4">
              <Separator />
              <h3 className="font-semibold">Email Preview</h3>
              <div className="border rounded-lg overflow-hidden">
                <div 
                  className="p-4 bg-white max-h-96 overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: emailHTML }}
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
