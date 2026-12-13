import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchBanners } from '@/shared/services/frontCMS/Banner/page';

interface Banner {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  // backgroundColor: string;
}

interface MediaItem {
  id: number;
  file_upload_url: string | null;
  file_name: string;
}

interface SlidingBannerProps {
  autoPlayInterval?: number;
  showControls?: boolean;
  showIndicators?: boolean;
}

const SlidingBanner: React.FC<SlidingBannerProps> = ({
  autoPlayInterval = 5000,
  showControls = true,
  showIndicators = true
}) => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadBanners = async () => {
      try {
        setLoading(true);
        const mediaItems: MediaItem[] = await fetchBanners();

        // Filter for image files only (exclude videos like .mp4)
        const imageItems = mediaItems.filter(item =>
          item.file_upload_url &&
          !item.file_name.toLowerCase().endsWith('.mp4') &&
          !item.file_name.toLowerCase().endsWith('.mov') &&
          !item.file_name.toLowerCase().endsWith('.avi')
        );

        // Map to Banner interface with defaults
        const colors = ['#1e40af', '#7c3aed', '#db2777', '#10b981', '#f59e0b'];
        const mappedBanners: Banner[] = imageItems.map((item, index) => ({
          id: item.id.toString(),
          title: `Featured Banner ${index + 1}`, // Default; customize if API provides titles
          subtitle: 'Discover amazing content', // Default; customize if needed
          image: item.file_upload_url!,
          // backgroundColor: colors[index % colors.length]
        }));

        setBanners(mappedBanners);
      } catch (error) {
        console.error('Error fetching banners:', error);
        setBanners([]); // Fallback to empty
      } finally {
        setLoading(false);
      }
    };

    loadBanners();
  }, []);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? banners.length - 1 : prevIndex - 1
    );
  }, [banners.length]);

  const goToNext = useCallback(() => {
    setCurrentIndex((prevIndex) => 
      prevIndex === banners.length - 1 ? 0 : prevIndex + 1
    );
  }, [banners.length]);

  useEffect(() => {
    if (!isAutoPlaying || banners.length <= 1) return;

    const interval = setInterval(() => {
      goToNext();
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [isAutoPlaying, autoPlayInterval, goToNext, banners.length]);

  const handleMouseEnter = () => setIsAutoPlaying(false);
  const handleMouseLeave = () => setIsAutoPlaying(true);

  if (loading) {
    return <div className="w-full h-96 bg-gray-200 flex items-center justify-center">Loading banners...</div>;
  }

  if (banners.length === 0) {
    return <div className="w-full h-96 bg-gray-200 flex items-center justify-center">No banners available</div>;
  }

  return (
    <div 
className="relative w-full h-[calc(var(--spacing)*150)] overflow-hidden rounded-lg shadow-2xl group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Slides */}
      <div 
        className="flex h-full transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {banners.map((banner) => (
          <div
            key={banner.id}
            className="min-w-full h-full relative flex items-center justify-center"
            // style={{ backgroundColor: banner.backgroundColor }}
          >
            <img
              src={banner.image}
              alt={banner.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
           
          </div>
        ))}
      </div>

      {/* Previous Button */}
      {showControls && banners.length > 1 && (
        <button
          onClick={goToPrevious}
          className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-3 rounded-full shadow-lg transition-all duration-300 opacity-0 group-hover:opacity-100"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* Next Button */}
      {showControls && banners.length > 1 && (
        <button
          onClick={goToNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-3 rounded-full shadow-lg transition-all duration-300 opacity-0 group-hover:opacity-100"
          aria-label="Next slide"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}

      {/* Indicators */}
      {showIndicators && banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'bg-white w-8' 
                  : 'bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default SlidingBanner;