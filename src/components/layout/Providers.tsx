'use client';

import { CartProvider } from '@/contexts/CartContext';
import { ReactNode } from 'react';
import EmailPopup from '@/components/EmailPopup';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <CartProvider>
        <Toaster />
        <Sonner />
        {children}
        <EmailPopup />
      </CartProvider>
    </TooltipProvider>
  );
}
