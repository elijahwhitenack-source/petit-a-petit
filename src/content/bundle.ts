// Gathers every content file into one typed bundle. Imported by the app and by the build-time
// content check in vite.config.ts, so keep this file free of browser-only code.
import phase0 from './phase0-sounds.json' with { type: 'json' };
import phase1 from './phase1-chunks.json' with { type: 'json' };
import itinerary from './units/index.json' with { type: 'json' };
import parisCafe from './units/paris-cafe.json' with { type: 'json' };
import lyonMarket from './units/lyon-market.json' with { type: 'json' };
import laTable from './salons/la-table.json' with { type: 'json' };
import lePalais from './salons/le-palais.json' with { type: 'json' };
import lAtelier from './salons/l-atelier.json' with { type: 'json' };
import cafeParis from './cafe/paris-cafe.json' with { type: 'json' };
import cafeLyon from './cafe/lyon-fromagerie.json' with { type: 'json' };
import myths from './myths.json' with { type: 'json' };
import paintings from './paintings.json' with { type: 'json' };
import canDo from './can-do.json' with { type: 'json' };
import listeningTest from './listening-test.json' with { type: 'json' };
import onboarding from './onboarding.json' with { type: 'json' };
import aboutMe from './about-me.json' with { type: 'json' };
import uiVocabulary from './ui-vocabulary.json' with { type: 'json' };
import type { ContentBundle } from './types.ts';

// JSON imports are typed loosely (string instead of literal unions); validateContent() is what
// guarantees they match these types, and it runs on every build and in the test suite.
export const CONTENT = {
  phase0,
  phase1,
  itinerary,
  units: [parisCafe, lyonMarket],
  salons: [laTable, lePalais, lAtelier],
  cafe: [cafeParis, cafeLyon],
  myths,
  paintings,
  canDo,
  listeningTest,
  onboarding,
  aboutMe,
  uiVocabulary,
} as unknown as ContentBundle;

/** File each section came from, for error messages and the review checklist. */
export const SOURCE_FILES = {
  phase0: 'phase0-sounds.json',
  phase1: 'phase1-chunks.json',
  itinerary: 'units/index.json',
  'unit.paris-cafe': 'units/paris-cafe.json',
  'unit.lyon-market': 'units/lyon-market.json',
  'salon.la-table': 'salons/la-table.json',
  'salon.le-palais': 'salons/le-palais.json',
  'salon.l-atelier': 'salons/l-atelier.json',
  'cafe.paris-cafe': 'cafe/paris-cafe.json',
  'cafe.lyon-fromagerie': 'cafe/lyon-fromagerie.json',
  myths: 'myths.json',
  paintings: 'paintings.json',
  canDo: 'can-do.json',
  listeningTest: 'listening-test.json',
  onboarding: 'onboarding.json',
  aboutMe: 'about-me.json',
  uiVocabulary: 'ui-vocabulary.json',
} as const;
