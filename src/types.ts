import {
  EMAIL_TYPES,
  RECIPIENT_SEGMENTS,
  TONE_STYLES,
} from "./constants";

export {
  EMAIL_TYPES,
  RECIPIENT_SEGMENTS,
  TONE_STYLES,
};

export interface FormInput {
  emailType: string;
  recipientSegment: string;
  topic: string;
  tone: string;
  includeEmojis: boolean;
  customEmailType: string;
  customSegment: string;
  customTone: string;
}

export interface CopyVariant {
  id: string;
  strategyName: string;
  strategyDescription: string;
  subjectLine: string;
  previewText: string;
  charCountSubject: number;
  charCountPreview: number;
  includeEmoji: boolean;
  suggestedEmojis: string[];
  explanation: string;
}

export interface GenerationResponse {
  variants: CopyVariant[];
  overallTips: string[];
}

export interface CampaignHistory {
  id: string;
  timestamp: string;
  input: FormInput;
  output: GenerationResponse;
}

export interface PresetExample {
  title: string;
  emailType: string;
  recipientSegment: string;
  topic: string;
  tone: string;
  includeEmojis: boolean;
}

export const PRESET_EXAMPLES: PresetExample[] = [
  {
    title: "✍️ Pending Signature Request",
    emailType: "reengagement",
    recipientSegment: "inactive_users",
    topic: "Action Required: Please digitally sign the pending Mutual NDA agreement for our consulting onboarding. Access link expires in 48 hours.",
    tone: "professional",
    includeEmojis: false
  },
  {
    title: "🔒 Cryptographic Seal Launch",
    emailType: "product_launch",
    recipientSegment: "active_customers",
    topic: "Introducing our new Blockchain-secured Audit Trail. Every document signed on Sign2Seal now gets a cryptographic hash permanently timestamped for multi-factor legality.",
    tone: "friendly",
    includeEmojis: true
  },
  {
    title: "⚡ Welcome Free Trial onboarding",
    emailType: "welcome",
    recipientSegment: "new_leads",
    topic: "Welcome to Sign2Seal! Secure your documents in under 60 seconds. Upload any PDF, apply your legally binding signature, and send with bank-grade security.",
    tone: "bold_urgent",
    includeEmojis: true
  }
];
