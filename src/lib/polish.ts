/**
 * "Fix my English": free template clean-up first, AI on top.
 * Shared by the client (template fallback, preview) and the server route.
 */
export type Polished = { did: string; result: string };
export type PolishSource = "ai" | "template";

export const MAX_FIELD = 300;

/** Arabic-script text (Urdu). Roman Urdu is handled by the AI only. */
export const hasUrdu = (s: string) => /[\u0600-\u06FF]/.test(s);

function tidyCommon(s: string) {
  return s
    .replace(/\s+/g, " ")
    .replace(/\bi\b/g, "I")
    .replace(/\bi'm\b/gi, "I'm")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/[.!\s]+$/g, "")
    .trim();
}

/** Free, instant clean-up: spacing, "i" → "I", first letter, no trailing full stop, no leading "I". */
export function templatePolish(input: Polished): Polished {
  let did = tidyCommon(input.did).replace(/^(I|i)\s+/, "");
  if (did) did = did[0].toUpperCase() + did.slice(1);
  let result = tidyCommon(input.result).replace(/^(so that|so)\s+/i, "");
  // Keep "I" capital, otherwise start lower so it reads after "so that".
  if (result && !/^(I\b|[A-Z]{2})/.test(result)) result = result[0].toLowerCase() + result.slice(1);
  return { did, result };
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** The one sentence that goes in reviews: "Because I rebuilt the form, sales launched early." */
export function becauseSentence({ did, result }: Polished) {
  if (!did.trim()) return "";
  return result.trim() ? `Because I ${lowerFirst(did.trim())}, ${result.trim()}.` : `I ${lowerFirst(did.trim())}.`;
}

/** Haiku 5.5 list price, USD per token (prompts under 100K tokens). */
export const HAIKU_PRICE = { input: 0.1 / 1e6, output: 0.5 / 1e6 };
export const costOf = (inputTokens: number, outputTokens: number) => inputTokens * HAIKU_PRICE.input + outputTokens * HAIKU_PRICE.output;
