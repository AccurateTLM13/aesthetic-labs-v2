export interface StyleAnalysis {
  meta: {
    style_name: string;
    medium_type: string;
    difficulty_rating: number;
  };
  style_dna: {
    visual_tokens: string[];
    artist_references: string[];
    negative_constraints: string[];
  };
  composition_logic: {
    framing: string;
    lighting_engine: string;
  };
  nano_banana_config: {
    style_strength: number;
    texture_emphasis: number;
    flatness_enforcement: number;
    color_accuracy: number;
    detail_level: string;
  };
  generation_recipes: {
    prompt_structure: string;
    universal_prompt: string;
    negative_prompt: string;
  };
}

export enum AspectRatio {
  RATIO_1_1 = "1:1",
  RATIO_2_3 = "2:3",
  RATIO_3_2 = "3:2",
  RATIO_3_4 = "3:4",
  RATIO_4_3 = "4:3",
  RATIO_9_16 = "9:16",
  RATIO_16_9 = "16:9",
  RATIO_21_9 = "21:9",
}

export enum ImageSize {
  SIZE_1K = "1K",
  SIZE_2K = "2K",
  SIZE_4K = "4K",
}

export interface GenerationConfig {
  prompt: string;
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
  styleSpec?: StyleAnalysis | null;
}