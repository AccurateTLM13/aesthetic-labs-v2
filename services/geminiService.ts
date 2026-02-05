import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { NANO_BANANA_SYSTEM_PROMPT } from "../constants";
import { StyleAnalysis, AspectRatio, ImageSize } from "../types";
import { normalizeStyleAnalysis } from '../utils/styleAnalysis';

export interface ImageInput {
  base64: string;
  mimeType: string;
}

const LOCAL_STORAGE_KEY = 'aesthetic_api_key';

/**
 * Retrieves the API Key from Local Storage.
 * STRICT: Does NOT fallback to process.env to ensure BYOK behavior.
 */
const getAuthToken = (): string => {
    return localStorage.getItem(LOCAL_STORAGE_KEY) || '';
};

/**
 * Checks if we have a usable key stored.
 */
export const checkApiKey = async (): Promise<boolean> => {
    const token = getAuthToken();
    return !!token && token.length > 0;
};

/**
 * Validates a provided API Key by making a lightweight call.
 * This ensures the user doesn't save a garbage key.
 */
export const validateApiKey = async (key: string): Promise<boolean> => {
    try {
        const ai = new GoogleGenAI({ apiKey: key });
        // Simple lightweight call to test authentication
        await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: 'ping' }] }
        });
        return true;
    } catch (e) {
        console.error("API Key Validation Failed:", e);
        return false;
    }
};

/**
 * Saves the API key to local storage.
 */
export const saveApiKey = (key: string) => {
    localStorage.setItem(LOCAL_STORAGE_KEY, key);
};

/**
 * Clears the API key (for logout).
 */
export const clearApiKey = () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
};

/**
 * Analyzes one or more images to extract their shared "Style DNA" into a JSON spec.
 */
export const analyzeImageStyle = async (images: ImageInput[], focusDetails?: string): Promise<StyleAnalysis> => {
  try {
    const ai = new GoogleGenAI({ apiKey: getAuthToken() });
    
    // Create image parts for all uploaded images
    const imageParts = images.map(img => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.base64,
      },
    }));

    let promptText = "Analyze these reference images and provide the Style Spec JSON. Extract the common style DNA shared across them.";
    
    if (images.length > 1) {
      promptText += `
      
      MULTI-IMAGE ANALYSIS PROTOCOL:
      1. Seek Consistency: Identify style traits (line weight, shading, palette) present in the majority of images.
      2. Conflict Resolution: If images have conflicting styles (e.g., one is pixel art, another is vector), prioritize the style of the first image (the Anchor) or the most frequent style.
      3. Documentation: Add a field "analysis_notes" to the root of the JSON output summarizing how you unified the styles and resolved any discrepancies.`;
    }

    if (focusDetails && focusDetails.trim().length > 0) {
        promptText += `\n\nPAY SPECIAL ATTENTION TO: ${focusDetails}`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Use complex model for deep analysis
      config: {
        systemInstruction: NANO_BANANA_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ]
      },
      contents: {
        parts: [
          ...imageParts,
          {
            text: promptText,
          },
        ],
      },
    });

    const text = response.text || "{}";
    
    // Check for potential blocking if text is empty
    if (!response.text && response.candidates?.[0]?.finishReason) {
        console.warn("Analysis finished with reason:", response.candidates[0].finishReason);
    }

    // Sanitize in case of markdown blocks
    const cleanText = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanText);
    return normalizeStyleAnalysis(parsed);

  } catch (error) {
    console.error("Error analyzing image style:", error);
    throw error;
  }
};

/**
 * Generates an image based on a prompt, style spec, and optional seed/reference image.
 */
export const generateStyledImage = async (
  prompt: string,
  aspectRatio: AspectRatio,
  imageSize: ImageSize,
  seed: number,
  styleSpec?: StyleAnalysis | null,
  referenceImage?: ImageInput
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: getAuthToken() });
    let finalPrompt = prompt;

    if (styleSpec) {
      // V2 LOGIC: Use universal_prompt recipe
      const recipes = styleSpec.generation_recipes;
      const dna = styleSpec.style_dna;
      const meta = styleSpec.meta;

      // 1. Base Prompt Construction
      if (recipes?.universal_prompt && recipes.universal_prompt.includes("[SUBJECT]")) {
        const subjectReplacement = referenceImage ? `the provided reference image described as ${prompt}` : prompt;
        finalPrompt = recipes.universal_prompt.replace("[SUBJECT]", subjectReplacement);
      } else {
        finalPrompt = `${meta?.medium_type || 'Art'} of ${prompt}`;
      }

      // 2. Token Reinforcement (The secret sauce of V2)
      // We aggressively inject the visual tokens to ensure the style sticks
      const tokens = dna?.visual_tokens?.join(", ") || "";
      const refs = dna?.artist_references?.join(", ") || "";
      
      const reinforcement = `
      Style Triggers: ${tokens}
      Art Styles: ${refs}
      Lighting: ${styleSpec.composition_logic?.lighting_engine || 'Standard'}
      
      Negative Constraints: ${recipes?.negative_prompt || ''} ${dna?.negative_constraints?.join(", ") || ''}
      `;

      finalPrompt = `${finalPrompt}\n\n${reinforcement}`;
    }

    if (referenceImage) {
        finalPrompt = `Transform the attached reference image into the following style:\n\n${finalPrompt}`;
    }

    console.log("Generating with prompt:", finalPrompt, "Seed:", seed);

    const parts: any[] = [];
    if (referenceImage) {
        parts.push({
            inlineData: {
                mimeType: referenceImage.mimeType,
                data: referenceImage.base64
            }
        });
    }
    parts.push({ text: finalPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: parts,
      },
      config: {
        seed: seed, // Pass clean integer
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: imageSize,
        },
      },
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image generated.");

  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};

/**
 * Edits an image using text instructions.
 */
export const editImage = async (base64Image: string, mimeType: string, editPrompt: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: getAuthToken() });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: editPrompt,
          },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No edited image generated.");

  } catch (error) {
    console.error("Error editing image:", error);
    throw error;
  }
};