'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';

interface SimpleButtonProps {
  text?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
  loading?: boolean;
  loadingText?: string;
  href?: string;
  children?: ReactNode;
  [key: string]: unknown;
}

const SimpleButton: React.FC<SimpleButtonProps> = ({
  text = 'Click me',
  onClick,
  disabled = false,
  className = '',
  loading = false,
  loadingText = 'Loading...',
  href,
  children,
  ...rest
}) => {
  const baseClasses = `
    inline-flex
    items-center
    justify-center
    rounded-md
    font-semibold
    px-4
    py-2
    bg-blue-800
    text-white
    transition
    duration-200
    focus:outline-none
    focus:ring-2
    focus:ring-blue-300
    focus:ring-offset-2
    ${disabled || loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-800'}
    ${className}
  `;

  const content = loading ? (
    <span className="flex items-center gap-2">
      <Loader2 className="animate-spin h-5 w-5" />
      {loadingText}
    </span>
  ) : (
    <span className="flex items-center gap-2">
      {children || (text && <span>{text}</span>)}
    </span>
  );

  if (href) {
    return (
      <Link href={href} {...rest} passHref legacyBehavior>
        <a className={baseClasses} aria-disabled={disabled || loading ? true : undefined}>
          {content}
        </a>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={baseClasses}
      {...rest}
    >
      {content}
    </button>
  );
};

export default SimpleButton; 