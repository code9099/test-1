import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  MessageCircle, 
  Send, 
  Shield, 
  User, 
  Clock,
  Heart,
  Reply
} from 'lucide-react';
import { getIssueComments, addComment } from '@/integrations/supabase/issues';
import { useToast } from '@/hooks/use-toast';
// Removed date-fns dependency - using custom formatting instead

interface Comment {
  id: string;
  content: string;
  created_at: string;
  is_official: boolean;
  user: {
    full_name: string;
    email: string;
    is_government_official: boolean;
  };
}

interface CommentsSectionProps {
  issueId: string;
  commentCount: number;
  onCommentCountChange?: (newCount: number) => void;
  autoExpanded?: boolean; // For dialog usage
}

const CommentsSection = ({ 
  issueId, 
  commentCount: initialCount,
  onCommentCountChange,
  autoExpanded = false
}: CommentsSectionProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showComments, setShowComments] = useState(autoExpanded);
  const [commentCount, setCommentCount] = useState(initialCount);
  
  const { toast } = useToast();

  const loadComments = async () => {
    if (!showComments) return;
    
    setIsLoading(true);
    const result = await getIssueComments(issueId);
    
    if (result.success && result.comments) {
      setComments(result.comments);
      const actualCount = result.comments.length;
      setCommentCount(actualCount);
      onCommentCountChange?.(actualCount);
    } else {
      toast({
        title: "Failed to load comments",
        description: result.error || "Could not load comments",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (showComments || autoExpanded) {
      loadComments();
    }
  }, [showComments, issueId, autoExpanded]);

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    
    setIsSubmitting(true);
    const result = await addComment(issueId, newComment.trim());
    
    if (result.success) {
      setNewComment('');
      await loadComments(); // Reload comments to show the new one
      toast({
        title: "Comment added",
        description: "Your comment has been posted successfully.",
      });
    } else {
      toast({
        title: "Failed to post comment",
        description: result.error || "Could not post comment",
        variant: "destructive",
      });
    }
    setIsSubmitting(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTimeAgo = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffMinutes = Math.floor(diffTime / (1000 * 60));
      const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffMinutes < 1) return 'Just now';
      if (diffMinutes < 60) return `${diffMinutes}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="space-y-3">
      {/* Comments Toggle Button - Hidden in auto-expanded mode */}
      {!autoExpanded && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => setShowComments(!showComments)}
        >
          <span>{showComments ? 'Hide' : 'Show'} Comments</span>
        </Button>
      )}

      {/* Comments Section */}
      {(showComments || autoExpanded) && (
        <div className="space-y-4">
          {!autoExpanded && <Separator />}
          
          {/* Add Comment */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs bg-primary/10">
                  <User className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Textarea
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[80px] resize-none"
                  disabled={isSubmitting}
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={handleSubmitComment}
                    disabled={!newComment.trim() || isSubmitting}
                    className="gap-2"
                  >
                    <Send className="h-3 w-3" />
                    {isSubmitting ? 'Posting...' : 'Post Comment'}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Comments List */}
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No comments yet. Be the first to comment!</p>
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarFallback 
                      className={`text-xs ${
                        comment.user.is_government_official 
                          ? 'bg-primary/10 text-primary' 
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {comment.user.is_government_official ? (
                        <Shield className="h-4 w-4" />
                      ) : (
                        getInitials(comment.user.full_name)
                      )}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">
                        {comment.user.full_name}
                      </span>
                      
                      {comment.is_official && (
                        <Badge variant="secondary" className="h-5 px-2 text-xs gap-1">
                          <Shield className="h-3 w-3" />
                          Official
                        </Badge>
                      )}
                      
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTimeAgo(comment.created_at)}
                      </span>
                    </div>
                    
                    <div 
                      className={`text-sm leading-relaxed ${
                        comment.is_official 
                          ? 'bg-primary/5 border-l-4 border-primary/20 p-3 rounded-r-md' 
                          : 'text-foreground'
                      }`}
                    >
                      {comment.content}
                    </div>
                    
                    {/* Comment Actions */}
                    <div className="flex items-center gap-4 pt-1">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 px-2 text-xs text-muted-foreground hover:text-red-500"
                      >
                        <Heart className="h-3 w-3 mr-1" />
                        Like
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 px-2 text-xs text-muted-foreground"
                      >
                        <Reply className="h-3 w-3 mr-1" />
                        Reply
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommentsSection;
