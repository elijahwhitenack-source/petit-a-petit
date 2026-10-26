import type { CafeScript, ContentBundle, ContentItem, CultureCard, DialogueLine, LessonStep } from './types.ts';
import { allCards, allItems, allLessons, allScripts, lessonFiles } from './walk.ts';

// Build-time content check (spec §18 milestone 2): malformed content fails the build.
// Returns a list of human-readable problems; empty means valid.

const ITEM_KINDS = ['sound', 'chunk', 'word', 'sentence', 'ui'];
const STEP_TYPES = ['intro', 'item', 'items', 'listen', 'practice', 'speak', 'pairs', 'cafe', 'culture'];
const TOKENS = ['{name}', '{nationality}', '{nationalityEn}', '{dreamDestination}'];

export function validateContent(c: ContentBundle): string[] {
  const errors: string[] = [];
  const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
  const text = (where: string, v: unknown, field: string) => {
    if (typeof v !== 'string' || v.trim() === '') err(where, `missing ${field}`);
    else checkTokens(where, v);
  };
  const checkTokens = (where: string, v: string) => {
    for (const m of v.match(/\{[^}]*\}/g) ?? []) {
      if (!TOKENS.includes(m)) err(where, `unknown token ${m}`);
    }
  };
  const verifiedFlag = (where: string, v: unknown) => {
    if (typeof v !== 'boolean') err(where, 'missing "verified" flag');
  };

  // ---- items ----
  const items = allItems(c);
  const itemIds = new Set<string>();
  const seenFr = new Map<string, string>();
  for (const it of items) checkItem(it);

  function checkItem(it: ContentItem) {
    const w = it.id ?? '(item without id)';
    if (itemIds.has(it.id)) err(w, 'duplicate item id');
    itemIds.add(it.id);
    if (!ITEM_KINDS.includes(it.kind)) err(w, `unknown kind "${it.kind}"`);
    else if (!it.id.startsWith(`${it.kind}.`)) err(w, `id should start with "${it.kind}."`);
    text(w, it.fr, 'fr');
    text(w, it.en, 'en');
    if (it.frMale !== undefined) text(w, it.frMale, 'frMale');
    verifiedFlag(w, it.verified);
    const key = it.fr?.toLowerCase().trim();
    if (key && seenFr.has(key)) err(w, `same French as ${seenFr.get(key)} ("${it.fr}")`);
    else if (key) seenFr.set(key, it.id);
    if (it.cloze) {
      text(w, it.cloze.fr, 'cloze.fr');
      text(w, it.cloze.answer, 'cloze.answer');
      if ((it.cloze.fr.match(/___/g) ?? []).length !== 1) err(w, 'cloze.fr needs exactly one "___"');
    }
    if (it.pairs) {
      if (it.kind !== 'sound') err(w, 'only sound items can have minimal pairs');
      it.pairs.forEach((p, i) => {
        text(`${w} pair ${i + 1}`, p.a?.fr, 'a.fr');
        text(`${w} pair ${i + 1}`, p.b?.fr, 'b.fr');
        if (p.a?.fr === p.b?.fr) err(w, `pair ${i + 1} has the same word twice`);
      });
    }
  }

  // ---- culture cards ----
  const cardIds = new Set<string>();
  for (const card of allCards(c)) checkCard(card);

  function checkCard(card: CultureCard) {
    const w = card.id ?? '(card without id)';
    if (cardIds.has(card.id)) err(w, 'duplicate card id');
    cardIds.add(card.id);
    text(w, card.en, 'en');
    verifiedFlag(w, card.verified);
    if (typeof card.needsSource !== 'boolean') err(w, 'missing "needsSource" flag');
    if (typeof card.source !== 'string') err(w, 'missing "source" (use "" with needsSource: true)');
    if (card.needsSource === false && card.source === '' && card.id.startsWith('myth.')) {
      err(w, 'a myth needs a source, or needsSource: true');
    }
  }
  for (const m of c.myths) {
    if (m.answer !== 'true' && m.answer !== 'myth') err(m.id, 'answer must be "true" or "myth"');
    text(m.id, m.explanation, 'explanation');
    text(m.id, m.fr, 'fr');
  }

  // ---- café scripts ----
  const scriptIds = new Set<string>();
  for (const s of allScripts(c)) checkScript(s);

  function checkScript(s: CafeScript) {
    const w = s.id ?? '(script without id)';
    if (scriptIds.has(s.id)) err(w, 'duplicate script id');
    scriptIds.add(s.id);
    verifiedFlag(w, s.verified);
    text(w, s.character?.name, 'character.name');
    text(w, s.character?.place, 'character.place');
    const nodes = s.nodes ?? {};
    if (!nodes[s.start]) err(w, `start node "${s.start}" does not exist`);
    if (!nodes.end) err(w, 'needs an "end" node');
    if (!s.curveballs?.length) err(w, 'needs at least one curveball (spec §10.4)');
    for (const id of s.curveballs ?? []) if (!nodes[id]) err(w, `curveball "${id}" is not a node`);
    for (const corr of s.corrections ?? []) {
      text(w, corr.tip, 'correction tip');
      if (corr.when && !nodes[corr.when]) err(w, `correction refers to unknown node "${corr.when}"`);
    }
    for (const [id, node] of Object.entries(nodes)) {
      const nw = `${w} › ${id}`;
      checkLine(nw, { speaker: 'npc', ...node.npc });
      if (id !== 'end' && node.replies.length === 0) err(nw, 'dead end: no replies and not "end"');
      if (node.replies.length > 3) err(nw, 'at most 3 suggested replies');
      for (const r of node.replies) {
        text(nw, r.fr, 'reply fr');
        text(nw, r.en, 'reply en');
        if (!nodes[r.next]) err(nw, `reply goes to unknown node "${r.next}"`);
      }
    }
    // every node reachable from start, and end reachable
    const seen = new Set<string>();
    const stack = [s.start];
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id) || !nodes[id]) continue;
      seen.add(id);
      nodes[id].replies.forEach((r) => stack.push(r.next));
    }
    for (const id of Object.keys(nodes)) if (!seen.has(id)) err(w, `node "${id}" can't be reached`);
  }

  function checkLine(w: string, l: DialogueLine) {
    if (l.speaker !== 'npc' && l.speaker !== 'me') err(w, 'speaker must be "npc" or "me"');
    text(w, l.fr, 'fr');
    text(w, l.en, 'en');
    if (l.simple !== undefined) text(w, l.simple, 'simple');
    if (l.messy !== undefined && l.messy === l.fr) err(w, 'messy version is identical to fr');
  }

  // ---- lessons ----
  const lessonIds = new Set<string>();
  for (const file of lessonFiles(c)) {
    if (!file.lessons?.length) err(file.id, 'has no lessons');
  }
  for (const lesson of allLessons(c)) {
    const w = lesson.id ?? '(lesson without id)';
    if (lessonIds.has(lesson.id)) err(w, 'duplicate lesson id');
    lessonIds.add(lesson.id);
    text(w, lesson.title, 'title');
    verifiedFlag(w, lesson.verified);
    if (!lesson.steps?.length) err(w, 'has no steps');
    lesson.steps?.forEach((step, i) => checkStep(`${w} step ${i + 1}`, step));
  }

  function needItem(w: string, id: string) {
    if (!itemIds.has(id)) err(w, `unknown item "${id}"`);
  }
  function checkStep(w: string, step: LessonStep) {
    if (!STEP_TYPES.includes(step.type)) return err(w, `unknown step type "${step.type}"`);
    switch (step.type) {
      case 'intro':
        return text(w, step.en, 'en');
      case 'item':
      case 'speak':
        return needItem(w, step.itemId);
      case 'pairs': {
        needItem(w, step.itemId);
        const it = items.find((x) => x.id === step.itemId);
        if (it && !it.pairs?.length) err(w, `"${step.itemId}" has no minimal pairs`);
        return;
      }
      case 'items':
      case 'practice':
        if (!step.itemIds?.length) err(w, 'empty item list');
        return step.itemIds?.forEach((id) => needItem(w, id));
      case 'listen':
        if (!step.lines?.length) err(w, 'listen step has no lines');
        return step.lines?.forEach((l, i) => checkLine(`${w} line ${i + 1}`, l));
      case 'cafe':
        if (!scriptIds.has(step.scriptId)) err(w, `unknown café script "${step.scriptId}"`);
        return;
      case 'culture':
        if (!cardIds.has(step.cardId)) err(w, `unknown culture card "${step.cardId}"`);
        return;
    }
  }

  // every item is introduced by some lesson (salon items are introduced from their salon)
  const salonItemIds = new Set(c.salons.flatMap((s) => s.items.map((i) => i.id)));
  const introduced = new Set(
    allLessons(c).flatMap((l) =>
      l.steps.flatMap((s) => (s.type === 'item' ? [s.itemId] : s.type === 'items' ? s.itemIds : [])),
    ),
  );
  for (const id of itemIds) {
    if (!introduced.has(id) && !salonItemIds.has(id)) err(id, 'is never introduced by a lesson');
  }

  // ---- units and itinerary ----
  const stopIds = new Set(c.itinerary.map((s) => s.id));
  for (const stop of c.itinerary) {
    text(stop.id, stop.city, 'city');
    text(stop.id, stop.description, 'description');
    const hasFile = c.units.some((u) => u.id === stop.id);
    if (stop.available && !hasFile) err(stop.id, 'marked available but has no unit file');
    if (!stop.available && hasFile) err(stop.id, 'has a unit file but is marked "later"');
  }
  for (const u of c.units) {
    if (!stopIds.has(u.id)) err(u.id, 'missing from units/index.json');
    if (!u.lessons.every((l) => l.id.startsWith(`${u.id}.step`))) err(u.id, 'lesson ids should be "<unit>.stepN"');
    if (!c.cafe.some((s) => s.unitId === u.id)) err(u.id, 'needs a Café scene (spec §3)');
  }
  for (const s of c.cafe) {
    if (s.unitId && !stopIds.has(s.unitId)) err(s.id, `unknown unit "${s.unitId}"`);
  }
  if (!c.cafe.some((s) => s.unlockedFromStart)) err('cafe', 'at least one scene should be open from the start');

  // ---- salons ----
  for (const s of c.salons) {
    text(s.id, s.name, 'name');
    text(s.id, s.teaches, 'teaches');
    if (!s.items.length) err(s.id, 'needs at least one item (spec §14.7)');
  }

  // ---- paintings ----
  const paintIds = new Set<string>();
  for (const p of c.paintings) {
    if (paintIds.has(p.id)) err(p.id, 'duplicate painting id');
    paintIds.add(p.id);
    for (const f of ['title', 'artist', 'museum', 'license', 'promptEn', 'starterFr', 'starterEn'] as const) {
      text(p.id, p[f], f);
    }
    if (!Number.isInteger(p.year)) err(p.id, 'year must be a number');
    if (p.image !== null && !p.image.startsWith('images/')) err(p.id, 'image must live under images/');
    verifiedFlag(p.id, p.verified);
  }
  if (c.paintings.length < 4) err('paintings', 'need enough paintings to rotate weekly');

  // ---- can-do ----
  for (const cd of c.canDo) {
    text(cd.id, cd.en, 'en');
    if (cd.level !== 'A1' && cd.level !== 'A2') err(cd.id, 'level must be A1 or A2');
    if (cd.linkedTo !== null && !lessonIds.has(cd.linkedTo) && !stopIds.has(cd.linkedTo)) {
      err(cd.id, `linked to unknown lesson or unit "${cd.linkedTo}"`);
    }
  }

  // ---- listening test ----
  const lt = c.listeningTest;
  if (!lt.lines?.length) err(lt.id, 'listening test has no lines');
  lt.lines?.forEach((l, i) => {
    text(`${lt.id} line ${i + 1}`, l.fr, 'fr');
    text(`${lt.id} line ${i + 1}`, l.en, 'en');
  });
  if (lt.questions?.length !== 5) err(lt.id, 'needs exactly 5 questions (spec §10.5)');
  lt.questions?.forEach((q, i) => {
    const qw = `${lt.id} question ${i + 1}`;
    text(qw, q.q, 'q');
    if (q.options.length < 3) err(qw, 'needs at least 3 options');
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) err(qw, 'answer out of range');
  });

  // ---- onboarding ----
  [...c.onboarding.soundItemIds, ...c.onboarding.chunkItemIds].forEach((id) => needItem('onboarding', id));
  if (c.onboarding.soundItemIds.length !== 5) err('onboarding', 'the micro-session uses five sounds (spec §10.1)');

  // ---- about-me prompts ----
  for (const a of c.aboutMe) {
    const w = `about-me ${a.topic}`;
    for (const f of ['topic', 'questionFr', 'questionEn', 'starterFr', 'starterEn'] as const) text(w, a[f], f);
    verifiedFlag(w, a.verified);
  }

  // ---- UI vocabulary (language ladder) ----
  for (const l of c.uiVocabulary) {
    text(l.key, l.en, 'en');
    text(l.key, l.fr, 'fr');
    // Phase 2 words aren't taught until after v1, so their items may not exist yet.
    if (l.itemId && !itemIds.has(l.itemId) && l.taughtIn !== 'phase2') {
      err(l.key, `ladder item "${l.itemId}" doesn't exist`);
    }
  }

  return errors;
}
