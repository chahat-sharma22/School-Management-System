import { useState, useEffect } from 'react';
import { trytonApiCall } from '@/lib/utils'; // Assuming this is imported where needed

export interface GalleryItem {
  id: string;
  image: string;
  title: string;
  description: string;
}

interface UseGalleryReturn {
  items: GalleryItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useGallery = (fallbackImageUrl?: string): UseGalleryReturn => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGallery = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.gallery.search_read",
        params: [
          [], // domain
          0, // offset
          null, // limit
          null, // order
          [
            "id",
            "title",
            "description",
            "tenant",
            "url",
            "sidebar",
            "meta_title",
            "featured_image.id",
            "featured_image.file_upload_url",
            "meta_keyword",
            "meta_description",
            "media.id",
            "media.file_upload_url",
            "gallery_images.id",
            "gallery_images.file_upload_url"
          ],
          {}
        ]
      });
      const rawItems: any[] = Array.isArray(response) ? response : [];
      const mappedItems: GalleryItem[] = rawItems.map((item: any) => {
        // Helper to get first non-video image from an array field (e.g., gallery_images., media.)
        const getFirstImageFromArray = (arrayField: any[]): string => {
          if (!Array.isArray(arrayField) || arrayField.length === 0) return '';
          const firstImage = arrayField.find((img: any) => 
            img?.file_upload_url && !img.file_upload_url.toLowerCase().match(/\.(mp4|avi|mov|wmv|webm)$/i)
          );
          return firstImage?.file_upload_url || '';
        };

        // Prefer featured_image (nested under "featured_image.")
        let imageUrl = '';
        if (item["featured_image."] && item["featured_image."].file_upload_url) {
          imageUrl = item["featured_image."].file_upload_url;
        }

        // Fallback to first non-video gallery_image (array under "gallery_images.")
        if (!imageUrl) {
          imageUrl = getFirstImageFromArray(item["gallery_images."] || []);
        }

        // Fallback to first non-video media (array under "media.")
        if (!imageUrl) {
          imageUrl = getFirstImageFromArray(item["media."] || []);
        }

        // Only include if we have a valid image URL
        if (!imageUrl) {
          return null;
        }

        return {
          id: item.id.toString(),
          title: item.title || 'Untitled Gallery',
          description: item.description || '',
          image: imageUrl
        };
      }).filter((item): item is GalleryItem => item !== null); // Type guard to filter nulls

      setItems(mappedItems);
    } catch (err) {
      console.error('Error fetching gallery:', err);
      setError('Failed to load gallery items');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery();
  }, []);

  const refetch = () => fetchGallery();

  return { items, loading, error, refetch };
};