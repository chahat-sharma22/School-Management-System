import React, { useState } from 'react';

interface Testimonial {
  id: string;
  name: string;
  position: string;
  content: string;
  image: string;
}

interface TestimonialsSectionProps {
  title?: string;
  subtitle?: string;
  testimonials?: Testimonial[];
  backgroundColor?: string;
}

const defaultTestimonials: Testimonial[] = [
  {
    id: '1',
    name: 'WILLIAMSON',
    position: 'Manager',
    content: 'Etiam non elit nec augue tempor gravida et sed velit. Aliquam tempus eget lorem ut malesuada. Phasellus dictum est sed libero posuere dignissim.',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop'
  },
  {
    id: '2',
    name: 'SIDNEY W. YARBER',
    position: 'Manager',
    content: 'Etiam non elit nec augue tempor gravida et sed velit. Aliquam tempus eget lorem ut malesuada. Phasellus dictum est sed libero posuere dignissim.',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop'
  },
  {
    id: '3',
    name: 'JOHN DOE',
    position: 'Director',
    content: 'Etiam non elit nec augue tempor gravida et sed velit. Aliquam tempus eget lorem ut malesuada. Phasellus dictum est sed libero posuere dignissim.',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop'
  }
];

const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({
  title = 'WHAT PEOPLE SAYS',
  subtitle = 'Fusce sem dolor, interdum in efficitur at, faucibus nec lorem. Sed nec molestie justo.',
  testimonials = defaultTestimonials,
  backgroundColor = '#2d3748'
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const itemsPerView = 2;

  const handleDotClick = (index: number) => {
    setCurrentIndex(index);
  };

  const visibleTestimonials = testimonials.slice(
    currentIndex * itemsPerView,
    currentIndex * itemsPerView + itemsPerView
  );

  const totalDots = Math.ceil(testimonials.length / itemsPerView);

  return (
    <div 
      className="w-full py-20 px-4"
      style={{ backgroundColor }}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-3">
            {title}
          </h2>
          <p className="text-gray-300 text-lg">
            {subtitle}
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {visibleTestimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="flex flex-col items-center text-center"
            >
              {/* Avatar */}
              <div className="relative mb-8">
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-600 shadow-lg">
                  <img
                    src={testimonial.image}
                    alt={testimonial.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Triangle pointer */}
                <div 
                  className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-0 h-0"
                  style={{
                    borderLeft: '20px solid transparent',
                    borderRight: '20px solid transparent',
                    borderTop: '20px solid #4a5568'
                  }}
                />
              </div>

              {/* Card */}
              <div className="bg-gray-700 rounded-lg p-8 w-full border border-gray-600">
                <h3 className="text-xl font-bold text-white mb-2">
                  {testimonial.name}
                </h3>
                <p className="text-gray-400 text-sm mb-4">
                  {testimonial.position}
                </p>
                <p className="text-gray-300 leading-relaxed">
                  {testimonial.content}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Dots Navigation */}
        {totalDots > 1 && (
          <div className="flex justify-center gap-3">
            {Array.from({ length: totalDots }).map((_, index) => (
              <button
                key={index}
                onClick={() => handleDotClick(index)}
                className={`w-3 h-3 rounded-full transition-all ${
                  index === currentIndex
                    ? 'bg-red-600 w-3 h-3'
                    : 'bg-gray-500 hover:bg-gray-400'
                }`}
                aria-label={`Go to testimonial set ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TestimonialsSection;