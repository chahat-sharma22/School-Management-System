import { Loader2 } from 'lucide-react';
import React from 'react';

interface SpinnerProps {
  size?: number;
  color?: string;
  className?: string;
  'aria-label'?: string;
}

const Spinner: React.FC<SpinnerProps> = ({
  size = 20,
  color = 'currentColor',
  className = '',
  'aria-label': ariaLabel = 'Loading',
}) => (
  <Loader2
    className={`animate-spin ${className}`}
    style={{ width: size, height: size, color }}
    aria-label={ariaLabel}
  />
);

export default Spinner; 