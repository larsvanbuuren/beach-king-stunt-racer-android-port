// Engels is de standaard; Nederlands alleen op Nederlandstalige apparaten.
const device = navigator.language.slice(0, 2).toLowerCase();
/** Taal van het apparaat als het spel die heeft, anders Engels. */
export const language = ['nl', 'de', 'fr'].includes(device) ? device : 'en';
export const t = (en, nl) => language === 'nl' ? nl : en;
