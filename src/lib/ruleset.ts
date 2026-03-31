import { ComponentCategory, ComponentType } from './component-registry';

// ── Types ──────────────────────────────────────────

export interface StyleRule {
  color?: string;
  borderRadius?: number;
  opacity?: number;
  outlineWidth?: number;
  outlineColor?: string;
}

export interface UIRuleset {
  id: string;
  name: string;
  description: string;
  createdAt: number;

  // Global defaults (apply to everything unless overridden)
  global: Required<StyleRule>;

  // Per-category overrides
  categories: Partial<Record<ComponentCategory, StyleRule>>;

  // Per-component type overrides (most specific wins)
  components: Partial<Record<ComponentType, StyleRule>>;
}

// ── Resolve rule for a given component type ────────

export function resolveRule(
  ruleset: UIRuleset,
  type: ComponentType,
  category: ComponentCategory
): Required<StyleRule> {
  const g = ruleset.global;
  const cat = ruleset.categories[category] || {};
  const comp = ruleset.components[type] || {};

  return {
    color: comp.color ?? cat.color ?? g.color,
    borderRadius: comp.borderRadius ?? cat.borderRadius ?? g.borderRadius,
    opacity: comp.opacity ?? cat.opacity ?? g.opacity,
    outlineWidth: comp.outlineWidth ?? cat.outlineWidth ?? g.outlineWidth,
    outlineColor: comp.outlineColor ?? cat.outlineColor ?? g.outlineColor,
  };
}

// ── Default ruleset ────────────────────────────────

export function createDefaultRuleset(): UIRuleset {
  return {
    id: `rs-${Date.now()}`,
    name: 'Default',
    description: 'Clean dark theme with purple accents',
    createdAt: Date.now(),
    global: {
      color: '#7c5bf5',
      borderRadius: 8,
      opacity: 1,
      outlineWidth: 0,
      outlineColor: '#ffffff',
    },
    categories: {
      'Containers': { color: '#1f2940', borderRadius: 10 },
      'Controls': { color: '#7c5bf5' },
      'Display': { color: '#7c5bf5' },
      'Game UI': { color: '#1f2940', borderRadius: 4 },
      'Layout': { opacity: 0.5 },
    },
    components: {
      button: { color: '#7c5bf5', borderRadius: 6 },
      panel: { color: '#1f2940', borderRadius: 10 },
      input: { color: '#16213e', borderRadius: 6 },
      statbar: { color: '#e5484d', borderRadius: 4 },
      progressbar: { color: '#7c5bf5', borderRadius: 4 },
      toggle: { color: '#7c5bf5', borderRadius: 12 },
      inventoryslot: { color: '#16213e', borderRadius: 4, outlineWidth: 2, outlineColor: '#2d3a56' },
      hotbarslot: { color: '#16213e', borderRadius: 4, outlineWidth: 2, outlineColor: '#2d3a56' },
      minimap: { borderRadius: 50 },
    },
  };
}

// ── Built-in presets ───────────────────────────────

export const BUILTIN_PRESETS: UIRuleset[] = [
  createDefaultRuleset(),
  {
    id: 'rs-clean-light',
    name: 'Clean Light',
    description: 'Bright, minimal, soft shadows',
    createdAt: 0,
    global: { color: '#2563eb', borderRadius: 12, opacity: 1, outlineWidth: 0, outlineColor: '#000000' },
    categories: {
      'Containers': { color: '#f8fafc', borderRadius: 14 },
      'Controls': { color: '#2563eb' },
      'Game UI': { color: '#f1f5f9', borderRadius: 6 },
    },
    components: {
      button: { color: '#2563eb', borderRadius: 10 },
      panel: { color: '#f8fafc' },
      input: { color: '#ffffff', borderRadius: 8, outlineWidth: 1, outlineColor: '#e2e8f0' },
      statbar: { color: '#ef4444', borderRadius: 6 },
      progressbar: { color: '#2563eb', borderRadius: 6 },
    },
  },
  {
    id: 'rs-pixel-retro',
    name: 'Pixel / Retro',
    description: 'Sharp corners, bold colors, 8-bit vibe',
    createdAt: 0,
    global: { color: '#facc15', borderRadius: 0, opacity: 1, outlineWidth: 2, outlineColor: '#000000' },
    categories: {
      'Containers': { color: '#1e1b4b' },
      'Controls': { color: '#facc15' },
      'Game UI': { color: '#1e1b4b' },
    },
    components: {
      button: { color: '#facc15', borderRadius: 0 },
      panel: { color: '#1e1b4b', borderRadius: 0 },
      statbar: { color: '#ef4444', borderRadius: 0 },
      progressbar: { color: '#22c55e', borderRadius: 0 },
      inventoryslot: { color: '#1e1b4b', outlineWidth: 2, outlineColor: '#facc15' },
    },
  },
  {
    id: 'rs-sci-fi',
    name: 'Sci-Fi / Cyberpunk',
    description: 'Neon accents, translucent panels, futuristic',
    createdAt: 0,
    global: { color: '#06b6d4', borderRadius: 4, opacity: 0.9, outlineWidth: 1, outlineColor: '#06b6d4' },
    categories: {
      'Containers': { color: '#0a0a1a', opacity: 0.85, outlineWidth: 1, outlineColor: '#06b6d4' },
      'Controls': { color: '#06b6d4' },
      'Game UI': { color: '#0a0a1a' },
    },
    components: {
      button: { color: '#06b6d4', borderRadius: 2 },
      panel: { color: '#0a0a1a', borderRadius: 2 },
      statbar: { color: '#f43f5e', borderRadius: 0 },
      progressbar: { color: '#06b6d4', borderRadius: 0 },
    },
  },
  {
    id: 'rs-fantasy',
    name: 'Fantasy / Medieval',
    description: 'Warm browns, ornamental borders, parchment feel',
    createdAt: 0,
    global: { color: '#b45309', borderRadius: 6, opacity: 1, outlineWidth: 2, outlineColor: '#78350f' },
    categories: {
      'Containers': { color: '#451a03', borderRadius: 8, outlineColor: '#78350f' },
      'Controls': { color: '#b45309' },
      'Game UI': { color: '#451a03' },
    },
    components: {
      button: { color: '#b45309', borderRadius: 4 },
      panel: { color: '#451a03' },
      statbar: { color: '#dc2626', borderRadius: 4 },
      progressbar: { color: '#b45309', borderRadius: 4 },
      inventoryslot: { color: '#451a03', outlineWidth: 2, outlineColor: '#92400e' },
    },
  },
];

