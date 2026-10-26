import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { CONTENT } from './bundle.ts';
import { buildReview } from './review.ts';
import { validateContent } from './validate.ts';

const AUDIO_MANIFEST = 'virtual:audio-manifest';

/**
 * Vite plugin: fail the build on malformed content, keep CONTENT_REVIEW.md in sync with the
 * JSON (spec §14.1, §18 milestone 2), and expose which pre-recorded audio files exist
 * (spec §12.1) so playback never has to probe the network for missing files.
 */
export function contentPipeline(reviewPath: string, audioDir: string): Plugin {
  return {
    name: 'petit-content-pipeline',
    resolveId(id) {
      return id === AUDIO_MANIFEST ? `\0${AUDIO_MANIFEST}` : undefined;
    },
    load(id) {
      if (id !== `\0${AUDIO_MANIFEST}`) return undefined;
      const ids = existsSync(audioDir)
        ? readdirSync(audioDir)
            .filter((f) => f.endsWith('.mp3') && !f.startsWith('._'))
            .map((f) => f.slice(0, -4))
        : [];
      return `export default ${JSON.stringify(ids.sort())};`;
    },
    buildStart() {
      const errors = validateContent(CONTENT);
      if (errors.length) {
        this.error(`Content has ${errors.length} problem(s):\n  - ${errors.join('\n  - ')}`);
      }
      const review = buildReview(CONTENT);
      if (!existsSync(reviewPath) || readFileSync(reviewPath, 'utf8') !== review) {
        writeFileSync(reviewPath, review);
      }
    },
  };
}
