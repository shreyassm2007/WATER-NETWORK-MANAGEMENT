'use client';

import React, { useSyncExternalStore } from 'react';
import { formatTimeAgo } from '@/lib/utils';

let currentNow = 0;
const listeners = new Set<() => void>();
let intervalStarted = false;

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (!intervalStarted && typeof window !== 'undefined') {
    intervalStarted = true;
    currentNow = Date.now();
    window.setInterval(() => {
      currentNow = Date.now();
      listeners.forEach((l) => l());
    }, 30000);
  }
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot() {
  if (currentNow === 0 && typeof window !== 'undefined') {
    currentNow = Date.now();
  }
  return currentNow;
}

function getServerSnapshot() {
  return 0;
}

export function TimeAgo({ iso }: { iso: string }) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (now === 0) {
    return <span>{iso.slice(11, 16)} UTC</span>;
  }

  return <span>{formatTimeAgo(iso)}</span>;
}