// ── AI Questionnaire ───────────────────────────────
// Generates a FULL questionnaire that mirrors every field in the editor.
// Global (5 fields) + 5 categories (5 fields each) + 21 components (5 fields each) = 135 fields

import { CATEGORIES, COMPONENT_REGISTRY } from './component-registry';

const STYLE_FIELDS = ['color', 'borderRadius', 'opacity', 'outlineWidth', 'outlineColor'] as const;

const FIELD_HINTS: Record<string, string> = {
  color: 'Hex color, e.g. #7c5bf5, #ffffff, #1f2940',
  borderRadius: 'Pixels. 0 = sharp, 8 = rounded, 20+ = very round',
  opacity: 'Decimal 0-1. 1 = fully visible, 0.5 = half transparent',
  outlineWidth: 'Pixels. 0 = no outline, 1-2 = subtle, 3+ = bold',
  outlineColor: 'Hex color for the outline, e.g. #ffffff, #000000',
};

const FIELD_LABELS: Record<string, string> = {
  color: 'Color',
  borderRadius: 'Border Radius',
  opacity: 'Opacity',
  outlineWidth: 'Outline Width',
  outlineColor: 'Outline Color',
};

// Components worth asking about (skip spacer/divider)
const QUESTIONNAIRE_COMPONENTS = COMPONENT_REGISTRY.filter(
  c => !['spacer', 'divider'].includes(c.type)
);

export function generateQuestionnaire(): string {
  const lines: string[] = [];

  lines.push('# UIForge Style Questionnaire');
  lines.push('#');
  lines.push('# This covers EVERY style property in UIForge.');
  lines.push('# Fill in the "Answer:" lines. Leave blank to use the default from the level above.');
  lines.push('# Hierarchy: Global → Category → Component (most specific wins).');
  lines.push('#');
  lines.push('# You can give this to an AI with a screenshot or description of your');
  lines.push('# existing UI and ask it to fill in all the answers to match.');
  lines.push('# Then paste the result back into UIForge to create a ruleset.');
  lines.push('');

  // ── Meta ──
  lines.push('=== META ===');
  lines.push('');
  lines.push('Style Name:');
  lines.push('# A short name, 2-3 words. e.g. "Dark Neon", "Pixel Retro"');
  lines.push('Answer: ');
  lines.push('');
  lines.push('Style Description:');
  lines.push('# One sentence describing the mood. e.g. "Futuristic translucent panels with cyan accents"');
  lines.push('Answer: ');
  lines.push('');

  // ── Global ──
  lines.push('=== GLOBAL DEFAULTS ===');
  lines.push('# These apply to ALL elements unless overridden below.');
  lines.push('');
  for (const field of STYLE_FIELDS) {
    lines.push(`Global ${FIELD_LABELS[field]}:`);
    lines.push(`# ${FIELD_HINTS[field]}`);
    lines.push('Answer: ');
    lines.push('');
  }

  // ── Categories ──
  lines.push('=== CATEGORY OVERRIDES ===');
  lines.push('# Override globals for entire categories. Leave blank to inherit from Global.');
  lines.push('');
  for (const cat of CATEGORIES) {
    lines.push(`--- ${cat} ---`);
    lines.push('');
    for (const field of STYLE_FIELDS) {
      lines.push(`${cat} ${FIELD_LABELS[field]}:`);
      lines.push(`# ${FIELD_HINTS[field]} (leave blank to use Global)`);
      lines.push('Answer: ');
      lines.push('');
    }
  }

  // ── Components ──
  lines.push('=== COMPONENT OVERRIDES ===');
  lines.push('# Override for specific components. Leave blank to inherit from Category or Global.');
  lines.push('');
  for (const comp of QUESTIONNAIRE_COMPONENTS) {
    lines.push(`--- ${comp.label} (${comp.type}) [${comp.category}] ---`);
    lines.push('');
    for (const field of STYLE_FIELDS) {
      lines.push(`${comp.label} ${FIELD_LABELS[field]}:`);
      lines.push(`# ${FIELD_HINTS[field]} (leave blank to use ${comp.category} or Global)`);
      lines.push('Answer: ');
      lines.push('');
    }
  }

  return lines.join('\n');
}

