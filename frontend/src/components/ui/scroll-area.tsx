'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export const ScrollArea = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('relative overflow-auto custom-scrollbar w-full', className)}
    {...props}
  >
    {children}
  </div>
));
ScrollArea.displayName = 'ScrollArea';

interface ScrollBarProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'vertical' | 'horizontal';
}

export const ScrollBar = React.forwardRef<
  HTMLDivElement,
  ScrollBarProps
>(({ className, orientation = 'vertical', ...props }, ref) => (
  <div
    ref={ref}
    className={cn('hidden', className)}
    {...props}
  />
));
ScrollBar.displayName = 'ScrollBar';
