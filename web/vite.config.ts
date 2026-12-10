import { defineConfig, loadEnv, type Plugin } from "vite";

/**
 * Content-Security-Policy do site. O GitHub Pages não permite cabeçalhos HTTP próprios,
 * então a política vai numa <meta> gerada no build com o endereço do servidor do app.
 */
function csp(apiBase: string, test: boolean): string {
  const api = apiBase ? new URL(apiBase).origin : "";
  const local = test ? " http://127.0.0.1:* http://localhost:*" : "";
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self' blob: data:",
    `connect-src 'self' ${api} https://huggingface.co https://*.huggingface.co https://*.hf.co${local}`.replace(/\s+/g, " "),
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
}

function cspPlugin(apiBase: string, test: boolean): Plugin {
  return {
    name: "fc-csp",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        // No modo de desenvolvimento o Vite injeta scripts próprios; a política vale só no build.
        if (ctx.server) return html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
        return html.replace("__CSP__", csp(apiBase, test));
      },
    },
  };
}

/**
 * O onnxruntime-web traz um caminho reserva para o .wasm que faria o Vite copiar 27 MB a mais.
 * O app sempre define wasmPaths (arquivos em public/ort), então esse reserva nunca é usado.
 */
function ortNoDuplicateWasm(): Plugin {
  const re = /new URL\(\s*"(ort-wasm-simd-threaded[a-z.]*\.wasm)"\s*,\s*import\.meta\.url\s*\)\.href/g;
  return {
    name: "fc-ort-no-duplicate-wasm",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("onnxruntime-web") || !re.test(code)) return null;
      re.lastIndex = 0;
      return { code: code.replace(re, '"./ort/$1"'), map: null };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiBase = env.VITE_API_BASE ?? "";
  if (mode === "production" && !apiBase) throw new Error("Defina VITE_API_BASE (endereço do servidor) no arquivo .env.production");
  return {
    base: "./",
    plugins: [cspPlugin(apiBase, env.VITE_TEST === "1"), ortNoDuplicateWasm()],
    worker: { format: "es", plugins: () => [ortNoDuplicateWasm()] },
    build: {
      outDir: "../docs",
      emptyOutDir: true,
      // Safari/iOS 14 ou mais novo: o esbuild reescreve sintaxe nova para versões antigas.
      target: ["es2020", "safari14", "chrome90", "firefox90"],
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
    },
  };
});
