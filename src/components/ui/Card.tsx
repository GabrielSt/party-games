import { type CSSProperties, type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  style?: CSSProperties;
}

export function Card({ children, className = '', glow = false, style }: CardProps) {
  return (
    <div
      className={`
        card-glass rounded-2xl p-6
        ${glow ? 'glow-purple border-purple-500/30' : ''}
        ${className}
      `}
      style={style}
    >
      {children}
    </div>
  );
}
