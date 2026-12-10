// Copia os binários do onnxruntime-web para public/ort, para o reconhecedor de fonemas
// não depender de CDN externo (o site serve os próprios arquivos).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// O pacote não exporta package.json; a entrada "." fica dentro de dist/.
const dist = path.dirname(require.resolve("onnxruntime-web"));
const out = path.resolve("public/ort");
fs.mkdirSync(out, { recursive: true });
for (const f of [
  "ort-wasm-simd-threaded.asyncify.mjs",
  "ort-wasm-simd-threaded.asyncify.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
]) {
  const src = path.join(dist, f);
  const dst = path.join(out, f);
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst);
}
console.log("onnxruntime-web copiado para public/ort");
