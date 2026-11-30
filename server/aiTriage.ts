import { GoogleGenAI, Type } from '@google/genai';
import { getDb } from './data.ts';

export interface AiTriageResult {
  suggestedCategoryId: string;
  suggestedCategoryName: string;
  suggestedSubcategory: string;
  recommendedPriority: 'Emergency' | 'Critical' | 'High' | 'Medium' | 'Low';
  isPotentialEmergency: boolean;
  requiresHumanReview: boolean;
  plainLanguageSummary: string;
  oversightNotice: string;
}

export async function runAiTriage(description: string, language: string): Promise<AiTriageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
  }

  const db = getDb();
  const categoriesContext = db.categories
    .filter((c) => c.active)
    .map((c) => `${c.id}: ${c.name} [${c.subcategories.join(', ')}]`)
    .join('\n');

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Resident report (language=${language}):\n"""\n${description}\n"""\n\nAvailable categories:\n${categoriesContext}`,
    config: {
      systemInstruction:
        'You are a South African municipal service delivery triage assistant for the City of Johannesburg. ' +
        'Classify the resident complaint into one of the provided category IDs and subcategories, recommend an SLA priority, ' +
        'and write a concise neutral summary. NEVER accuse any named or unnamed individual of criminal conduct or unlawful activity; ' +
        'if a safety or crime issue is described, classify it neutrally under cat-crime and set requiresHumanReview=true.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedCategoryId: { type: Type.STRING },
          suggestedCategoryName: { type: Type.STRING },
          suggestedSubcategory: { type: Type.STRING },
          recommendedPriority: { type: Type.STRING },
          isPotentialEmergency: { type: Type.BOOLEAN },
          requiresHumanReview: { type: Type.BOOLEAN },
          plainLanguageSummary: { type: Type.STRING },
        },
        required: [
          'suggestedCategoryId',
          'suggestedCategoryName',
          'suggestedSubcategory',
          'recommendedPriority',
          'isPotentialEmergency',
          'requiresHumanReview',
          'plainLanguageSummary',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('EMPTY_AI_RESPONSE');
  }
  const parsed = JSON.parse(rawText) as Omit<AiTriageResult, 'oversightNotice'>;
  const validCat = db.categories.find((c) => c.id === parsed.suggestedCategoryId) ?? db.categories[0];
  const validPriority = ['Emergency', 'Critical', 'High', 'Medium', 'Low'].includes(parsed.recommendedPriority)
    ? parsed.recommendedPriority
    : validCat.defaultPriority;

  return {
    suggestedCategoryId: validCat.id,
    suggestedCategoryName: validCat.name,
    suggestedSubcategory: parsed.suggestedSubcategory || validCat.subcategories[0],
    recommendedPriority: validPriority,
    isPotentialEmergency: Boolean(parsed.isPotentialEmergency),
    requiresHumanReview: true,
    plainLanguageSummary: parsed.plainLanguageSummary,
    oversightNotice:
      'Advisory classification only. Final allocation, priority overrides, and statutory referrals remain subject to authorised human operator verification.',
  };
}
