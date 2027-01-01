import type { ReactNode } from 'react';

/** The Voice AI page wrapper. The page used to share one WebGL instrument between the hero and the story;
    each now carries its own live-call console, so this only keeps the page's structure (no wrapper element,
    so sticky children such as the sub-navigation keep the page as their container). */
export default function VoiceStage({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
