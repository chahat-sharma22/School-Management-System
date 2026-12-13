'use client';

import React from 'react';

interface FlexProps {
  children: React.ReactNode;
  className?: string;
  direction?: 'row' | 'col';
  wrap?: 'wrap' | 'nowrap' | 'wrap-reverse';
  justify?: 'start' | 'end' | 'center' | 'between' | 'around' | 'evenly';
  align?: 'start' | 'end' | 'center' | 'baseline' | 'stretch';
  gap?: number;
  width?: string;
}

const Flex: React.FC<FlexProps> = ({
  children,
  className = '',
  direction = 'row',
  wrap = 'nowrap',
  justify = 'start',
  align = 'start',
  gap = 0,
  width,
}) => {
  const flexClasses = `
    flex
    ${direction === 'col' ? 'flex-col' : 'flex-row'}
    flex-${wrap}
    justify-${justify}
    items-${align}
    ${gap > 0 ? `gap-${gap}` : ''}
     ${width === 'full' ? 'w-full' : ''}
    ${className}
  `;

  return <div className={flexClasses.trim()}>{children}</div>;
};

export default Flex; 