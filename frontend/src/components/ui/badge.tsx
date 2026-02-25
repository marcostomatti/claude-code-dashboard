import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  color?: string;
}

function Badge({ className, color, style, ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border leading-none',
        className
      )}
      style={{
        borderColor: color ? `${color}40` : 'var(--border)',
        backgroundColor: color ? `${color}14` : 'var(--bg3)',
        color: color ?? 'var(--muted)',
        ...style,
      }}
      {...props}
    />
  );
}

export { Badge };
