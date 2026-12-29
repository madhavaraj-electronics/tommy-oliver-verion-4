import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`glass rounded-2xl shadow-card transition-colors duration-300 hover:border-white/[0.14] ${className}`}
    >
      {children}
    </div>
  );
}
