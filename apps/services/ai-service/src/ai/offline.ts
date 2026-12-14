/**
 * Deterministic "offline" suggestions. They keep every AI feature useful when no API key
 * is configured, the budget is spent, or the API is unavailable. No network, no cost.
 */
const STOP = new Set(('a an the and or but if then than so of to in on at for with without from by as is are was were be been being this that these those ' +
  'it its we our you your they their i my me he she his her them us not no yes do does did done have has had can could would should will just very ' +
  'also into about over under after before when while where which who what how why there here more most some any all each other such only own same too ' +
  'out up down off again further once during because until between through both few many much get got make made need needed using used use one two').split(' '));

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Programming & Software': ['code', 'software', 'python', 'javascript', 'api', 'backend', 'frontend', 'web', 'app', 'database', 'bug', 'deploy', 'developer', 'programming', 'java', 'react'],
  'Data & AI': ['data', 'analysis', 'machine', 'learning', 'ai', 'model', 'statistics', 'excel', 'dashboard', 'analytics', 'forecast'],
  'Design & Creative': ['design', 'ui', 'ux', 'graphic', 'logo', 'brand', 'figma', 'illustration', 'photo', 'video', 'creative'],
  'Business & Entrepreneurship': ['business', 'startup', 'customer', 'sales', 'inventory', 'shop', 'store', 'supplier', 'pricing', 'profit', 'small', 'owner', 'growth'],
  'Engineering & Manufacturing': ['machine', 'factory', 'production', 'maintenance', 'quality', 'plant', 'mechanical', 'electrical', 'process', 'safety', 'equipment', 'manufacturing', 'line'],
  'Marketing & Communication': ['marketing', 'social', 'media', 'campaign', 'content', 'audience', 'seo', 'writing', 'speaking', 'presentation'],
  'Career & Leadership': ['career', 'team', 'leadership', 'manager', 'management', 'interview', 'job', 'promotion', 'conflict', 'mentor', 'hiring'],
  'Finance & Accounting': ['finance', 'accounting', 'budget', 'cash', 'tax', 'invoice', 'cost', 'investment', 'bookkeeping'],
  'Health & Wellbeing': ['health', 'stress', 'fitness', 'nutrition', 'wellbeing', 'sleep', 'burnout'],
};

export function keywords(text: string, max = 8): string[] {
  const counts = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[a-z][a-z0-9+#-]{2,}/g) ?? []) {
    if (STOP.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, max).map(([w]) => w);
}

export function guessCategory(text: string): string {
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  let best = 'Career & Leadership';
  let bestScore = 0;
  for (const [cat, list] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = list.filter(k => words.has(k)).length;
    if (score > bestScore) { best = cat; bestScore = score; }
  }
  return best;
}

export function firstSentence(text: string, max = 200): string {
  const s = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0] ?? '';
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** Split an unstructured story into the five sections by paragraph position. */
export function structure(text: string) {
  const paras = text.split(/\n\s*\n|\n/).map(p => p.trim()).filter(Boolean);
  const pick = (i: number) => paras[i] ?? '';
  if (paras.length >= 5) return { situation: pick(0), challenge: pick(1), approach: paras.slice(2, -2).join('\n\n'), lessons: pick(paras.length - 2), advice: pick(paras.length - 1) };
  if (paras.length >= 3) return { situation: pick(0), challenge: pick(1), approach: paras.slice(2).join('\n\n'), lessons: '', advice: '' };
  return { situation: '', challenge: pick(0), approach: paras.slice(1).join('\n\n'), lessons: '', advice: '' };
}

export const LEARNING_GRAPH: Record<string, string[]> = {
  backend: ['SQL & database design', 'REST API design', 'Authentication & security basics', 'Testing', 'System design fundamentals'],
  frontend: ['Modern JavaScript/TypeScript', 'React fundamentals', 'Accessibility', 'UI/UX basics', 'Web performance'],
  data: ['Spreadsheet modelling', 'SQL', 'Python for data analysis', 'Statistics fundamentals', 'Data visualisation'],
  design: ['Design principles', 'Typography & colour', 'Figma', 'UX research basics', 'Design systems'],
  business: ['Customer discovery', 'Basic bookkeeping', 'Pricing strategy', 'Digital marketing', 'Negotiation'],
  leadership: ['Giving feedback', 'Running effective meetings', 'Delegation', 'Coaching skills', 'Conflict resolution'],
  ai: ['Python', 'Statistics fundamentals', 'Machine learning basics', 'Prompt design', 'Responsible AI'],
  marketing: ['Copywriting', 'Social media strategy', 'SEO basics', 'Analytics', 'Brand storytelling'],
};
