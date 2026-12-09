/// <reference types="vite/client" />

declare const __BUILD_REVISION__: string;

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.mp3' {
  const src: string;
  export default src;
}

declare module '*.css' {
  const content: Record<string, string>;
  export default content;
}

/** Every card's flavor text by collection key, loaded on demand (scripts/set-text-split.ts, src/data/cardFlavor.ts). */
declare module 'virtual:card-flavor' {
  const flavors: Readonly<Record<string, string>>;
  export default flavors;
}
