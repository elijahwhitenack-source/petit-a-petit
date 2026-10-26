import { DEFAULT_NEW_CARDS_PER_DAY, type SessionMinutes } from '../config/app';
import { CONTENT, PATH, getItem, getScript, lessonIdsFor, lessonTitle, lessonMinutes } from '../content';
import { personalContext, personalize, pickFr } from '../content/personalize';
import type { Painting } from '../content/types';
import { db } from '../db/db';
import { dayNumber, weekNumber } from '../lib/dates';
import { rotate } from '../lib/random';
import { dueQueue, itemsIntroducedOn, newItemsStatus } from '../srs/queue';
import { buildSession, type BuilderInput, type SessionPlan, type SpeakMoment } from './builder';

// Gathers learner state from the database into the builder's input (spec §8.1).

export function paintingOfTheWeek(now: Date): Painting {
  return rotate(CONTENT.paintings, weekNumber(now))!;
}

export type PlanState = Omit<BuilderInput, 'minutes'> & { dueCount: number };

export async function loadPlanState(now = new Date()): Promise<PlanState> {
  const [cards, items, progress, settings] = await Promise.all([
    db.cards.toArray(),
    db.items.toArray(),
    db.lessonProgress.toArray(),
    db.settings.get('main'),
  ]);
  const ctx = personalContext(settings?.name);
  const day = dayNumber(now);

  const due = dueQueue(cards, now);
  const done = new Set(progress.filter((p) => p.status === 'done').map((p) => p.lessonId));
  const next = PATH.find((l) => !done.has(l.id));
  const newItems = newItemsStatus(due.length, itemsIntroducedOn(items, now), settings?.newCardsPerDay ?? DEFAULT_NEW_CARDS_PER_DAY);

  // Listening clip: a dialogue from a lesson she has finished (rotating), else the first one.
  const listens = PATH.flatMap((l) =>
    l.steps.flatMap((s, i) => (s.type === 'listen' ? [{ lessonId: l.id, stepIndex: i, title: s.title ?? l.title }] : [])),
  );
  const heard = listens.filter((x) => done.has(x.lessonId));
  const listen = rotate(heard, day) ?? listens[0] ?? null;

  // Phrase of the day: a chunk or sentence she has met, else « Bonjour ».
  const known = items
    .filter((i) => i.kind === 'chunk' || i.kind === 'sentence')
    .sort((a, b) => a.id.localeCompare(b.id));
  const phraseItemId = rotate(known, day)?.id ?? 'chunk.bonjour';
  const phraseTitle = personalize(pickFr(getItem(phraseItemId), ctx), ctx);

  // Speaking moment rotates: repeat a phrase → describe the painting → an "about me" question.
  const painting = paintingOfTheWeek(now);
  const about = rotate(CONTENT.aboutMe, Math.floor(day / 3))!;
  const moments: (SpeakMoment & { title: string })[] = [
    { mode: 'repeat', itemId: phraseItemId, title: `Say it: ${phraseTitle}` },
    { mode: 'painting', paintingId: painting.id, title: 'Describe the painting of the week' },
    { mode: 'about', topic: about.topic, title: `About you: ${about.questionEn}` },
  ];
  const speak = rotate(moments, day)!;

  // Café: scenes open from the start, or whose unit she has finished.
  const unitDone = (unitId: string) => lessonIdsFor(unitId).every((id) => done.has(id));
  const open = CONTENT.cafe.filter((s) => s.unlockedFromStart || (s.unitId && unitDone(s.unitId)));
  const script = rotate(open, day);
  const cafe = script ? { scriptId: script.id, title: `${getScript(script.id)!.character.name} · ${script.character.place}` } : null;

  // Reading: alternate Myth or true? and a salon card.
  const myth = rotate(CONTENT.myths, Math.floor(day / 2))!;
  const salon = rotate(CONTENT.salons, Math.floor(day / 2))!;
  const read =
    day % 2 === 0
      ? { mode: 'myth' as const, id: myth.id, title: 'Myth or true?' }
      : { mode: 'salon' as const, id: salon.id, title: `${salon.name} — ${salon.en}` };

  return {
    dueCardIds: due.map((c) => c.id),
    dueCount: due.length,
    nextLesson: next ? { id: next.id, title: lessonTitle(next.id), phase: next.phase, minutes: lessonMinutes(next.id) } : null,
    newItems,
    listen,
    speak,
    phraseItemId,
    phraseTitle,
    cafe,
    read,
  };
}

export function planFor(state: PlanState, minutes: SessionMinutes): SessionPlan {
  return buildSession({ ...state, minutes });
}
