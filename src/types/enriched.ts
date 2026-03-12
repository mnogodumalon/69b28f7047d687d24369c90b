import type { Notiz } from './app';

export type EnrichedNotiz = Notiz & {
  kategorie_refName: string;
};
