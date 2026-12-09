// Keep these allowlists and limits in sync with server.ts
export const EMAIL_TYPES = [
  { value: "welcome", label: "Welcome / Onboarding Email" },
  { value: "newsletter", label: "Newsletter / Weekly Digest" },
  { value: "nurturing", label: "Nurturing Email" },
  { value: "product_launch", label: "Product Update / Feature Release" },
  { value: "promotional", label: "Promotional Offer / Discount" },
  { value: "educational", label: "Educational / Content Share" },
  { value: "reengagement", label: "Re-engagement / Win-back" },
  { value: "event_webinar", label: "Event / Webinar Invitation" },
  { value: "feedback_survey", label: "Feedback / Survey Request" },
  { value: "custom", label: "Custom Email Type..." }
] as const;

export const RECIPIENT_SEGMENTS = [
  { value: "new_leads", label: "New Leads (Cold/Warm)" },
  { value: "free_trial", label: "Free Trial Users" },
  { value: "active_customers", label: "Active Customers / Power Users" },
  { value: "inactive_users", label: "Inactive Customers / Dormant" },
  { value: "vip_buyers", label: "VIP Buyers / High-Value" },
  { value: "subscribers", label: "Newsletter Subscribers" },
  { value: "custom", label: "Custom Recipient Segment..." }
] as const;

export const TONE_STYLES = [
  { value: "professional", label: "Professional & Trustworthy" },
  { value: "friendly", label: "Friendly & Casual" },
  { value: "bold_urgent", label: "Urgent & Bold" },
  { value: "curious", label: "Intriguing / Curiosity Gap" },
  { value: "humorous", label: "Humorous & Playful" },
  { value: "minimalist", label: "Minimalist & Direct" },
  { value: "custom", label: "Custom Tone..." }
] as const;

export const ALLOWED_EMAIL_TYPES: readonly string[] = EMAIL_TYPES.map((t) => t.value);
export const ALLOWED_RECIPIENT_SEGMENTS: readonly string[] = RECIPIENT_SEGMENTS.map((s) => s.value);
export const ALLOWED_TONES: readonly string[] = TONE_STYLES.map((t) => t.value);

export const TOPIC_MIN_LENGTH = 1;
export const TOPIC_MAX_LENGTH = 1000;
export const CUSTOM_FIELD_MAX_LENGTH = 80;
