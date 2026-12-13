import React, { useState, useEffect, useRef } from 'react';
import { GraduationCap, Award, Building2, Users } from 'lucide-react';

interface StatCard {
  id: string;
  icon: React.ReactNode;
  value: number;
  label: string;
  suffix?: string;
}

interface AchievementsSectionProps {
  title?: string;
  description?: string;
  image?: string;
  stats?: StatCard[];
  backgroundColor?: string;
  animationDuration?: number;
}

const defaultStats: StatCard[] = [
  {
    id: '1',
    icon: <GraduationCap className="w-12 h-12" />,
    value: 322,
    label: 'GRADUATES'
  },
  {
    id: '2',
    icon: <Award className="w-12 h-12" />,
    value: 160,
    label: 'CERTIFIED TEACHERS'
  },
  {
    id: '3',
    icon: <Building2 className="w-12 h-12" />,
    value: 100,
    label: 'STUDENT CAMPUSES'
  },
  {
    id: '4',
    icon: <Users className="w-12 h-12" />,
    value: 6285,
    label: 'STUDENTS'
  }
];

const AchievementsSection: React.FC<AchievementsSectionProps> = ({
  title = 'ACHEIVEMENTS',
  description = 'A wonderful serenity has taken possession of my entire soul, like these sweet mornings of spring which I enjoy with my whole heart like mine.',
  image = 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&h=600&fit=crop',
  stats = defaultStats,
  backgroundColor = '#2d3748',
  animationDuration = 2000
}) => {
  const [animatedValues, setAnimatedValues] = useState<{ [key: string]: number }>(
    stats.reduce((acc, stat) => ({ ...acc, [stat.id]: 0 }), {})
  );
  const [hasAnimated, setHasAnimated] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          animateNumbers();
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, [hasAnimated]);

  const animateNumbers = () => {
    const steps = 60;
    const stepDuration = animationDuration / steps;

    stats.forEach((stat) => {
      const increment = stat.value / steps;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        const newValue = Math.min(Math.round(increment * currentStep), stat.value);
        
        setAnimatedValues(prev => ({
          ...prev,
          [stat.id]: newValue
        }));

        if (currentStep >= steps) {
          clearInterval(timer);
        }
      }, stepDuration);
    });
  };

  return (
    <div 
      ref={sectionRef}
      className="w-full py-16 px-4"
      style={{ backgroundColor }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Text and Image */}
          <div>
            <h2 className="text-4xl font-bold text-white mb-6">
              {title}
            </h2>
            <p className="text-gray-300 mb-8 leading-relaxed text-lg">
              {description}
            </p>
            <div className="rounded-lg overflow-hidden shadow-2xl">
              <img
                src={image}
                alt="Achievements"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>

          {/* Right Side - Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {stats.map((stat) => (
              <div
                key={stat.id}
                className="bg-gray-700/50 backdrop-blur border border-gray-600 rounded-lg p-8 text-center hover:bg-gray-700/70 transition-all duration-300 hover:scale-105"
              >
                <div className="flex justify-center mb-4 text-yellow-400">
                  {stat.icon}
                </div>
                <div className="text-5xl font-bold text-white mb-3">
                  {animatedValues[stat.id] || 0}
                  {stat.suffix}
                </div>
                <div className="h-0.5 w-24 bg-yellow-400 mx-auto mb-3"></div>
                <div className="text-gray-300 font-semibold tracking-wide">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AchievementsSection;