import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Course {
  id: string;
  category: string;
  title: string;
  description: string;
  image: string;
  buttonText?: string;
  categoryColor?: string;
  buttonColor?: string;
}

interface CoursesCarouselProps {
  courses?: Course[];
  title?: string;
  subtitle?: string;
  itemsPerView?: number;
  autoPlay?: boolean;
  autoPlayInterval?: number;
}

const defaultCourses: Course[] = [
  {
    id: '1',
    category: 'Science',
    title: 'Electrical Engineering',
    description: 'All over the world, human beings create an immense and ever-increasing volume of data, with new kinds of data regularly...',
    image: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=800&h=600&fit=crop',
    buttonText: 'APPLY NOW',
    categoryColor: '#c53030',
    buttonColor: '#1e40af'
  },
  {
    id: '2',
    category: 'Science',
    title: 'Electrical Engineering',
    description: 'All over the world, human beings create an immense and ever-increasing volume of data, with new kinds of data regularly...',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&h=600&fit=crop',
    buttonText: 'APPLY NOW',
    categoryColor: '#c53030',
    buttonColor: '#c53030'
  },
  {
    id: '3',
    category: 'Science',
    title: 'Electrical Engineering',
    description: 'All over the world, human beings create an immense and ever-increasing volume of data, with new kinds of data regularly...',
    image: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800&h=600&fit=crop',
    buttonText: 'APPLY NOW',
    categoryColor: '#c53030',
    buttonColor: '#c53030'
  },
  {
    id: '4',
    category: 'Science',
    title: 'Computer Science',
    description: 'All over the world, human beings create an immense and ever-increasing volume of data, with new kinds of data regularly...',
    image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&h=600&fit=crop',
    buttonText: 'APPLY NOW',
    categoryColor: '#c53030',
    buttonColor: '#1e40af'
  }
];

const CoursesCarousel: React.FC<CoursesCarouselProps> = ({
  courses = defaultCourses,
  title = 'OUR MAIN COURSES',
  subtitle = 'Fusce sem dolor, interdum in fficitur at',
  itemsPerView = 3,
  autoPlay = false,
  autoPlayInterval = 5000
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsToShow, setItemsToShow] = useState(itemsPerView);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setItemsToShow(1);
      } else if (window.innerWidth < 1024) {
        setItemsToShow(2);
      } else {
        setItemsToShow(itemsPerView);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [itemsPerView]);

  useEffect(() => {
    if (!autoPlay) return;

    const interval = setInterval(() => {
      handleNext();
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [currentIndex, autoPlay, autoPlayInterval]);

  const maxIndex = Math.max(0, courses.length - itemsToShow);

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(maxIndex, prev + 1));
  };

  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex < maxIndex;

  return (
    <div className="w-full py-16 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-3">
            {title}
          </h2>
          <p className="text-gray-600 text-lg">
            {subtitle}
          </p>
        </div>

        {/* Carousel Container */}
        <div className="relative">
          {/* Previous Button */}
          <button
            onClick={handlePrevious}
            disabled={!canGoPrevious}
            className={`absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${
              canGoPrevious
                ? 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label="Previous courses"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Cards Container */}
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out gap-6"
              style={{
                transform: `translateX(-${currentIndex * (100 / itemsToShow)}%)`
              }}
            >
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex-shrink-0 bg-white rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow"
                  style={{ width: `calc(${100 / itemsToShow}% - ${(itemsToShow - 1) * 24 / itemsToShow}px)` }}
                >
                  {/* Image */}
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={course.image}
                      alt={course.title}
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                    />
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    <div
                      className="text-sm font-semibold mb-3"
                      style={{ color: course.categoryColor || '#c53030' }}
                    >
                      {course.category}
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      {course.title}
                    </h3>
                    <p className="text-gray-600 mb-6 leading-relaxed">
                      {course.description}
                    </p>
                    <button
                      className="px-6 py-3 text-white font-semibold rounded hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: course.buttonColor || '#c53030' }}
                    >
                      {course.buttonText || 'APPLY NOW'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Next Button */}
          <button
            onClick={handleNext}
            disabled={!canGoNext}
            className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${
              canGoNext
                ? 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label="Next courses"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CoursesCarousel;