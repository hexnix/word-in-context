import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

// The card Claude fills in. A schema keeps the answer in a shape the page can draw.
export const WordCard = z.object({
  headword: z.string().describe("The word or phrase in its dictionary form"),
  part_of_speech: z.string().describe("e.g. noun, verb, phrasal verb, idiom"),
  pronunciation: z.string().describe("IPA, British English"),
  meaning_here: z.string().describe("What it means in THIS sentence, one plain sentence"),
  simpler_words: z.array(z.string()).describe("2 to 4 everyday words that could replace it here"),
  other_senses: z
    .array(z.object({ sense: z.string(), example: z.string() }))
    .describe("Up to 3 other common senses, each with a short example, so the reader sees how this one differs"),
  example: z.string().describe("A fresh example sentence using it in the same sense"),
  register: z.string().describe("formal, neutral, informal, slang, technical, literary, etc."),
});
export type WordCard = z.infer<typeof WordCard>;

const SYSTEM = `You explain one word or phrase as it is used in a given sentence, for an advanced English learner.
Focus on the sense the sentence uses. If the picked text is part of a longer phrase or idiom in the sentence, explain the whole phrase and use it as the headword.
Keep every field short and plain. Never invent a sense that isn't in standard dictionaries.`;

export async function explain(apiKey: string, sentence: string, word: string): Promise<WordCard> {
  // The key stays in this browser: the page talks to Anthropic directly and has no server.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    // A dictionary lookup is a simple task, so low effort keeps it fast and cheap.
    output_config: { effort: "low", format: betaZodOutputFormat(WordCard) },
    // If a safety check declines the request, the API retries it on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: `Sentence: ${sentence}\nPicked: ${word}` }],
  });

  if (response.stop_reason === "refusal") throw new Error("Claude declined to explain this one.");
  if (response.stop_reason === "max_tokens") throw new Error("The answer was cut short. Try a shorter sentence.");
  if (!response.parsed_output) throw new Error("The answer didn't come back in the expected shape. Try again.");
  return response.parsed_output;
}
