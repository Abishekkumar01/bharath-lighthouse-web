'use client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/* Renders its children on the home page only. The closing statement beside the mark belongs at the
   end of the film; on every inner page it would only repeat itself. */
export default function HomeOnly({ children }: { children: ReactNode }) {
  return usePathname() === '/' ? <>{children}</> : null;
}
