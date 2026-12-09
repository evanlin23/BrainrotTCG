import { useEffect, useState } from 'react';
import { loadCardFlavors, loadedCardFlavors } from '../data/cardFlavor';

export type CardFlavorState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; flavor?: string };

/**
 * A card's flavor text for its close-up (data/cardFlavor.ts). Ready at once when it has already
 * loaded; otherwise 'loading' until it arrives, or 'failed' if the request fails (the next close-up
 * asks again). The card itself never waits for it.
 */
export const useCardFlavor = (key: string): CardFlavorState => {
  const [flavors, setFlavors] = useState(loadedCardFlavors);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (flavors) return;
    let live = true;
    loadCardFlavors().then(
      (loaded) => {
        if (live) setFlavors(loaded);
      },
      (error: unknown) => {
        console.error('Card flavor text failed to load', error);
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [flavors]);
  if (flavors) return { status: 'ready', flavor: flavors[key] };
  return { status: failed ? 'failed' : 'loading' };
};
