import Anthropic from "@anthropic-ai/sdk";
import { costOf, MAX_FIELD, templatePolish, type Polished } from "@/lib/polish";

/**
 * POST /api/polish  { did, result, role? } -> { did, result, source, usage? }
 * Turns broken English, Urdu or Roman Urdu into one clear, plain English line.
 * Free plan uses Claude Haiku 5.5 at low effort. With no ANTHROPIC_API_KEY it falls back to the free template clean-up.
 */
const MODEL = "claude-haiku-5-5";

const SYSTEM = `You help employees write a private work log. They may write in broken English, Urdu or Roman Urdu.
Rewrite their two fields into short, plain, simple English that a non-native speaker can read easily.
- "did": what they did. Past tense, starts with a verb, no "I" at the start. Example: "Rebuilt the intake form".
- "result": what changed because of it, written to follow the words "so that". Example: "sales could launch two weeks early". Empty if they gave none.
Rules: keep their meaning and their facts. Never add numbers, names, tools or results they did not give. No buzzwords, no hype, no full stop at the end. Under 20 words per field.`;

const SCHEMA = {
  type: "object",
  properties: { did: { type: "string" }, result: { type: "string" } },
  required: ["did", "result"],
  additionalProperties: false,
};

// Best-effort abuse guard per server instance. The real per-user cap moves to the database at sign-up.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 30;
}

export async function POST(req: Request) {
  let body: Partial<Polished & { role: string }>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const did = String(body.did ?? "").slice(0, MAX_FIELD);
  const result = String(body.result ?? "").slice(0, MAX_FIELD);
  const role = String(body.role ?? "general").slice(0, 40);
  if (!did.trim()) return Response.json({ error: "empty" }, { status: 400 });

  const fallback = () => Response.json({ ...templatePolish({ did, result }), source: "template" });
  if (!process.env.ANTHROPIC_API_KEY) return fallback();

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "rate_limited" }, { status: 429 });

  try {
    const client = new Anthropic();
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: `Job role: ${role}\nI did: ${did}\nSo that: ${result || "(none)"}` }],
    });
    if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") return fallback();
    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return fallback();
    const out = JSON.parse(text.text) as Polished;
    const usage = { inputTokens: msg.usage.input_tokens, outputTokens: msg.usage.output_tokens };
    // One line per call so cost per Free user can be read from Vercel logs.
    console.log(JSON.stringify({ evt: "ai_polish", model: MODEL, ...usage, usd: Number(costOf(usage.inputTokens, usage.outputTokens).toFixed(6)) }));
    const clean = templatePolish({ did: out.did || did, result: result.trim() ? out.result : "" });
    return Response.json({ ...clean, source: "ai", usage });
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.error(JSON.stringify({ evt: "ai_polish_error", status: err.status }));
    else console.error(JSON.stringify({ evt: "ai_polish_error" }));
    return fallback();
  }
}
