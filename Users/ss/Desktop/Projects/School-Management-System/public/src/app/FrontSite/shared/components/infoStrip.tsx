import React from 'react';
import { GraduationCap, BookOpen, UserCheck } from 'lucide-react';

interface Feature {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface FeaturesBannerProps {
  features?: Feature[];
  backgroundColor?: string;
}

const defaultFeatures: Feature[] = [
  {
    id: '1',
    icon: <GraduationCap className="w-12 h-12" />,
    title: 'Scholarship Facility',
    description: 'Eimply dummy text printing ypese tting industry.'
  },
  {
    id: '2',
    icon: <BookOpen className="w-12 h-12" />,
    title: 'Books & Library',
    description: 'Eimply dummy text printing ypese tting industry.'
  },
  {
    id: '3',
    icon: <UserCheck className="w-12 h-12" />,
    title: 'Certified Teachers',
    description: 'Eimply dummy text printing ypese tting industry.'
  }
];

const FeaturesBanner: React.FC<FeaturesBannerProps> = ({
  features = defaultFeatures,
  backgroundColor = '#b91c4a'
}) => {
  return (
    <div 
      className="w-full py-8 px-4"
      style={{ backgroundColor }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
          {features.map((feature, index) => (
            <div
              key={feature.id}
              className={`flex items-start gap-4 p-6 text-white ${
                index !== features.length - 1 ? 'md:border-r md:border-white/20' : ''
              }`}
            >
              <div className="flex-shrink-0 text-yellow-300">
                {feature.icon}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">
                  {feature.title}
                </h3>
                <p className="text-white/90 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeaturesBanner;