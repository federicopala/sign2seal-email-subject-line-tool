import express from "express";
import path from "path";
import dotenv from "dotenv";
import helmet from "helmet";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

// Keep these allowlists and limits in sync with src/constants.ts
const ALLOWED_EMAIL_TYPES: readonly string[] = [
  "welcome",
  "newsletter",
  "nurturing",
  "product_launch",
  "promotional",
  "educational",
  "reengagement",
  "event_webinar",
  "feedback_survey",
  "custom",
];
const ALLOWED_RECIPIENT_SEGMENTS: readonly string[] = [
  "new_leads",
  "free_trial",
  "active_customers",
  "inactive_users",
  "vip_buyers",
  "subscribers",
  "custom",
];
const ALLOWED_TONES: readonly string[] = [
  "professional",
  "friendly",
  "bold_urgent",
  "curious",
  "humorous",
  "minimalist",
  "custom",
];
const TOPIC_MIN_LENGTH = 1;
const TOPIC_MAX_LENGTH = 1000;
const CUSTOM_FIELD_MAX_LENGTH = 80;

const isProd = process.env.NODE_ENV === "production";
const PORT = 3000;

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Please configure it in your Secrets panel in the Settings menu.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 120000, // 120 seconds of timeout for generation
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function generateWithFallbackAndRetry(ai: GoogleGenAI, params: any, retries = 2, delayMs = 1000): Promise<any> {
  const models = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`[AI Server] Attempting generation with model "${model}" (Attempt ${attempt}/${retries})`);
        const response = await ai.models.generateContent({
          ...params,
          model,
        });
        console.log(`[AI Server] Successfully generated content using model "${model}"`);
        return response;
      } catch (error: any) {
        lastError = error;
        console.error(`[AI Server] Error with model "${model}" on attempt ${attempt}:`, error?.message || error);

        const isTemporary =
          error?.status === "UNAVAILABLE" ||
          error?.code === 503 ||
          error?.status === "RESOURCE_EXHAUSTED" ||
          error?.code === 429 ||
          (error?.message && (
            error.message.includes("experiencing high demand") ||
            error.message.includes("503") ||
            error.message.includes("temporary") ||
            error.message.includes("limit") ||
            error.message.includes("UNAVAILABLE")
          ));

        if (!isTemporary) {
          // If it's a fatal config or validation error, switch to the next model immediately instead of retrying
          console.warn(`[AI Server] Non-temporary error, skipping to next model.`);
          break;
        }

        if (attempt < retries) {
          const sleepTime = delayMs * Math.pow(2, attempt - 1);
          console.log(`[AI Server] Retrying in ${sleepTime}ms...`);
          await new Promise((resolve) => setTimeout(resolve, sleepTime));
        }
      }
    }
  }

  throw lastError || new Error("Failed to generate content with all fallback models.");
}

