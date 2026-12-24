// The two languages of the game. Picture names live with the pictures (pics/index.js).
import { getLang, setLang } from './store.js';

const TEXT = {
  nl: {
    pick: 'Kies een tekening',
    levels: ['Makkelijk', 'Gemiddeld', 'Moeilijk'],
    colors: 'kleuren', fields: 'vakjes',
    wait: 'Even wachten…',
    done: 'Klaar! Mooi gedaan!',
    look: 'Bekijken', other: 'Andere tekening',
    again: 'Opnieuw beginnen?', againText: 'Alle kleuren van deze tekening worden gewist.',
    yes: 'Ja, wis alles', no: 'Nee',
    fail: 'De tekening kon niet geladen worden.',
  },
  hu: {
    pick: 'Válassz egy rajzot',
    levels: ['Könnyű', 'Közepes', 'Nehéz'],
    colors: 'szín', fields: 'mező',
    wait: 'Egy pillanat…',
    done: 'Kész! Szép munka!',
    look: 'Megnézem', other: 'Másik rajz',
    again: 'Újrakezded?', againText: 'A rajz összes színe törlődik.',
    yes: 'Igen, törlöm', no: 'Nem',
    fail: 'A rajzot nem sikerült betölteni.',
  },
};

let lang = getLang() || ((navigator.language || '').toLowerCase().startsWith('hu') ? 'hu' : 'nl');
if (!TEXT[lang]) lang = 'nl';

export const current = () => lang;
export const t = (key) => TEXT[lang][key];
export function choose(l) {
  if (!TEXT[l]) return;
  lang = l;
  setLang(l);
  apply();
}
/** Fill in every element that carries data-t="key". */
export function apply(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  root.querySelectorAll('[data-lang]').forEach((e) => { e.classList.toggle('on', e.dataset.lang === lang); });
}
