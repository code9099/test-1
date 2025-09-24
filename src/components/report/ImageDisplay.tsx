import { useState, useEffect } from 'react';
import { getIssueImages } from '@/integrations/supabase/reports';

interface ImageDisplayProps {
  issueId: string;
  className?: string;
}

const ImageDisplay = ({ issueId, className = "" }: ImageDisplayProps) => {
  const [images, setImages] = useState<Array<{
    id: string;
    url: string;
    fileName: string;
    fileSize?: number;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchImages = async () => {
      setLoading(true);
      const result = await getIssueImages(issueId);
      
      if (result.success && result.images) {
        setImages(result.images);
      } else {
        setError(result.error || 'Failed to load images');
      }
      setLoading(false);
    };

    if (issueId) {
      fetchImages();
    }
  }, [issueId]);

  if (loading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-24 bg-gray-200 rounded"></div>
          <div className="h-24 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-red-500 text-sm ${className}`}>
        Error loading images: {error}
      </div>
    );
  }

  if (images.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <h4 className="text-sm font-medium text-gray-700">Attachments</h4>
      <div className="grid grid-cols-2 gap-2">
        {images.map((image) => (
          <div key={image.id} className="relative group">
            <img
              src={image.url}
              alt={image.fileName}
              className="w-full h-24 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => window.open(image.url, '_blank')}
            />
            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
              {image.fileName}
              {image.fileSize && (
                <span className="ml-1">
                  ({(image.fileSize / 1024).toFixed(1)}KB)
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ImageDisplay;
