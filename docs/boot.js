/* Fala Canadá – aviso de carregamento.
   Script clássico, carregado antes do app: se o app não abrir (navegador antigo ou erro),
   mostra uma mensagem em vez de deixar a tela vazia e sem botões. */
(function () {
  var shown = false;
  function show(detail) {
    if (shown) return;
    var app = document.getElementById("app");
    if (!app || app.children.length) return;
    shown = true;
    var box = document.createElement("section");
    box.className = "panel";
    var h = document.createElement("h2");
    h.textContent = "O app não carregou neste navegador";
    var p = document.createElement("p");
    p.className = "lede";
    p.textContent = "No Brave, toque no ícone do leão e desligue os Escudos (Shields) para este site. Se não resolver, atualize o iPhone (Ajustes → Geral → Atualização de Software) ou abra o link no Safari. Depois toque em Recarregar.";
    var d = document.createElement("p");
    d.className = "src";
    d.textContent = "Detalhe para suporte: " + (detail || "tempo esgotado") + " · " + navigator.userAgent;
    var b = document.createElement("button");
    b.className = "btn";
    b.textContent = "Recarregar";
    b.onclick = function () { location.reload(); };
    box.appendChild(h); box.appendChild(p); box.appendChild(b); box.appendChild(d);
    app.appendChild(box);
  }
  window.addEventListener("error", function (e) {
    setTimeout(function () { show(e && e.message ? String(e.message).slice(0, 160) : "erro"); }, 300);
  });
  window.addEventListener("unhandledrejection", function (e) {
    setTimeout(function () { show(e && e.reason ? String(e.reason.message || e.reason).slice(0, 160) : "erro"); }, 300);
  });
  window.addEventListener("load", function () { setTimeout(function () { show(""); }, 6000); });
})();
