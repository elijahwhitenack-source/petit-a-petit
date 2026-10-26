import { filled, personal, type Personal } from '../config/personal';

export interface PersonalContext {
  name: string;
  gender: 'female' | 'male';
  nationality: { fr: string; en: string };
  dreamDestination: string;
}

/** Builds the context from personal.json, with an optional name override from Settings. */
export function personalContext(nameOverride?: string, p: Personal = personal): PersonalContext {
  return {
    name: nameOverride || filled(p.recipientName),
    gender: p.speakerGender === 'male' ? 'male' : 'female',
    nationality: p.nationality,
    dreamDestination: filled(p.dreamDestination),
  };
}

/** Female form by default; the male form where the content has one and the speaker is male. */
export function pickFr(entry: { fr: string; frMale?: string }, ctx: PersonalContext): string {
  return ctx.gender === 'male' && entry.frMale ? entry.frMale : entry.fr;
}

/** Fills {name}-style tokens. Unfilled details become "…" so a sentence still reads. */
export function personalize(text: string, ctx: PersonalContext): string {
  return text
    .replaceAll('{name}', ctx.name || '…')
    .replaceAll('{nationalityEn}', ctx.nationality.en)
    .replaceAll('{nationality}', ctx.nationality.fr)
    .replaceAll('{dreamDestination}', ctx.dreamDestination || 'your dream destination');
}
