# Word in context

Paste a sentence, tap a word or phrase, and get what it means **in that sentence**: the sense it's used in, simpler words, a fresh example, and the other senses it could be confused with.

![Word in context explaining "stave off"](screenshot.png)

**Try it:** https://hexnix.github.io/word-in-context/ (bring your own Anthropic API key)

## Why I built it

I learn English vocabulary from films and books. A dictionary lists ten senses of a word; what I need is the one sense the sentence uses. This is a small, public version of the idea at the heart of Agora, my personal vocabulary app, where every saved word keeps the scene it came from.

## How it works

- **One call to Claude, with a schema.** The page sends the sentence and the picked words to the Claude API and asks for a fixed JSON shape (headword, part of speech, meaning here, simpler words, other senses, example, register), validated with Zod through the SDK's structured outputs. The page then draws that as a card, so the layout never depends on how the model phrases things.
- **Phrases, not just words.** Tap one word, then another, and the whole phrase between them is picked. If the picked word is part of an idiom or phrasal verb ("stave" in "stave off"), Claude explains the whole phrase.
- **No server.** It's a static page on GitHub Pages. Your API key is stored only in your browser's local storage and sent only to Anthropic. Nothing is logged anywhere else.
- **Cheap and quick.** A lookup is a simple task, so it runs at low effort. If a request is ever declined by a safety check, the API retries it on a fallback model by itself.
- **Clear errors.** A wrong key, a rate limit and a lost connection each get their own plain message.

Code: [`src/explain.ts`](src/explain.ts) (the Claude call and the schema) and [`src/main.ts`](src/main.ts) (the page).

## How I built it with AI

I'm a product builder rather than a career programmer. I decided what the tool should do and how it should feel, and built it with Claude (Claude Code) writing the code to my spec: the tap-to-pick interaction, what goes on the card, and the rule that the key never leaves the browser. I reviewed each version in the browser, and the flow was checked end to end with Playwright against a mocked API reply before it went live.

## Run it yourself

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

You need an Anthropic API key from [console.anthropic.com](https://console.anthropic.com). Paste it under "Your Anthropic API key" on the page.

## Tech

TypeScript, Vite, the official Anthropic TypeScript SDK, Zod. Deployed by GitHub Actions to GitHub Pages.
