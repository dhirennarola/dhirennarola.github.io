import { getCollection } from 'astro:content';

/** Case studies for this build. Stage-only drafts never reach the live site. */
export const getWork = () =>
  getCollection('work', ({ data }) => !data.stageOnly || import.meta.env.PUBLIC_STAGE === '1');
