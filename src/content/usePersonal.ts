import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { personalContext, personalize, pickFr, type PersonalContext } from './personalize';

/** Personalization bound to Settings: picks gendered forms and fills {tokens}. */
export function usePersonal(): {
  ctx: PersonalContext;
  fr: (entry: { fr: string; frMale?: string }) => string;
  text: (s: string) => string;
} {
  const name = useLiveQuery(async () => (await db.settings.get('main'))?.name ?? '', [], '');
  return useMemo(() => {
    const ctx = personalContext(name);
    return {
      ctx,
      fr: (entry) => personalize(pickFr(entry, ctx), ctx),
      text: (s) => personalize(s, ctx),
    };
  }, [name]);
}
