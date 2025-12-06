import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY!,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// Detect image mime type from base64 data using magic bytes
function detectMimeTypeFromBase64(base64Data: string): string {
  try {
    // Decode first few bytes to check magic numbers
    const bytes = Buffer.from(base64Data.slice(0, 32), 'base64');
    
    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
      return 'image/jpeg';
    }
    // PNG: 89 50 4E 47
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
      return 'image/png';
    }
    // GIF: 47 49 46 38
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
      return 'image/gif';
    }
    // WebP: 52 49 46 46 ... 57 45 42 50
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return 'image/webp';
    }
    // Default to JPEG as most common
    return 'image/jpeg';
  } catch {
    return 'image/jpeg';
  }
}

export interface IdVerificationResult {
  success: boolean;
  isValidId: boolean;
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
    // Detect actual mime type from image data (more reliable than file extension)
    const detectedMimeType = detectMimeTypeFromBase64(idImageBase64);
    console.log(`[Gemini] extractIdInfo - provided mimeType: ${mimeType}, detected: ${detectedMimeType}, base64 length: ${idImageBase64.length}`);
    
    // Validate base64 data looks reasonable
    if (!idImageBase64 || idImageBase64.length < 100) {
      console.error(`[Gemini] Invalid image data - too short: ${idImageBase64?.length || 0} chars`);
      return {
        success: false,
        isValidId: false,
        extractedName: null,
        extractedDob: null,
        confidence: 0,
        error: "Invalid image data - image appears to be empty or corrupted",
      };
    }
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: detectedMimeType,
                data: idImageBase64,
              },
            },
            {
              text: `You are an EXTREMELY STRICT ID document verification system. Your job is to REJECT anything that is not a genuine government-issued ID.

CRITICAL REJECTION CRITERIA - Set isValidId to FALSE if ANY of these apply:
- Image shows an ANIMAL (dog, cat, pet, bird, etc.) - REJECT
- Image shows a PERSON without an ID document - REJECT
- Image shows a SELFIE or portrait photo - REJECT  
- Image shows an OBJECT (car, food, scenery, etc.) - REJECT
- Image shows a SCREENSHOT or digital image of an ID - REJECT
- Image shows a MEME, cartoon, or illustration - REJECT
- Image is BLURRY or unreadable - REJECT
- Image does not clearly show an official government ID card/document - REJECT

ONLY accept if ALL of these are TRUE:
1. Image shows a PHYSICAL government-issued ID card or document
2. The ID has official government formatting (holograms, seals, structured layout)
3. The ID contains visible text fields: full name, date of birth, ID number
4. The ID type is one of: Driver's License, Passport, National ID, State ID
5. The document appears genuine and not a photo of a photo

If the image is NOT a valid government ID, return:
{
  "isValidId": false,
  "fullName": null,
  "firstName": null,
  "lastName": null,
  "dateOfBirth": null,
  "confidence": 0,
  "reason": "Specific description of what the image shows and why it's not a valid ID"
}

ONLY if the image IS definitely a genuine government-issued ID document, return:
{
  "isValidId": true,
  "fullName": "the person's full name as shown on the ID",
  "firstName": "first name only",
  "lastName": "last name only", 
  "dateOfBirth": "date of birth in YYYY-MM-DD format",
  "confidence": a number from 0 to 1,
  "reason": null
}

BE EXTREMELY STRICT. When in doubt, REJECT. Only return the JSON.`,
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
        isValidId: false,
        extractedName: null,
        extractedDob: null,
        confidence: 0,
        error: "Could not parse ID information",
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    console.log("Parsed ID info:", parsed);
    
    // Check if the image was identified as a valid ID
    if (parsed.isValidId === false) {
      return {
        success: false,
        isValidId: false,
        extractedName: null,
        extractedDob: null,
        confidence: 0,
        error: parsed.reason || "The uploaded image is not a valid government-issued ID document",
      };
    }
    
    return {
      success: true,
      isValidId: true,
      extractedName: parsed.fullName || `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim() || null,
      extractedDob: parsed.dateOfBirth || null,
      confidence: parsed.confidence || 0.5,
    };
  } catch (error: any) {
    console.error("Error extracting ID info:", error.message, error.stack);
    return {
      success: false,
      isValidId: false,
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
    // Detect actual mime types from image data
    const detectedIdMimeType = detectMimeTypeFromBase64(idImageBase64);
    const detectedSelfieMimeType = detectMimeTypeFromBase64(selfieBase64);
    console.log(`[Gemini] compareFaces - ID mimeType: ${detectedIdMimeType}, Selfie mimeType: ${detectedSelfieMimeType}`);
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: detectedIdMimeType,
                data: idImageBase64,
              },
            },
            {
              inlineData: {
                mimeType: detectedSelfieMimeType,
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