async function startServer() {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: "10kb" }));

  // API Routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/generate", async (req, res) => {
    try {
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ error: "Invalid request payload." });
      }

      const {
        emailType,
        recipientSegment,
        topic,
        tone,
        includeEmojis,
        customTone,
        customEmailType,
        customSegment,
      } = req.body;

      if (typeof topic !== "string") {
        return res.status(400).json({ error: "Topic is required." });
      }
      const trimmedTopic = topic.trim();
      if (trimmedTopic.length < TOPIC_MIN_LENGTH || trimmedTopic.length > TOPIC_MAX_LENGTH) {
        return res.status(400).json({
          error: `Topic must be between ${TOPIC_MIN_LENGTH} and ${TOPIC_MAX_LENGTH} characters.`,
        });
      }

      if (typeof emailType !== "string" || !ALLOWED_EMAIL_TYPES.includes(emailType)) {
        return res.status(400).json({ error: "Invalid email type." });
      }

      if (typeof recipientSegment !== "string" || !ALLOWED_RECIPIENT_SEGMENTS.includes(recipientSegment)) {
        return res.status(400).json({ error: "Invalid recipient segment." });
      }

      if (typeof tone !== "string" || !ALLOWED_TONES.includes(tone)) {
        return res.status(400).json({ error: "Invalid tone." });
      }

      if (typeof includeEmojis !== "boolean") {
        return res.status(400).json({ error: "includeEmojis must be a boolean." });
      }

      if (customEmailType !== undefined && typeof customEmailType !== "string") {
        return res.status(400).json({ error: "Custom email type must be a string." });
      }
      const trimmedCustomEmailType = typeof customEmailType === "string" ? customEmailType.trim() : "";
      if (
        (typeof customEmailType === "string" && customEmailType.length > CUSTOM_FIELD_MAX_LENGTH) ||
        trimmedCustomEmailType.length > CUSTOM_FIELD_MAX_LENGTH
      ) {
        return res.status(400).json({
          error: `Custom email type must be ${CUSTOM_FIELD_MAX_LENGTH} characters or fewer.`,
        });
      }
      if (emailType === "custom" && trimmedCustomEmailType.length === 0) {
        return res.status(400).json({ error: "Custom email type is required." });
      }

      if (customSegment !== undefined && typeof customSegment !== "string") {
        return res.status(400).json({ error: "Custom recipient segment must be a string." });
      }
      const trimmedCustomSegment = typeof customSegment === "string" ? customSegment.trim() : "";
      if (
        (typeof customSegment === "string" && customSegment.length > CUSTOM_FIELD_MAX_LENGTH) ||
        trimmedCustomSegment.length > CUSTOM_FIELD_MAX_LENGTH
      ) {
        return res.status(400).json({
          error: `Custom recipient segment must be ${CUSTOM_FIELD_MAX_LENGTH} characters or fewer.`,
        });
      }
      if (recipientSegment === "custom" && trimmedCustomSegment.length === 0) {
        return res.status(400).json({ error: "Custom recipient segment is required." });
      }

      if (customTone !== undefined && typeof customTone !== "string") {
        return res.status(400).json({ error: "Custom tone must be a string." });
      }
      const trimmedCustomTone = typeof customTone === "string" ? customTone.trim() : "";
      if (
        (typeof customTone === "string" && customTone.length > CUSTOM_FIELD_MAX_LENGTH) ||
        trimmedCustomTone.length > CUSTOM_FIELD_MAX_LENGTH
      ) {
        return res.status(400).json({
          error: `Custom tone must be ${CUSTOM_FIELD_MAX_LENGTH} characters or fewer.`,
        });
      }
      if (tone === "custom" && trimmedCustomTone.length === 0) {
        return res.status(400).json({ error: "Custom tone is required." });
      }

      const ai = getAiClient();

      const finalEmailType = emailType === "custom" ? trimmedCustomEmailType : emailType;
      const finalSegment = recipientSegment === "custom" ? trimmedCustomSegment : recipientSegment;
      const finalTone = tone === "custom" ? trimmedCustomTone : tone;

      const systemInstruction = `You are an expert email marketer specializing in high-converting B2B and B2C SaaS, eCommerce, and corporate nurturing campaigns.
Your goal is to generate 3 distinct A/B testing pairs of Email Subject Lines and Preview Texts.
Each pair should represent a different optimization strategy (e.g., Benefit-Driven, Curiosity Gap, Social Proof, Urgency/Scarcity, Personalization, Question-Based).
Ensure that the subject lines are short (ideally under 60 characters) and preview texts are punchy (ideally under 140 characters).
Make sure the tone matches "${finalTone || 'professional and engaging'}".`;

      const prompt = `Generate 3 A/B test variants of email subject lines and preview texts for:
- Email Type: ${finalEmailType}
- Recipient Segment: ${finalSegment}
- Main Topic / Offer / Core Message: ${trimmedTopic}
- Target Tone: ${finalTone || 'Professional & Engaging'}
- Emojis: ${includeEmojis ? 'Allowed and encouraged where appropriate' : 'Strictly disabled (do not suggest or include emojis in the subject or preview)'}

Provide your response in JSON format matching the schema defined below.`;

      const response = await generateWithFallbackAndRetry(ai, {
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              variants: {
                type: Type.ARRAY,
                description: "Array of exactly 3 different A/B testing variants",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    strategyName: { type: Type.STRING, description: "The strategy, e.g., Curiosity Gap, Benefit-Driven, Urgency" },
                    strategyDescription: { type: Type.STRING, description: "A brief description of this email psychological trigger" },
                    subjectLine: { type: Type.STRING, description: "The subject line to test. If emojis are enabled, you may use them." },
                    previewText: { type: Type.STRING, description: "The preview text / preheader. If emojis are enabled, you may use them." },
                    charCountSubject: { type: Type.INTEGER, description: "Character length of the subject line" },
                    charCountPreview: { type: Type.INTEGER, description: "Character length of the preview text" },
                    includeEmoji: { type: Type.BOOLEAN, description: "Whether this variant includes emojis" },
                    suggestedEmojis: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "List of 2-3 emojis that fit this specific variant style"
                    },
                    explanation: { type: Type.STRING, description: "Brief marketing-focused justification of why this combination improves open rates for this segment" }
                  },
                  required: ["id", "strategyName", "strategyDescription", "subjectLine", "previewText", "charCountSubject", "charCountPreview", "includeEmoji", "suggestedEmojis", "explanation"]
                }
              },
              overallTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "2-3 high-level tips specifically for optimizing open rates for this segment and topic"
              }
            },
            required: ["variants", "overallTips"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response received from the AI model.");
      }

      const result = JSON.parse(responseText);
      res.json(result);
    } catch (error: any) {
      console.error("Generation error:", error);
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  // API 404 handler
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found` });
  });

  // Serve built static files from the dist folder
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });

  // Global error handling middleware after all routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid request." });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request too large." });
    }
    console.error("Express global error handler caught:", err);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT} [${isProd ? "PROD" : "DEV"}]`);
  });
}

startServer();
