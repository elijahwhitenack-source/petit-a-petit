import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { CONTENT } from './bundle.ts';
import { buildReview } from './review.ts';
import { validateContent } from './validate.ts';

/**
 * Vite plugin: fail the build on malformed content, and keep CONTENT_REVIEW.md in sync
 * with the JSON (spec §14.1, §18 milestone 2).
 */
export function contentPipeline(reviewPath: string): Plugin {
  return {
    name: 'petit-content-pipeline',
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
