/* RMD Empresas — testes e liberações dos aplicativos que funcionam no aparelho (04/12/2026, pedido do Rinaldo:
   "o modo teste, para a pessoa testar por um tempo, e ele fica bloqueado... e também liberar").
   Começa pelo RMD Orça-Vidros. Cada cliente recebe um link com o código dele; o aplicativo confere o código
   no banco da nuvem toda vez que abre. Teste vencido ou bloqueado = o aplicativo fica parado (os orçamentos
   continuam guardados no aparelho do cliente) até você liberar aqui.
   Usa a mesma entrada do RMD Empresas (e-mail e senha da Área RMD). Funções do banco: rmd_licenca_criar,
   rmd_licencas_lista, rmd_licenca_mudar (só conta RMD) e rmd_licenca_ver (o aplicativo). */
(function () {
  "use strict";
  var APPS = {
    orcavidros: { nome: "RMD Orça-Vidros", url: "https://rmd-estudo.github.io/estudo-estatistico/orca-vidros/", para: "orçamento de vidros com desenho de cada peça" }
  };
  var st = { lista: null, erro: null };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function logado() { return !!(window.RmdLinks && window.RmdLinks.logado()); }
  function rpc(n, a) { return window.RmdLinks.rpc(n, a); }
  function dataBr(iso) { if (!iso) return ""; var d = new Date(iso); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(); }
  function dataHora(iso) { if (!iso) return ""; var d = new Date(iso); return dataBr(iso) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function faltam(iso) { var ms = new Date(iso).getTime() - Date.now(); if (ms <= 0) return "0"; var d = Math.floor(ms / 86400000); return d >= 1 ? d + (d === 1 ? " dia" : " dias") : Math.ceil(ms / 3600000) + " h"; }
  function link(l) { return (APPS[l.sistema] || APPS.orcavidros).url + "?lic=" + l.codigo; }
  function situacao(l) {
    if (l.situacao === "bloqueado") return ["ruim", "🚫 Bloqueado"];
    var vencido = l.ate && new Date(l.ate).getTime() <= Date.now();
    if (l.situacao === "teste") return vencido ? ["parado", "⏹️ Teste encerrado"] : ["meio", "🧪 Testando"];
    return vencido ? ["parado", "⏹️ Liberação vencida"] : ["bom", "✅ Liberado"];
  }
  function mensagem(l) {
    var app = APPS[l.sistema] || APPS.orcavidros, nome = l.cliente || "";
    var prazo = l.situacao === "teste" ? "Seu teste grátis vale até " + dataBr(l.ate) + "." : (l.ate ? "Liberado até " + dataBr(l.ate) + "." : "Liberado.");
    return "Olá" + (nome ? ", " + nome : "") + "! Aqui está o seu acesso ao " + app.nome + " (" + app.para + ").\n\n" + prazo + "\n\n" +
      "Abra pelo link: " + link(l) + "\n\n" +
      "Para ficar com o ícone no celular: abra no Chrome, toque nos 3 pontinhos ⋮ e em \"Instalar app\".\n" +
      (l.sistema === "orcavidros" ? "No computador: abra o link no Edge ou no Chrome e clique em \"Instalar\" (passo a passo: https://rmd-estudo.github.io/estudo-estatistico/orca-vidros/instalar.html).\n\n" +
        "Primeiro acesso: o dono da empresa digita o nome dele e depois cadastra a equipe em Ajustes (" + (l.acessos || 1) + (l.acessos > 1 ? " pessoas" : " pessoa") + " no total). Cada pessoa entra com o código " + l.codigo + ", o próprio nome e a senha.\n" : "") +
      "\nQualquer dúvida, é só chamar. RMD Tecnologia";
  }
  function enviar(l) {
    var txt = mensagem(l), tel = String(l.fone || "").replace(/\D/g, "");
    if (tel && tel.length >= 10) { window.open("https://wa.me/" + (tel.length <= 11 ? "55" + tel : tel) + "?text=" + encodeURIComponent(txt), "_blank", "noopener"); return; }
    if (navigator.share) { navigator.share({ text: txt }).catch(function () { /* cancelou */ }); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
  }

  async function carregar() {
    if (!logado()) { st.lista = null; desenhar(); return; }
    try { st.lista = await rpc("rmd_licencas_lista", { p_sistema: null }); st.erro = null; }
    catch (e) { st.erro = e.codigo === "SEM_LOGIN" ? null : (/Could not find|PGRST202/i.test(e.message) ? "As licenças ainda não estão no banco da nuvem." : e.message); st.lista = null; }
    desenhar();
  }
  function cartao(l) {
    var s = situacao(l), app = APPS[l.sistema] || { nome: l.sistema };
    var prazo = l.ate ? (new Date(l.ate).getTime() > Date.now() ? "vale até " + dataHora(l.ate) + " (faltam " + faltam(l.ate) + ")" : "venceu em " + dataHora(l.ate)) : "sem prazo";
    var uso = l.ultimo_uso ? "📱 Abriu " + l.usos + (l.usos === 1 ? " vez" : " vezes") + " · última em " + dataHora(l.ultimo_uso) : "📱 Ainda não abriu";
    return '<div class="lic-card ' + s[0] + '"><div class="lic-top"><b>' + esc(l.cliente || "Cliente sem nome") + '</b><span class="selo ' + s[0] + '">' + s[1] + '</span></div>' +
      '<div class="lic-info">' + esc(app.nome) + ' · código <b>' + esc(l.codigo) + '</b>' + (l.fone ? ' · ' + esc(l.fone) : '') + '</div>' +
      '<div class="lic-info">' + esc(prazo) + (l.motivo ? ' · ' + esc(l.motivo) : '') + '</div><div class="lic-info">' + uso + '</div>' +
      '<div class="lic-info">👥 <b>' + (l.usados || 0) + ' de ' + (l.acessos || 1) + '</b> acesso(s) em uso' + ((l.equipe || []).length ? ' · ' + esc((l.equipe || []).join(", ")) : ' · ninguém entrou ainda') + '</div>' +
      '<div class="acoes-rel" style="margin-top:8px">' +
      '<button type="button" class="bt" data-lic="enviar" data-cod="' + esc(l.codigo) + '">📲 Mandar o link</button>' +
      (l.situacao === "teste" ? '<button type="button" class="bt" data-lic="mais7" data-cod="' + esc(l.codigo) + '">+7 dias de teste</button>' : '') +
      (l.situacao !== "liberado" || (l.ate && new Date(l.ate).getTime() <= Date.now()) ? '<button type="button" class="bt forte" data-lic="liberar" data-cod="' + esc(l.codigo) + '">✅ Liberar (pagou)</button>' : '<button type="button" class="bt" data-lic="liberar" data-cod="' + esc(l.codigo) + '">Mudar o prazo</button>') +
      '<button type="button" class="bt" data-lic="acessos" data-cod="' + esc(l.codigo) + '">👥 Acessos (' + (l.acessos || 1) + ')</button>' +
      (l.situacao === "bloqueado" ? '' : '<button type="button" class="bt" data-lic="bloquear" data-cod="' + esc(l.codigo) + '">🚫 Bloquear</button>') +
      '</div></div>';
  }
  function desenhar() {
    var el = $("#licencas"); if (!el) return;
    if (!logado()) { el.innerHTML = '<p class="sub">Entre no relatório de acessos (logo acima) para criar testes e liberar os aplicativos.</p>'; return; }
    var opts = Object.keys(APPS).map(function (k) { return '<option value="' + k + '">' + esc(APPS[k].nome) + '</option>'; }).join("");
    var h = '<form id="fLic" class="lic-form-novo">' +
      '<div class="lic-linha"><label>Aplicativo<select id="licApp">' + opts + '</select></label><label>Cliente<input id="licCliente" required maxlength="80" placeholder="Nome da vidraçaria ou do vidraceiro"></label></div>' +
      '<div class="lic-linha"><label>WhatsApp do cliente<input id="licFone" inputmode="tel" maxlength="20" placeholder="(79) 99999-9999"></label>' +
      '<label>Pessoas (acessos)<input id="licAcessos" type="number" min="1" max="500" value="1" inputmode="numeric"></label><label>Acesso<select id="licTipo"><option value="teste:7" selected>Teste grátis · 7 dias</option><option value="teste:3">Teste grátis · 3 dias</option><option value="teste:15">Teste grátis · 15 dias</option><option value="teste:30">Teste grátis · 30 dias</option>' +
      '<option value="liberado:31">Liberado (pagou) · 1 mês</option><option value="liberado:366">Liberado (pagou) · 1 ano</option><option value="liberado:">Liberado sem prazo (comprou)</option></select></label></div>' +
      '<button class="bt forte" type="submit">➕ Criar o acesso e mandar pelo WhatsApp</button><p class="erro" id="licErro" role="alert"></p></form>';
    if (st.erro) h += '<div class="resumo ruim">' + esc(st.erro) + '</div>';
    if (!st.lista) h += st.erro ? "" : '<p class="sub">Carregando…</p>';
    else if (!st.lista.length) h += '<p class="sub">Nenhum teste criado ainda.</p>';
    else {
      var n = { testando: 0, vencidos: 0, liberados: 0 };
      st.lista.forEach(function (l) { var s = situacao(l)[1]; if (/Testando/.test(s)) n.testando++; else if (/Liberado/.test(s)) n.liberados++; else if (/encerrado|vencida/.test(s)) n.vencidos++; });
      h += '<p class="sub" style="margin:12px 0 8px"><b>' + n.testando + '</b> testando · <b>' + n.vencidos + '</b> com teste encerrado · <b>' + n.liberados + '</b> liberados</p>' + st.lista.map(cartao).join("");
    }
    el.innerHTML = h;
  }

  document.addEventListener("submit", async function (ev) {
    if (ev.target.id !== "fLic") return;
    ev.preventDefault();
    var b = ev.target.querySelector("button"), er = $("#licErro"); er.textContent = ""; b.disabled = true;
    var tp = $("#licTipo").value.split(":");
    try {
      var r = await rpc("rmd_licenca_criar", { p_sistema: $("#licApp").value, p_cliente: $("#licCliente").value, p_fone: $("#licFone").value, p_dias: tp[1] ? Number(tp[1]) : null, p_situacao: tp[0] });
      var nAc = Math.max(1, Math.min(500, parseInt($("#licAcessos").value, 10) || 1));
      if (nAc > 1) await rpc("rmd_licenca_mudar", { p_codigo: r.codigo, d: { acessos: nAc } });
      var l = { codigo: r.codigo, sistema: $("#licApp").value, cliente: $("#licCliente").value.trim(), fone: $("#licFone").value, situacao: r.situacao, ate: r.ate, acessos: nAc };
      enviar(l);
      await carregar();
    } catch (e) { er.textContent = e.message; b.disabled = false; }
  });
  document.addEventListener("click", async function (ev) {
    var bt = ev.target.closest && ev.target.closest("[data-lic]"); if (!bt) return;
    var l = (st.lista || []).filter(function (x) { return x.codigo === bt.dataset.cod; })[0]; if (!l) return;
    var acao = bt.dataset.lic, d = null;
    if (acao === "enviar") { enviar(l); return; }
    if (acao === "mais7") { if (!confirm("Dar mais 7 dias de teste para " + (l.cliente || "este cliente") + "?")) return; d = { situacao: "teste", mais_dias: 7 }; }
    if (acao === "liberar") {
      var esc1 = prompt("Liberar " + (l.cliente || "este cliente") + " por quanto tempo?\n1 = 1 mês\n2 = 1 ano\n3 = sem prazo (comprou)", "1");
      if (esc1 === null) return;
      d = { situacao: "liberado", dias: esc1.trim() === "3" ? null : (esc1.trim() === "2" ? 366 : 31) };
    }
    if (acao === "acessos") {
      var q = prompt("Quantas pessoas da empresa " + (l.cliente || "") + " podem usar o " + (APPS[l.sistema] || APPS.orcavidros).nome + "?\n(celulares e computadores, cada pessoa com o próprio nome)\nHoje: " + (l.acessos || 1) + " · em uso: " + (l.usados || 0), String(l.acessos || 1));
      if (q === null) return;
      var nq = parseInt(q, 10); if (!(nq >= 1 && nq <= 500)) { alert("Digite um número de 1 a 500."); return; }
      if (nq < (l.usados || 0) && !confirm("A empresa tem " + l.usados + " pessoas ativas. Com " + nq + ", as últimas cadastradas ficam sem entrar até o dono desativar alguém. Confirmar?")) return;
      d = { acessos: nq };
    }
    if (acao === "bloquear") {
      var m = prompt("Bloquear " + (l.cliente || "este cliente") + "? O aplicativo para de abrir até você liberar (os orçamentos dele continuam guardados no aparelho). Motivo (aparece para ele):", "Pagamento em aberto");
      if (m === null) return;
      d = { situacao: "bloqueado", motivo: m };
    }
    if (!d) return;
    bt.disabled = true;
    try { await rpc("rmd_licenca_mudar", { p_codigo: l.codigo, d: d }); } catch (e) { alert(e.message); bt.disabled = false; return; }
    await carregar();
    if (acao === "liberar" && confirm("Liberado! Mandar uma mensagem avisando " + (l.cliente || "o cliente") + "?")) {
      var tel = String(l.fone || "").replace(/\D/g, ""), txt = "Olá! O seu " + (APPS[l.sistema] || APPS.orcavidros).nome + " está liberado. É só abrir o aplicativo (se estiver aberto, toque em \"Já paguei: conferir de novo\"). Obrigado! RMD Tecnologia";
      window.open("https://wa.me/" + (tel.length >= 10 ? (tel.length <= 11 ? "55" + tel : tel) : "") + "?text=" + encodeURIComponent(txt), "_blank", "noopener");
    }
  });
  // carrega junto com o resto do RMD Empresas e quando a pessoa entra
  window.addEventListener("load", function () { desenhar(); carregar(); });
  setInterval(function () { if (!document.hidden && logado()) carregar(); }, 120000);
  document.addEventListener("rmd-login", carregar);
  window.RmdLicencas = { carregar: carregar };
})();
