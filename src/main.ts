import Anthropic from "@anthropic-ai/sdk";
import { explain, type WordCard } from "./explain";

const KEY = "wic.key";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const keyBox = $<HTMLInputElement>("key");
const sentenceBox = $<HTMLTextAreaElement>("sentence");
const words = $("words");
const go = $<HTMLButtonElement>("go");
const out = $("out");

let picked: [number, number] | null = null; // first and last word index of the pick

function load(k: string) { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } }
function save(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private window */ } }

keyBox.value = load(KEY);
keyBox.addEventListener("change", () => save(KEY, keyBox.value.trim()));

// Split the sentence into tappable words, keeping punctuation out of the pick.
function tokens(): string[] {
  return sentenceBox.value.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
}

function drawWords() {
  const t = tokens();
  words.innerHTML = "";
  t.forEach((w, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = w;
    b.className = "w" + (picked && i >= picked[0] && i <= picked[1] ? " on" : "");
    b.onclick = () => tap(i);
    words.append(b);
  });
  go.disabled = !picked;
}

// One tap picks a word; a second tap stretches the pick to a phrase; a third starts again.
function tap(i: number) {
  if (!picked || picked[0] !== picked[1]) picked = [i, i];
  else if (picked[0] === i) picked = null;
  else picked = [Math.min(picked[0], i), Math.max(picked[0], i)];
  drawWords();
}

sentenceBox.addEventListener("input", () => { picked = null; drawWords(); });

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

function card(c: WordCard): string {
  return `<article class="card">
    <h2>${esc(c.headword)}</h2>
    <p class="meta">${esc(c.part_of_speech)} · <span>${esc(c.pronunciation)}</span> · ${esc(c.register)}</p>
    <p class="label">Here it means</p>
    <p class="here">${esc(c.meaning_here)}</p>
    <p class="label">In simpler words</p>
    <p>${c.simpler_words.map(esc).join(", ")}</p>
    <p class="label">Another example</p>
    <p class="ex">${esc(c.example)}</p>
    ${c.other_senses.length ? `<p class="label">Not to be confused with</p><ul>${c.other_senses
      .map((s) => `<li>${esc(s.sense)} <span class="ex">“${esc(s.example)}”</span></li>`).join("")}</ul>` : ""}
  </article>`;
}

go.onclick = async () => {
  const key = keyBox.value.trim();
  if (!key) { out.innerHTML = `<p class="err">Paste an Anthropic API key first.</p>`; keyBox.focus(); return; }
  if (!picked) return;
  const word = tokens().slice(picked[0], picked[1] + 1).join(" ");
  go.disabled = true;
  out.innerHTML = `<p class="wait">Reading “${esc(word)}” in its sentence…</p>`;
  try {
    out.innerHTML = card(await explain(key, sentenceBox.value.trim(), word));
  } catch (e) {
    let msg = e instanceof Error ? e.message : String(e);
    if (e instanceof Anthropic.AuthenticationError) msg = "That key wasn't accepted. Check it and try again.";
    else if (e instanceof Anthropic.RateLimitError) msg = "Too many requests right now. Wait a moment and try again.";
    else if (e instanceof Anthropic.APIConnectionError) msg = "Couldn't reach Anthropic. Check your connection.";
    out.innerHTML = `<p class="err">${esc(msg)}</p>`;
  } finally {
    go.disabled = !picked;
  }
};

drawWords();
