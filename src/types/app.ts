// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Notiz {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    inhalt?: string;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    titel?: string;
    kategorie_ref?: string;
  };
}

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
  };
}

export const APP_IDS = {
  NOTIZ: '69b28f5fd99d88af4631b857',
  KATEGORIEN: '69b291c9235b7bcaf68ab870',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'notiz': {
    'inhalt': 'string/textarea',
    'datum': 'date/date',
    'titel': 'string/text',
    'kategorie_ref': 'applookup/choice',
  },
  'kategorien': {
    'kategorie_name': 'string/text',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateNotiz = StripLookup<Notiz['fields']>;
export type CreateKategorien = StripLookup<Kategorien['fields']>;