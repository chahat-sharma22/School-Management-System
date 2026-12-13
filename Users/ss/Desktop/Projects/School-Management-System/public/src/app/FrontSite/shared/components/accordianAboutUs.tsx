import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface AccordionItem {
  id: string;
  title: string;
  content: string;
}

interface AboutUsSectionProps {
  title?: string;
  subtitle?: string;
  mainHeading?: string;
  description?: string;
  image?: string;
  accordionItems?: AccordionItem[];
}

const defaultAccordionItems: AccordionItem[] = [
  {
    id: '1',
    title: 'Collapsible Group Item #1',
    content: 'Anim pariatur cliche reprehenderit, enim eiusmod high life accusamus terry richardson ad squid. 3 wolf moon officia aute, non cupidatat skateboard dolor brunch. Food truck quinoa nesciunt laborum eiusmod. Brunch 3 wolf moon tempor, sunt aliqua put a bird on it squid single-origin coffee nulla assumenda shoreditch et. Nihil anim keffiyeh helvetica, craft beer labore wes anderson cred nesciunt sapiente ea proident.'
  },
  {
    id: '2',
    title: 'Collapsible Group Item #2',
    content: 'Anim pariatur cliche reprehenderit, enim eiusmod high life accusamus terry richardson ad squid. 3 wolf moon officia aute, non cupidatat skateboard dolor brunch.'
  },
  {
    id: '3',
    title: 'Collapsible Group Item #3',
    content: 'Anim pariatur cliche reprehenderit, enim eiusmod high life accusamus terry richardson ad squid. 3 wolf moon officia aute, non cupidatat skateboard dolor brunch.'
  }
];

const AboutUsSection: React.FC<AboutUsSectionProps> = ({
  title = 'ABOUT US',
  subtitle = 'Fusce sem dolor, interdum in fficitur at, faucibus nec lorem. Sed nec molestie justo.',
  mainHeading = 'WELCOME TO MOUNT CARMEL',
  description = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua',
  image = 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&h=600&fit=crop',
  accordionItems = defaultAccordionItems
}) => {
  const [openItems, setOpenItems] = useState<Set<string>>(new Set(['1']));

  const toggleItem = (id: string) => {
    setOpenItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  return (
    <div className="w-full py-16 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-3">
            {title}
          </h2>
          <p className="text-gray-600 text-lg max-w-3xl mx-auto">
            {subtitle}
          </p>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Image */}
          <div className="w-full">
            <img
              src={image}
              alt="About us"
              className="w-full h-auto rounded-lg shadow-lg object-cover"
            />
          </div>

          {/* Accordion Section */}
          <div className="w-full">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              {mainHeading}
            </h3>
            <p className="text-gray-600 mb-8 leading-relaxed">
              {description}
            </p>

            {/* Accordion */}
            <div className="space-y-3">
              {accordionItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-gray-200 rounded overflow-hidden"
                >
                  <button
                    onClick={() => toggleItem(item.id)}
                    className="w-full px-6 py-4 bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center justify-between transition-colors"
                  >
                    <span>{item.title}</span>
                    {openItems.has(item.id) ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      openItems.has(item.id) ? 'max-h-96' : 'max-h-0'
                    }`}
                  >
                    <div className="p-6 bg-white text-gray-700 leading-relaxed">
                      {item.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutUsSection;