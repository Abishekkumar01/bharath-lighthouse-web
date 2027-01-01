'use client';
import { createContext } from 'react';

/** A scene normally reads its progress from the pinned section around it. A host that is not pinned
    (the phone route, where the page simply scrolls) can hand it a progress value here instead. */
export const SceneProgress = createContext<{ current: number } | null>(null);
