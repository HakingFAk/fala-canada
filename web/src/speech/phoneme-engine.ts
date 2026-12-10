/**
 * Motor do reconhecedor de fonemas (wav2vec2 + CTC). Roda num Web Worker de módulo; se o
 * navegador não permitir workers, o mesmo motor roda na página por uma "porta" local.
 * Não existe transcrição: a saída são os fonemas (IPA) que a pessoa produziu.
 */
type Lib = typeof import("@huggingface/transformers");

interface Port {
  onmessage: ((e: { data: EngineRequest }) => void) | null;
  postMessage(msg: EngineResponse): void;
}

export type EngineRequest =
  | { type: "init"; ortBase: string }
  | { type: "load"; id: number; base: string; model: string; local: Record<string, Blob> | null }
  | { type: "infer"; id: number; samples: Float32Array };

export type EngineResponse =
  | { type: "progress"; l: number; t: number }
  | { type: "ready"; id: number }
  | { type: "result"; id: number; ipa: string }
  | { type: "error"; id?: number; message: string };

const hostOf = (u: unknown): string => {
  try {
    return new URL(String(u)).host;
  } catch {
    return String(u);
  }
};

/** Rede com 3 tentativas; o erro diz qual site falhou (a tela de diagnóstico usa isso). */
async function net(u: RequestInfo | URL, o?: RequestInit): Promise<Response> {
  for (let a = 0; a < 3; a++) {
    try {
      return await fetch(u, o);
    } catch {
      if (a < 2) await new Promise((r) => setTimeout(r, 900 * (a + 1)));
    }
  }
  throw new Error("NET " + hostOf(u instanceof Request ? u.url : u));
}

export function phonemeEngine(port: Port, loadLib: () => Promise<Lib>, initialOrtBase?: string): void {
  let lib: Lib | null = null;
  let ortBase = initialOrtBase ?? "";
  let proc: ((x: Float32Array) => Promise<unknown>) | null = null;
  let model: ((x: unknown) => Promise<{ logits: { dims: number[]; data: Float32Array } }>) | null = null;
  let id2: Record<number, string> = {};

  port.onmessage = async (e) => {
    const m = e.data;
    const id = "id" in m ? m.id : undefined;
    try {
      if (m.type === "init") {
        ortBase = m.ortBase;
        return;
      }
      if (m.type === "load") {
        if (!model) {
          if (!lib) {
            try {
              lib = await loadLib();
            } catch {
              throw new Error("NET " + location.host);
            }
          }
          const { AutoProcessor, AutoModelForCTC, env } = lib;
          env.allowLocalModels = false;
          env.remoteHost = m.base + "/";
          // binários do onnxruntime servidos pelo próprio site, importados direto (sem blob)
          env.useWasmCache = false;
          const onnx = env.backends.onnx as { wasm?: { wasmPaths?: unknown } };
          if (onnx.wasm && ortBase) {
            const ua = navigator.userAgent;
            const oldSafari = /Safari/.test(ua) && !/Chrome|Chromium|Android|Edg/.test(ua) && !("gpu" in navigator);
            const v = oldSafari ? "" : ".asyncify";
            onnx.wasm.wasmPaths = { mjs: `${ortBase}ort-wasm-simd-threaded${v}.mjs`, wasm: `${ortBase}ort-wasm-simd-threaded${v}.wasm` };
          }
          // arquivos do modelo carregados manualmente pelo usuário (sem internet para o Hugging Face)
          const local = m.local ?? {};
          const localFor = (u: unknown) => {
            const s = String((u as { url?: string })?.url ?? u).split("?")[0] ?? "";
            return Object.keys(local).find((n) => s.endsWith("/resolve/main/" + n));
          };
          (env as { fetch?: typeof fetch }).fetch = async (u: RequestInfo | URL, o?: RequestInit) => {
            const k = localFor(u);
            const blob = k ? local[k] : undefined;
            if (blob) {
              return new Response(blob, {
                status: 200,
                headers: { "content-length": String(blob.size), "content-type": "application/octet-stream" },
              });
            }
            return net(u, o);
          };
          const vu = `${m.base}/${m.model}/resolve/main/vocab.json`;
          const vr = local["vocab.json"] ? new Response(local["vocab.json"]) : await net(vu);
          if (!vr.ok) throw new Error(`HTTP ${vr.status} ${hostOf(vu)}`);
          const vocab = (await vr.json()) as Record<string, number>;
          id2 = Object.fromEntries(Object.entries(vocab).map(([k, v]) => [v, k]));
          const files: Record<string, [number, number]> = {};
          const prog = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
            if (p.status === "progress" && p.file) {
              files[p.file] = [p.loaded ?? 0, p.total ?? 0];
              let l = 0;
              let t = 0;
              for (const [a, b] of Object.values(files)) {
                l += a;
                t += b;
              }
              port.postMessage({ type: "progress", l, t });
            }
          };
          proc = (await AutoProcessor.from_pretrained(m.model, { progress_callback: prog } as never)) as never;
          model = (await AutoModelForCTC.from_pretrained(m.model, {
            dtype: "q4",
            device: "wasm",
            progress_callback: prog,
          } as never)) as never;
        }
        port.postMessage({ type: "ready", id: m.id });
        return;
      }
      if (m.type === "infer") {
        if (!proc || !model) throw new Error("Reconhecedor não carregado.");
        const inputs = await proc(m.samples);
        const { logits } = await model(inputs);
        const [, T = 0, V = 0] = logits.dims;
        const d = logits.data;
        let prev = -1;
        const out: string[] = [];
        for (let t = 0; t < T; t++) {
          let bi = 0;
          let bv = -1e9;
          for (let v = 0; v < V; v++) {
            const x = d[t * V + v] ?? -1e9;
            if (x > bv) {
              bv = x;
              bi = v;
            }
          }
          if (bi !== prev) {
            const tok = id2[bi];
            if (tok && !/^<.*>$/.test(tok) && tok !== "|") out.push(tok);
          }
          prev = bi;
        }
        port.postMessage({ type: "result", id: m.id, ipa: out.join(" ") });
      }
    } catch (err) {
      port.postMessage({ type: "error", ...(id !== undefined ? { id } : {}), message: String((err as Error)?.message ?? err) });
    }
  };
}
