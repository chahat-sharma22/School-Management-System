'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';

type Size = 'small' | 'medium' | 'large' | string;
type Variant = 'contained' | 'outlined' | 'text';

interface ButtonProps {
  variant?: Variant;
  text?: string;
  bgColor?: string;
  textColor?: string;
  size?: Size;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
  loading?: boolean;
  loadingText?: string;
  href?: string;
  children?: ReactNode;
  [key: string]: unknown;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'contained',
  text = 'click me',
  bgColor = 'bg-[#4E99AD]',
  textColor = 'text-white',
  size = 'medium',
  onClick,
  disabled = false,
  className = '',
  loading = false,
  loadingText = 'Loading...',
  href,
  children,
  ...rest
}) => {
  const sizeClasses: Record<Size, string> = {
    small: 'px-2 py-1 text-sm',
    medium: 'px-4 py-2 text-base',
    large: 'px-6 py-3 text-lg',
  };

  const variantClasses: Record<Variant, string> = {
    contained: `${bgColor} ${textColor}`,
    outlined: `border ${textColor.replace('bg-', 'border-')} ${bgColor}`,
    text: `bg-transparent ${textColor}`,
  };

  const computedSizeClass =
    size in sizeClasses ? sizeClasses[size as 'small' | 'medium' | 'large'] : size;

  const baseClasses = `
    inline-flex
    items-center
    justify-center
    rounded-md
    font-semibold
    transition
    duration-200
    focus:outline-none
    focus:ring-2
    focus:ring-offset-2
    ${disabled || loading ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}
  `;

  const focusRingColor = bgColor.split('-')[1] || 'blue';

  const combinedClasses = `
    ${baseClasses}
    ${computedSizeClass}
    ${variantClasses[variant]}
    focus:ring-${focusRingColor}-300
    ${className}
  `.trim();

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
        <a className={combinedClasses} aria-disabled={disabled || loading ? true : undefined}>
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
      className={combinedClasses}
      {...rest}
    >
      {content}
    </button>
  );
};

export default Button;
