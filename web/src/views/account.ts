/**
 * Acesso à tutora (convite) e painel do dono do app.
 * Nenhuma chave de API aparece aqui: a chave da Claude fica só no servidor.
 */
import {
  ApiError,
  adminCreate,
  adminList,
  adminSetRevoked,
  adminUnlocked,
  hasSession,
  lockAdmin,
  login,
  logout,
  me,
  serverConfigured,
  session,
  setAdminPassword,
  type InviteInfo,
} from "../api/client";
import { $, esc, usd } from "../core/html";

const errText = (e: unknown): string => (e instanceof ApiError ? e.message : "Algo deu errado. Tente de novo.");

export function accountPanelHTML(): string {
  if (!serverConfigured()) {
    return `<section class="panel"><h2>Acesso à tutora</h2><p class="note warn">O servidor do app ainda não foi configurado. Avise o dono do app.</p></section>`;
  }
  const s = session();
  if (s) {
    return `<section class="panel" id="acct"><h2>Acesso à tutora</h2>
      <p class="note good">✓ Conectado${s.label ? ` como <b>${esc(s.label)}</b>` : ""}. A tutora de IA está liberada.</p>
      <p class="src" id="acctuse">Uso de hoje: ${usd(s.usedTodayUsd)} de ${usd(s.dailyUsd)}.</p>
      <div class="row"><button class="btn ghost" id="acctout">Sair deste aparelho</button></div>
      <p class="src">Sua conversa vai para o servidor do app só para a tutora responder; o servidor não guarda o que você escreve ou fala. Seu progresso fica só neste aparelho.</p></section>`;
  }
  return `<section class="panel" id="acct"><h2>Acesso à tutora</h2>
    <p class="lede">Digite o <b>código de convite</b> que você recebeu do dono do app (ex.: ABCD-EFGH-JKLM-NPQR). Sem convite, você ainda pode usar as lições, as vídeo-aulas e a revisão.</p>
    <form class="row" id="acctform" style="align-items:flex-end" autocomplete="off">
      <label class="f grow" for="acctcode">Código de convite<input id="acctcode" inputmode="text" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="XXXX-XXXX-XXXX-XXXX" required></label>
      <button class="btn primary" type="submit">Entrar</button></form>
    <div id="acctmsg" aria-live="polite"></div></section>`;
}

export function bindAccountPanel(rerender: () => void): void {
  const form = $<HTMLFormElement>("#acctform");
  if (form) {
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const input = $<HTMLInputElement>("#acctcode");
      const msg = $("#acctmsg");
      const btn = form.querySelector<HTMLButtonElement>("button");
      if (!input || !msg || !btn) return;
      btn.disabled = true;
      msg.innerHTML = `<p class="note">Conferindo o convite…</p>`;
      try {
        await login(input.value);
        input.value = "";
        rerender();
      } catch (e) {
        msg.innerHTML = `<p class="note bad">${esc(errText(e))}</p>`;
        btn.disabled = false;
      }
    };
  }
  const out = $<HTMLButtonElement>("#acctout");
  if (out) {
    out.onclick = () => {
      logout();
      rerender();
    };
    me()
      .then((m) => {
        const el = $("#acctuse");
        if (el) el.textContent = `Uso de hoje: ${usd(m.usedTodayUsd)} de ${usd(m.dailyUsd)}.`;
      })
      .catch((e) => {
        if (!hasSession()) rerender();
        else if (e instanceof ApiError && e.code === "network") {
          const el = $("#acctuse");
          if (el) el.textContent = "Sem conexão com o servidor agora.";
        }
      });
  }
}

/* ---------------- painel do dono ---------------- */

function inviteRow(i: InviteInfo): string {
  return `<tr><td>${esc(i.label)}${i.revoked ? ' <span class="chip no">desativado</span>' : ""}</td>
    <td>${usd(i.usedTodayUsd)} / ${usd(i.dailyUsd)}</td>
    <td><button class="btn ghost" data-inv="${esc(i.id)}" data-rev="${i.revoked ? "0" : "1"}">${i.revoked ? "Reativar" : "Desativar"}</button></td></tr>`;
}

export function ownerPanelHTML(): string {
  if (!serverConfigured()) return "";
  return `<section class="panel"><details id="owner" ${adminUnlocked() ? "open" : ""}><summary><h2 style="display:inline">Painel do dono do app</h2></summary>
    <p class="lede">Crie convites para as pessoas que vão estudar e defina quanto cada uma pode gastar por dia da sua chave. A senha é a ADMIN_PASSWORD que você definiu na Cloudflare; ela fica só na memória desta aba.</p>
    <div id="ownerbox">${adminUnlocked() ? "" : ownerLoginHTML()}</div></details></section>`;
}

