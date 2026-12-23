/** Atualiza src/content/vozes.json com as gravações que existem em public/voz: `npm run vozes:manifesto` */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const falas = JSON.parse(readFileSync(new URL("./falas.json", import.meta.url), "utf8"));
const alvo = new URL("../src/content/vozes.json", import.meta.url);
const { v } = JSON.parse(readFileSync(alvo, "utf8"));
const tem = falas.filter((f) => existsSync(new URL(`../public/voz/${f.lang}/${f.id}.mp3`, import.meta.url)));
writeFileSync(alvo, JSON.stringify({ v, ids: tem.map((f) => f.id).join(" ") }) + "\n");
console.log(`${tem.length} de ${falas.length} falas gravadas`);
