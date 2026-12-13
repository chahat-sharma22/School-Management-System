import React from 'react';

interface HeroSectionProps {
  title?: string;
  description?: string;
  image?: string;
  backgroundColor?: string;
  textColor?: string;
}

const HeroSection: React.FC<HeroSectionProps> = ({
  title = 'Mount Carmel Residential School',
  description = "Tmply dummy text of the printing and typesetting industry. Lorem Ipsum has been theindustry's standard dummy text ever since the 1500s, when an unknown printer took.",
  image = 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1200&h=600&fit=crop',
  backgroundColor = '#f9fafb',
  textColor = '#1f2937'
}) => {
  return (
    <div 
      className="w-full py-16 px-4"
      style={{ backgroundColor }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Text Content */}
        <div className="text-center mb-12">
          <h1 
            className="text-4xl md:text-5xl font-bold mb-6"
            style={{ color: textColor }}
          >
            {title}
          </h1>
          <p 
            className="text-base md:text-lg max-w-4xl mx-auto leading-relaxed"
            style={{ color: textColor }}
          >
            {description}
          </p>
        </div>

        {/* Image */}
        <div className="w-full flex justify-center">
          <img
            src={image}
            alt={title}
            className="w-full max-w-4xl h-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
};

export default HeroSection;