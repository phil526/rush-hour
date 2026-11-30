// The street's production art: Philip's painted sheets (art/sheets, made in ChatGPT), cut into five pictures by
// tools/art/make_sheet_art.py. They are loaded once at start-up and painted over the code-drawn textures in
// textures.ts (shopfronts, railway arches, bridge lettering, tarmac, paving, brick, sky and skyline). If any of
// them fails to load, the game simply keeps the code-drawn street.

import shopsUrl from '../../assets/art/ldn_art_shops.jpg?url';
import archesUrl from '../../assets/art/ldn_art_arches.jpg?url';
import girderUrl from '../../assets/art/ldn_art_girder.jpg?url';
import surfacesUrl from '../../assets/art/ldn_art_surfaces.jpg?url';
import skylineUrl from '../../assets/art/ldn_art_skyline.jpg?url';

export interface SheetArt {
  /** Sheet 10: six shopfronts side by side, parapet to pavement. Their walls meet at `SHOP_EDGES`. */
  shops: HTMLImageElement;
  /** Sheet 12: three railway arches with painted shutters. */
  arches: HTMLImageElement;
  /** Sheet 12: the bridge girder with its lettering. */
  girder: HTMLImageElement;
  /** Sheet 09: five seamless 256 px tiles in a row, in the order of `SURFACE`. */
  surfaces: HTMLImageElement;
  /** Sheet 17: the sky and the London skyline, three times as wide as it is high. */
  skyline: HTMLImageElement;
}

/** Where one shop ends and the next begins in `shops`, in pixels (printed by make_sheet_art.py). */
export const SHOP_EDGES = [0, 241, 461, 686, 910, 1129, 1361];
/** The order of the tiles in `surfaces`. */
export const SURFACE = { tarmac: 0, paving: 1, brickRed: 2, brickYellow: 3, cobbles: 4 } as const;

const load = (url: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => reject(new Error('an art picture did not load'));
  im.src = url;
});

/** All five pictures, or null if any is missing: the street is painted from all of them or none. */
export async function loadSheetArt(): Promise<SheetArt | null> {
  try {
    const [shops, arches, girder, surfaces, skyline] = await Promise.all([shopsUrl, archesUrl, girderUrl, surfacesUrl, skylineUrl].map(load));
    return { shops, arches, girder, surfaces, skyline };
  } catch {
    return null;
  }
}
