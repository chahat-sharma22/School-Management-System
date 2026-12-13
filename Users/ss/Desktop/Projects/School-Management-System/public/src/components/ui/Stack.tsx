import React from 'react';
import clsx from 'clsx';

interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'row' | 'col';
  gap?: number; 
  className?: string;
  children: React.ReactNode;
}

const Stack: React.FC<StackProps> = ({
  direction = 'col',
  gap = 4,
  className = '',
  children,
  ...rest
}) => {
    
  const flexDirection = direction === 'row' ? 'flex-row' : 'flex-col';
  const gapClass = `gap-${gap}`;

  return (
    <div
      className={clsx('flex', flexDirection, gapClass, className)}
      {...rest}
    >
      {children}
    </div>
  );
};

export default Stack; 