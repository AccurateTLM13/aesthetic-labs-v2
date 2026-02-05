import { StyleAnalysis } from '../types';

const DEFAULT_STYLE_ANALYSIS: StyleAnalysis = {
  meta: {
    style_name: 'Untitled Style',
    medium_type: 'Digital Art',
    difficulty_rating: 5,
  },
  style_dna: {
    visual_tokens: [],
    artist_references: [],
    negative_constraints: [],
  },
  composition_logic: {
    framing: 'standard',
    lighting_engine: 'standard',
  },
  nano_banana_config: {
    style_strength: 0.85,
    texture_emphasis: 0.5,
    flatness_enforcement: 0.5,
    color_accuracy: 0.8,
    detail_level: 'medium',
  },
  generation_recipes: {
    prompt_structure: '[MEDIUM] of [SUBJECT], [STYLE_TOKENS], [LIGHTING], [COMPOSITION], [PALETTE]',
    universal_prompt: '[SUBJECT]',
    negative_prompt: '',
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null;
};

const asStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
};

const asNumberInRange = (value: unknown, fallback: number, min = 0, max = 1): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
};

const asString = (value: unknown, fallback = ''): string => {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
};

export const normalizeStyleAnalysis = (raw: unknown): StyleAnalysis => {
  if (!isRecord(raw)) {
    throw new Error('Invalid style analysis payload: expected an object.');
  }

  const meta = isRecord(raw.meta) ? raw.meta : {};
  const styleDna = isRecord(raw.style_dna) ? raw.style_dna : {};
  const compositionLogic = isRecord(raw.composition_logic) ? raw.composition_logic : {};
  const nanoBananaConfig = isRecord(raw.nano_banana_config) ? raw.nano_banana_config : {};
  const generationRecipes = isRecord(raw.generation_recipes) ? raw.generation_recipes : {};

  return {
    meta: {
      style_name: asString(meta.style_name, DEFAULT_STYLE_ANALYSIS.meta.style_name),
      medium_type: asString(meta.medium_type, DEFAULT_STYLE_ANALYSIS.meta.medium_type),
      difficulty_rating: asNumberInRange(meta.difficulty_rating, DEFAULT_STYLE_ANALYSIS.meta.difficulty_rating, 1, 10),
    },
    style_dna: {
      visual_tokens: asStringArray(styleDna.visual_tokens),
      artist_references: asStringArray(styleDna.artist_references),
      negative_constraints: asStringArray(styleDna.negative_constraints),
    },
    composition_logic: {
      framing: asString(compositionLogic.framing, DEFAULT_STYLE_ANALYSIS.composition_logic.framing),
      lighting_engine: asString(compositionLogic.lighting_engine, DEFAULT_STYLE_ANALYSIS.composition_logic.lighting_engine),
    },
    nano_banana_config: {
      style_strength: asNumberInRange(nanoBananaConfig.style_strength, DEFAULT_STYLE_ANALYSIS.nano_banana_config.style_strength),
      texture_emphasis: asNumberInRange(nanoBananaConfig.texture_emphasis, DEFAULT_STYLE_ANALYSIS.nano_banana_config.texture_emphasis),
      flatness_enforcement: asNumberInRange(nanoBananaConfig.flatness_enforcement, DEFAULT_STYLE_ANALYSIS.nano_banana_config.flatness_enforcement),
      color_accuracy: asNumberInRange(nanoBananaConfig.color_accuracy, DEFAULT_STYLE_ANALYSIS.nano_banana_config.color_accuracy),
      detail_level: asString(nanoBananaConfig.detail_level, DEFAULT_STYLE_ANALYSIS.nano_banana_config.detail_level),
    },
    generation_recipes: {
      prompt_structure: asString(generationRecipes.prompt_structure, DEFAULT_STYLE_ANALYSIS.generation_recipes.prompt_structure),
      universal_prompt: asString(generationRecipes.universal_prompt, DEFAULT_STYLE_ANALYSIS.generation_recipes.universal_prompt),
      negative_prompt: asString(generationRecipes.negative_prompt, DEFAULT_STYLE_ANALYSIS.generation_recipes.negative_prompt),
    },
  };
};

