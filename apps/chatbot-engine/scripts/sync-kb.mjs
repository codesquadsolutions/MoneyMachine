/**
 * Copies the Flipur knowledge docs from the repo's /docs folder into ./kb so the chatbot ships with them.
 * Run after editing docs/Flipur-Chatbot-Knowledge-Base.md or docs/flipur-faq-qa.md, then restart the server.
 *
 *   npm run sync:kb
 */
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(here, "../../../docs");
const kbDir = path.resolve(here, "../kb");

const FILES = [
  ["Flipur-Chatbot-Knowledge-Base.md", "flipur-knowledge-base.md"],
  ["flipur-faq-qa.md", "flipur-faq-qa.md"],
];

await mkdir(kbDir, { recursive: true });
for (const [from, to] of FILES) {
  await copyFile(path.join(docsDir, from), path.join(kbDir, to));
  console.log(`kb/${to} <- docs/${from}`);
}
