'use client';

export interface IconProps {
  name: string;
  filled?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<IconProps['size']>, string> = {
  sm: 'text-[18px]',
  md: 'text-[20px]',
  lg: 'text-[24px]',
};

export function Icon({ name, filled = false, className = '', size = 'md' }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined select-none shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