export function parseQuestionnaire(text: string): UIRuleset | null {
  // Parse all "SomeName:\n...\nAnswer: value" pairs
  const answers: Record<string, string> = {};
  const lines = text.split('\n');

  let currentLabel = '';
  for (const rawLine of lines) {
    const line = rawLine.trim();

    // Skip comments and section headers
    if (line.startsWith('#') || line.startsWith('===') || line.startsWith('---') || line === '') {
      // But check if line matches "Label:" pattern (not a comment)
      continue;
    }

    // Match "Some Label:" on its own line (the question label)
    const labelMatch = line.match(/^(.+?):\s*$/);
    if (labelMatch && !line.toLowerCase().startsWith('answer')) {
      currentLabel = labelMatch[1].trim();
      continue;
    }

    // Match "Answer: value" or "Answer:value"
    const ansMatch = line.match(/^Answer:\s*(.*)/i);
    if (ansMatch) {
      const val = ansMatch[1].trim();
      if (val && currentLabel) {
        answers[currentLabel] = val;
      }
      currentLabel = '';
    }
  }

  // Need at least something to build a ruleset
  const hasAny = Object.keys(answers).length > 0;
  if (!hasAny) return null;

  const getColor = (key: string) => parseColor(answers[key]);
  const getNum = (key: string) => {
    const v = answers[key];
    if (!v) return undefined;
    const n = parseFloat(v);
    return isNaN(n) ? undefined : n;
  };

  const parseRule = (prefix: string): StyleRule => {
    const rule: StyleRule = {};
    const c = getColor(`${prefix} Color`);
    const r = getNum(`${prefix} Border Radius`);
    const o = getNum(`${prefix} Opacity`);
    const ow = getNum(`${prefix} Outline Width`);
    const oc = getColor(`${prefix} Outline Color`);
    if (c) rule.color = c;
    if (r !== undefined) rule.borderRadius = r;
    if (o !== undefined) rule.opacity = o;
    if (ow !== undefined) rule.outlineWidth = ow;
    if (oc) rule.outlineColor = oc;
    return rule;
  };

  // Parse global
  const globalRule = parseRule('Global');
  const global: Required<StyleRule> = {
    color: globalRule.color || '#7c5bf5',
    borderRadius: globalRule.borderRadius ?? 8,
    opacity: globalRule.opacity ?? 1,
    outlineWidth: globalRule.outlineWidth ?? 0,
    outlineColor: globalRule.outlineColor || '#ffffff',
  };

  // Parse categories
  const categories: Partial<Record<ComponentCategory, StyleRule>> = {};
  for (const cat of CATEGORIES) {
    const rule = parseRule(cat);
    if (Object.keys(rule).length > 0) {
      categories[cat] = rule;
    }
  }

  // Parse components
  const components: Partial<Record<ComponentType, StyleRule>> = {};
  for (const comp of QUESTIONNAIRE_COMPONENTS) {
    const rule = parseRule(comp.label);
    if (Object.keys(rule).length > 0) {
      components[comp.type] = rule;
    }
  }

  return {
    id: `rs-${Date.now()}`,
    name: answers['Style Name'] || 'Custom Style',
    description: answers['Style Description'] || 'Generated from questionnaire',
    createdAt: Date.now(),
    global,
    categories,
    components,
  };
}

function parseColor(val: string | undefined): string | null {
  if (!val) return null;
  // Accept hex colors with or without #
  const cleaned = val.trim().replace(/['"]/g, '');
  if (/^#?[0-9a-fA-F]{3,8}$/.test(cleaned)) {
    return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
  }
  return null;
}

// ── LocalStorage helpers ───────────────────────────

const RULESETS_STORAGE_KEY = 'uiforge_rulesets';
const ACTIVE_RULESET_KEY = 'uiforge_active_ruleset';

export function loadSavedRulesets(): UIRuleset[] {
  try {
    const raw = localStorage.getItem(RULESETS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRulesets(rulesets: UIRuleset[]) {
  localStorage.setItem(RULESETS_STORAGE_KEY, JSON.stringify(rulesets));
}

export function loadActiveRulesetId(): string | null {
  return localStorage.getItem(ACTIVE_RULESET_KEY);
}

export function saveActiveRulesetId(id: string | null) {
  if (id) {
    localStorage.setItem(ACTIVE_RULESET_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_RULESET_KEY);
  }
}
