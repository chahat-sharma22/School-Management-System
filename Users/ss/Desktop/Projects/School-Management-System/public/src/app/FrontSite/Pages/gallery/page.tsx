"use client";
import React from 'react';
import { X } from 'lucide-react';
import { useGallery, GalleryItem } from '../../services/fetchGalleryDetails'

interface PageProps {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

interface GallerySectionProps {
  title?: string;
  columns?: number;
  fallbackImageUrl?: string;
}

const GallerySection: React.FC<GallerySectionProps> = ({
  title = 'Gallery',
  columns = 3,
  fallbackImageUrl = 'https://images.unsplash.com/photo-1517164850305-99a3e65bb47e?w=800&h=600&fit=crop'
}) => {
  const { items, loading, error } = useGallery(fallbackImageUrl);
  const [selectedImage, setSelectedImage] = React.useState<GalleryItem | null>(null);

  const openLightbox = (item: GalleryItem) => {
    setSelectedImage(item);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  // Dynamic min-width calculation (e.g., for ~1200px container)
  const minWidth = `${Math.max(200, Math.floor(1200 / Math.max(1, columns)))}px`;

  if (loading) {
    return (
      <div className="w-full py-16 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto flex items-center justify-center h-64">
          <div className="text-center">Loading gallery...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full py-16 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto flex items-center justify-center h-64">
          <div className="text-center text-red-600">Error: {error}</div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full py-16 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto flex items-center justify-center h-64">
          <div className="text-center">No gallery items available</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-16 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Title */}
        <h2 className="text-4xl font-bold text-gray-900 mb-12">
          {title}
        </h2>

        {/* Gallery Grid */}
        <div 
          className="grid gap-6"
          style={{
            gridTemplateColumns: `repeat(auto-fit, minmax(${minWidth}, 1fr))`
          }}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-lg shadow-lg cursor-pointer hover:shadow-2xl transition-shadow duration-300"
              onClick={() => openLightbox(item)}
            >
              {/* Image */}
              <div className="relative h-64 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  onError={(e) => (e.currentTarget.src = fallbackImageUrl)} // Fallback on load error
                />
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300" />
              </div>

              {/* Caption */}
              <div className="absolute bottom-0 left-0 right-0 bg-red-600 p-4 text-white">
                <h3 className="text-xl font-bold mb-1">
                  {item.title}
                </h3>
                <div 
                  className="text-sm text-white/90" 
                  dangerouslySetInnerHTML={{ __html: item.description }} // Note: Sanitize if user-generated
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            aria-label="Close"
          >
            <X className="w-8 h-8" />
          </button>
          <div 
            className="max-w-5xl max-h-[90vh] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedImage.image}
              alt={selectedImage.title}
              className="w-full h-auto max-h-[85vh] object-contain rounded-lg"
            />
            <div className="mt-4 text-center text-white">
              <h3 className="text-2xl font-bold mb-2">{selectedImage.title}</h3>
              <div 
                className="text-gray-300" 
                dangerouslySetInnerHTML={{ __html: selectedImage.description }} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function Page({
  params,
  searchParams,
}: PageProps) {
  return <GallerySection />;
}