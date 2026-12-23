import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useReveal } from '../../hooks/useReveal';
import './Reveal.css';

interface RevealProps {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  variant?: 'up' | 'fade' | 'scale' | 'blur' | 'left' | 'right';
  className?: string;
  style?: CSSProperties;
  threshold?: number;
}

export function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  variant = 'up',
  className = '',
  style,
  threshold = 0.12,
}: RevealProps) {
  const { ref, visible } = useReveal<HTMLDivElement>(threshold);
  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${variant} ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={{ ...style, transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
