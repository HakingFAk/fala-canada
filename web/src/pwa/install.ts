/**
 * Instalação do app no celular (PWA): botão "Baixar o app" usa o pedido de instalação do
 * navegador (Android, Chrome/Edge no computador); no iPhone mostra o passo a passo do Safari.
 */
import { $, esc } from "../core/html";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

export const isStandalone = (): boolean =>
  matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

const ua = navigator.userAgent;
const isIOS = (): boolean => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = (): boolean => /Android/.test(ua);
const isSamsung = (): boolean => /SamsungBrowser/.test(ua);

export function initPwa(): void {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
  const secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if ("serviceWorker" in navigator && secure) {
    // O service worker guarda o app no aparelho: abre rápido e as lições funcionam sem internet.
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
      /* sem service worker o app funciona normalmente, só não fica disponível offline */
    });
  }
}

function steps(): string {
  if (isIOS()) {
    return `<ol class="tips"><li>Abra este site no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>`;
  }
  if (isSamsung()) {
    return `<ol class="tips"><li>Toque no menu <b>≡</b> do Samsung Internet.</li><li>Escolha <b>Adicionar página a</b> → <b>Tela inicial</b>.</li></ol>`;
  }
  if (isAndroid()) {
    return `<ol class="tips"><li>Toque no menu <b>⋮</b> do Chrome.</li><li>Escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</li></ol>`;
  }
  return `<ol class="tips"><li>No Chrome ou no Edge, clique no ícone de instalar na barra de endereço (um monitor com seta) ou no menu → <b>Instalar Fala Canadá</b>.</li></ol>`;
}

export function installPanelHTML(): string {
  const done = installed || isStandalone();
  return `<section class="panel" id="pwa"><h2>Baixar o app no celular</h2>
    <p class="lede">Instale o Fala Canadá na tela inicial: ele abre em tela cheia como um aplicativo, carrega mais rápido e as lições e vídeo-aulas funcionam mesmo sem internet (a tutora de IA precisa de conexão).</p>
    <div id="pwabox">${pwaBox(done)}</div>
    <div class="row" style="margin-top:10px"><button class="btn ghost" id="mshare">Compartilhar o link do app</button><span class="src" id="mshst" aria-live="polite"></span></div>
  </section>`;
}

function pwaBox(done: boolean): string {
  if (done) return `<p class="note good">✓ O app já está instalado neste aparelho.</p>`;
  if (deferred) {
    return `<div class="row"><button class="btn primary" id="pwainstall">Baixar o app</button><span class="src">Gratuito · cerca de 1 MB</span></div>`;
  }
  return `<button class="btn primary" id="pwainstall">Baixar o app</button><div id="pwasteps" hidden>${steps()}</div>`;
}

export function bindInstall(): void {
  const redraw = () => {
    const box = $("#pwabox");
    if (!box) {
      listeners.delete(redraw);
      return;
    }
    box.innerHTML = pwaBox(installed || isStandalone());
    wire();
  };
  const wire = () => {
    const b = $<HTMLButtonElement>("#pwainstall");
    if (!b) return;
    b.onclick = async () => {
      if (deferred) {
        const ev = deferred;
        deferred = null;
        await ev.prompt();
        const { outcome } = await ev.userChoice;
        if (outcome === "accepted") installed = true;
        redraw();
        return;
      }
      const st = $("#pwasteps");
      if (st) st.hidden = false;
      b.textContent = "Como instalar:";
      b.disabled = true;
    };
  };
  listeners.add(redraw);
  wire();

  const share = $<HTMLButtonElement>("#mshare");
  if (share) {
    share.onclick = async () => {
      const st = $("#mshst");
      const url = location.href.split("#")[0] ?? location.href;
      const data = { title: "Fala Canadá", text: "Estude inglês e francês para o Canadá com a tutora Clara.", url };
      try {
        if (navigator.share) {
          await navigator.share(data);
          return;
        }
        await navigator.clipboard.writeText(url);
        if (st) st.textContent = "Link copiado.";
      } catch (e) {
        if ((e as Error)?.name !== "AbortError" && st) st.innerHTML = `Copie este link: ${esc(url)}`;
      }
    };
  }
}
