import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY!,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export interface IdVerificationResult {
  success: boolean;
  extractedName: string | null;
  extractedDob: string | null;
  confidence: number;
  error?: string;
}

export interface FaceComparisonResult {
  success: boolean;
  match: boolean;
  confidence: number;
  error?: string;
}

export async function extractIdInfo(idImageBase64: string, mimeType: string): Promise<IdVerificationResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: idImageBase64,
              },
            },
            {
              text: `Analyze this government-issued ID document image and extract the following information in JSON format:
{
  "fullName": "the person's full name as shown on the ID",
  "firstName": "first name only",
  "lastName": "last name only", 
  "dateOfBirth": "date of birth in YYYY-MM-DD format",
  "confidence": a number from 0 to 1 indicating how confident you are in the extraction
}

If you cannot clearly read any field, set it to null. Only return the JSON, nothing else.`,
            },
          ],
        },
      ],
    });

    // Extract text from response - try multiple paths for SDK compatibility
    let text = "";
    if (response.text) {
      text = response.text;
    } else if ((response as any).response?.text) {
      text = typeof (response as any).response.text === 'function' 
        ? (response as any).response.text() 
        : (response as any).response.text;
    } else if (response.candidates?.[0]?.content?.parts) {
      const textPart = response.candidates[0].content.parts.find((p: any) => p.text);
      text = textPart?.text || "";
    }
    console.log("Gemini ID extraction response:", text ? text.substring(0, 500) : "(empty)");
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      console.error("Failed to parse JSON from response:", text);
      return {
        success: false,
        extractedName: null,
        extractedDob: null,
        confidence: 0,
        error: "Could not parse ID information",
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    console.log("Parsed ID info:", parsed);
    
    return {
      success: true,
      extractedName: parsed.fullName || `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim() || null,
      extractedDob: parsed.dateOfBirth || null,
      confidence: parsed.confidence || 0.5,
    };
  } catch (error: any) {
    console.error("Error extracting ID info:", error.message, error.stack);
    return {
      success: false,
      extractedName: null,
      extractedDob: null,
      confidence: 0,
      error: error.message || "Failed to analyze ID",
    };
  }
}

export async function compareFaces(
  idImageBase64: string,
  idMimeType: string,
  selfieBase64: string,
  selfieMimeType: string
): Promise<FaceComparisonResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: idMimeType,
                data: idImageBase64,
              },
            },
            {
              inlineData: {
                mimeType: selfieMimeType,
                data: selfieBase64,
              },
            },
            {
              text: `Compare the faces in these two images. The first image is from an ID document and the second is a selfie.

Analyze if these appear to be the same person by comparing facial features like:
- Face shape and structure
- Eye shape and spacing
- Nose shape
- Mouth and lip shape
- Overall facial proportions

Return your analysis in this exact JSON format:
{
  "match": true or false (whether the faces appear to be the same person),
  "confidence": a number from 0 to 1 indicating your confidence level,
  "reasoning": "brief explanation of your determination"
}

Only return the JSON, nothing else.`,
            },
          ],
        },
      ],
    });

    // Extract text from response - try multiple paths for SDK compatibility
    let text = "";
    if (response.text) {
      text = response.text;
    } else if ((response as any).response?.text) {
      text = typeof (response as any).response.text === 'function' 
        ? (response as any).response.text() 
        : (response as any).response.text;
    } else if (response.candidates?.[0]?.content?.parts) {
      const textPart = response.candidates[0].content.parts.find((p: any) => p.text);
      text = textPart?.text || "";
    }
    console.log("Gemini face comparison response:", text ? text.substring(0, 500) : "(empty)");
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      console.error("Failed to parse JSON from face comparison response:", text);
      return {
        success: false,
        match: false,
        confidence: 0,
        error: "Could not parse face comparison result",
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    console.log("Parsed face comparison:", parsed);
    
    return {
      success: true,
      match: parsed.match === true,
      confidence: parsed.confidence || 0.5,
    };
  } catch (error: any) {
    console.error("Error comparing faces:", error.message, error.stack);
    return {
      success: false,
      match: false,
      confidence: 0,
      error: error.message || "Failed to compare faces",
    };
  }
}

export function compareNames(formName: string, extractedName: string | null): { match: boolean; similarity: number } {
  if (!extractedName) {
    return { match: false, similarity: 0 };
  }

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').trim();
  const formNorm = normalize(formName);
  const extractedNorm = normalize(extractedName);

  if (formNorm === extractedNorm) {
    return { match: true, similarity: 1 };
  }

  const formParts = formName.toLowerCase().split(/\s+/).filter(Boolean);
  const extractedParts = extractedName.toLowerCase().split(/\s+/).filter(Boolean);

  let matchCount = 0;
  for (const part of formParts) {
    if (extractedParts.some(ep => ep.includes(part) || part.includes(ep))) {
      matchCount++;
    }
  }

  const similarity = matchCount / Math.max(formParts.length, 1);
  return { match: similarity >= 0.5, similarity };
}