const ownerLoginHTML = () => `<form class="row" id="ownerform" style="align-items:flex-end" autocomplete="off">
  <label class="f grow" for="ownerpw">Senha do dono<input type="password" id="ownerpw" autocomplete="current-password" required minlength="10"></label>
  <button class="btn" type="submit">Abrir painel</button></form><div id="ownermsg" aria-live="polite"></div>`;

async function drawOwner(): Promise<void> {
  const box = $("#ownerbox");
  if (!box) return;
  box.innerHTML = `<p class="note">Carregando…</p>`;
  try {
    const d = await adminList();
    box.innerHTML = `<p class="src">Gasto total do app hoje: <b>${usd(d.globalTodayUsd)}</b> de ${usd(d.globalDailyUsd)} (teto diário).</p>
      <form class="row" id="invform" style="align-items:flex-end" autocomplete="off">
        <label class="f grow" for="invlabel">Nome da pessoa<input id="invlabel" maxlength="60" required placeholder="Ex.: Maria"></label>
        <label class="f" for="invusd">Limite por dia (US$)<input id="invusd" type="number" min="0.05" max="20" step="0.05" value="0.50" required></label>
        <button class="btn primary" type="submit">Criar convite</button></form>
      <div id="invnew" aria-live="polite"></div>
      ${d.invites.length ? `<div class="tbl"><table><thead><tr><th>Pessoa</th><th>Uso hoje</th><th></th></tr></thead><tbody>${d.invites.map(inviteRow).join("")}</tbody></table></div>` : `<p class="src">Nenhum convite ainda. Crie o primeiro para você mesmo.</p>`}
      <div class="row"><button class="btn ghost" id="ownerlock">Fechar painel</button></div>`;
    const f = $<HTMLFormElement>("#invform");
    if (f) {
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const label = $<HTMLInputElement>("#invlabel")?.value ?? "";
        const daily = Number($<HTMLInputElement>("#invusd")?.value ?? "0.5");
        const out = $("#invnew");
        try {
          const r = await adminCreate(label, daily);
          await drawOwner();
          const o = $("#invnew");
          if (o) {
            o.innerHTML = `<div class="note good">Convite para <b>${esc(r.invite.label)}</b>: <code class="ipa" style="font-size:1.05rem">${esc(r.code)}</code><br>Copie agora e envie para a pessoa: por segurança, o código não aparece de novo. <button class="btn ghost" id="invcopy">Copiar</button></div>`;
            const c = $<HTMLButtonElement>("#invcopy");
            if (c) c.onclick = () => navigator.clipboard?.writeText(r.code).then(() => (c.textContent = "Copiado"));
          }
        } catch (e) {
          if (out) out.innerHTML = `<p class="note bad">${esc(errText(e))}</p>`;
        }
      };
    }
    box.querySelectorAll<HTMLButtonElement>("[data-inv]").forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await adminSetRevoked(b.dataset.inv ?? "", b.dataset.rev === "1");
          await drawOwner();
        } catch (e) {
          b.disabled = false;
          b.insertAdjacentHTML("afterend", ` <span class="src">${esc(errText(e))}</span>`);
        }
      };
    });
    const lock = $<HTMLButtonElement>("#ownerlock");
    if (lock) {
      lock.onclick = () => {
        lockAdmin();
        box.innerHTML = ownerLoginHTML();
        bindOwnerLogin();
      };
    }
  } catch (e) {
    box.innerHTML = ownerLoginHTML();
    bindOwnerLogin();
    const m = $("#ownermsg");
    if (m) m.innerHTML = `<p class="note bad">${esc(errText(e))}</p>`;
  }
}

function bindOwnerLogin(): void {
  const f = $<HTMLFormElement>("#ownerform");
  if (!f) return;
  f.onsubmit = (ev) => {
    ev.preventDefault();
    const pw = $<HTMLInputElement>("#ownerpw");
    if (!pw) return;
    setAdminPassword(pw.value);
    pw.value = "";
    void drawOwner();
  };
}

export function bindOwnerPanel(): void {
  if (!$("#owner")) return;
  if (adminUnlocked()) void drawOwner();
  else bindOwnerLogin();
}
