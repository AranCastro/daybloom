/** Names of the desk clock's faces, panels and colours. No imports, so the store and its cleaner can both use them. */
/** In the order they are swiped through until the user changes it. */
export const DESK_FACES = ['bloom', 'pair', 'earth', 'numerals', 'focus', 'talk', 'day', 'dates', 'garden', 'photos', 'card'] as const;
export type DeskFace = (typeof DESK_FACES)[number];
/** What can stand in each half of the "Dual screen" face. */
export const DESK_PANELS = ['dial', 'digits', 'month', 'sky', 'weather', 'next', 'streak'] as const;
export type DeskPanel = (typeof DESK_PANELS)[number];
export const DESK_FINISHES = ['marigold', 'jasmine', 'kurinji', 'leaf'] as const;
export type DeskFinish = (typeof DESK_FINISHES)[number];
