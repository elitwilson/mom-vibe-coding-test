/** Test-only: replaces window.matchMedia so every query matches `wide`. */
export function setViewportWide(wide: boolean): void {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: wide,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
