/* RMD Empresas (30/11/2026, pedido do Rinaldo): o app dele no celular, com o Vendas RMD dentro
   e o MONITORAMENTO de todas as empresas e sistemas.
   - Sites no ar: conferidos pelo servidor (função rmd-monitor-sites). Sem o servidor, este aparelho confere o que der.
   - Empresas do Pede Sul (coletivo e individuais): números do banco (pedesul_rmd_monitor), só com o login de desenvolvedor.
     Só contagem de páginas abertas e de pedidos; nada de nome, telefone ou valores. */
(function () {
  "use strict";
  var CFG = window.RMD_EMPRESAS_CFG || {};
  var URL_B = String(CFG.SUPABASE_URL || "").replace(/\/$/, "");
  var CHAVE = CFG.CHAVE_PUBLICA || "";
  var CHAVE_SESSAO = "rmdempresas_sessao";

  // mesma lista do servidor (supabase/functions/rmd-monitor-sites/conferir.js), usada se o servidor não responder
  var SITES = [
    { id: "banco", nome: "Banco da nuvem (Supabase)", tipo: "coletivo", url: URL_B + "/auth/v1/health" },
    { id: "pedesul", nome: "Pede Sul (vitrine)", tipo: "coletivo", url: "https://rmd-pedesul.github.io/" },
    { id: "pedesul-rmd", nome: "Pede Sul · Área RMD", tipo: "coletivo", url: "https://rmd-pedesul.github.io/rmd.html" },
    { id: "neurotrilha", nome: "NeuroTrilha", tipo: "coletivo", url: "https://rmd-neurotrilha.github.io/" },
    { id: "audiolab", nome: "RMD AudioLab", tipo: "coletivo", url: "https://rmd-audiolab.github.io/" },
    { id: "vendas", nome: "Vendas RMD / RMD Empresas", tipo: "coletivo", url: "https://rmd-vendas.github.io/" },
    { id: "church-sede", nome: "RMD Church · igreja sede", tipo: "individual", url: "https://rmd-church-sede.onrender.com/api/health" },
    { id: "etabrownie", nome: "Êta Brownie", tipo: "individual", url: "https://rmd-etabrownie.github.io/", loja: "etabrownie" },
    { id: "aterrisse", nome: "Restaurante Aterrisse", tipo: "individual", url: "https://rmd-aterrisse.github.io/", loja: "aterrisse" },
    { id: "conis", nome: "Conis Burger", tipo: "individual", url: "https://rmd-conis.github.io/", loja: "conis-burger" },
    { id: "litoral", nome: "Litoral", tipo: "individual", url: "https://rmd-litoral.github.io/", loja: "litoral" }
  ];
  var ABRIR = { "church-sede": "https://rmd-church-sede.onrender.com/", banco: null };

  var st = { sites: null, sitesEm: null, sitesDoServidor: false, monitor: null, monitorErro: null, carregando: false };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function gravar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
  function hora(d) { return d ? ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) : "--:--"; }
  function haQuanto(iso) {
    if (!iso) return "nunca";
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "agora";
    if (m < 60) return "há " + m + " min";
    var h = Math.round(m / 60);
    if (h < 24) return "há " + h + " h";
    var d = Math.round(h / 24);
    return "há " + d + (d === 1 ? " dia" : " dias");
  }
  function horasDesde(iso) { return iso ? (Date.now() - new Date(iso).getTime()) / 3600000 : Infinity; }
  function maisRecente(l) { return l.filter(Boolean).sort().pop() || null; }

  // ------------------------------------------------------------ sites no ar
  async function conferirSites() {
    try {
      var r = await fetch(URL_B + "/functions/v1/rmd-monitor-sites", { headers: { apikey: CHAVE, Authorization: "Bearer " + CHAVE }, cache: "no-store" });
      if (!r.ok) throw new Error("servidor " + r.status);
      var j = await r.json();
      st.sites = j.sites; st.sitesDoServidor = true;
    } catch (e) {
      st.sitesDoServidor = false;
      st.sites = await Promise.all(SITES.map(async function (s) {
        var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000), ini = Date.now();
        try {
          var resp = await fetch(s.url + (s.id === "banco" ? "" : "?monitor=" + Date.now()), { cache: "no-store", signal: ctl.signal, headers: s.id === "banco" ? { apikey: CHAVE } : {} });
          return Object.assign({}, s, { situacao: resp.ok ? "ok" : "fora", codigo: resp.status, ms: Date.now() - ini, motivo: resp.ok ? "" : "respondeu com erro " + resp.status });
        } catch (x) {
          // o navegador não lê alguns sites (ex.: Render): aí não dá para afirmar
          return Object.assign({}, s, { situacao: "desconhecido", codigo: 0, ms: Date.now() - ini, motivo: "este aparelho não consegue conferir; toque para abrir" });
        } finally { clearTimeout(t); }
      }));
    }
    st.sitesEm = new Date();
    desenhar();
  }

  // ------------------------------------------------------------ login de desenvolvedor (o mesmo da Área RMD do Pede Sul)
  async function auth(caminho, corpo) {
    var resp;
    try { resp = await fetch(URL_B + "/auth/v1/" + caminho, { method: "POST", headers: { apikey: CHAVE, "Content-Type": "application/json", Authorization: "Bearer " + CHAVE }, body: JSON.stringify(corpo) }); }
    catch (e) { throw new Error("Sem conexão com o servidor. Verifique a internet."); }
    var j = await resp.json().catch(function () { return {}; });
    if (!resp.ok) {
      var msg = j.error_description || j.msg || j.message || "Falha na entrada.";
      throw new Error(/invalid login|invalid_grant|credentials/i.test(msg) ? "E-mail ou senha incorretos." : msg);
    }
    var s = { access_token: j.access_token, refresh_token: j.refresh_token, expira_em: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email };
    gravar(CHAVE_SESSAO, s);
    return s;
  }
  async function token() {
    var s = ler(CHAVE_SESSAO);
    if (!s) return null;
    if (s.expira_em - Date.now() < 60000) {
      try { s = await auth("token?grant_type=refresh_token", { refresh_token: s.refresh_token }); } catch (e) { gravar(CHAVE_SESSAO, null); return null; }
    }
    return s.access_token;
  }
  async function rpc(nome, args, jaTentou) {
    var tk = await token();
    if (!tk) throw Object.assign(new Error("Sua entrada venceu. Entre de novo."), { codigo: "SEM_LOGIN" });
    var resp = await fetch(URL_B + "/rest/v1/rpc/" + nome, { method: "POST", headers: { apikey: CHAVE, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
    var j = await resp.json().catch(function () { return {}; });
    if (resp.status === 401 && /JWT|token/i.test(j.message || "")) {
      // entrada vencida ou desfeita: tenta renovar uma vez; se não der, pede o login de novo
      var s = ler(CHAVE_SESSAO);
      if (s && !jaTentou) { s.expira_em = 0; gravar(CHAVE_SESSAO, s); return rpc(nome, args, true); }
      gravar(CHAVE_SESSAO, null);
      throw Object.assign(new Error("Sua entrada venceu. Entre de novo."), { codigo: "SEM_LOGIN" });
    }
    if (!resp.ok) throw Object.assign(new Error(j.hint || j.message || ("Erro " + resp.status)), { codigo: j.message });
    return j;
  }
  async function carregarEmpresas() {
    if (!ler(CHAVE_SESSAO)) { st.monitor = null; desenhar(); return; }
    try {
      st.monitor = await rpc("pedesul_rmd_monitor"); st.monitorErro = null;
      // a lista dos erros em aberto, com o que aconteceu (01/12/2026: "só diz 2 erros, mas não diz o que é")
      try { st.monitor.erros = await rpc("pedesul_rmd_erros", { p_todos: false }); } catch (x) { st.monitor.erros = null; }
      // prazos das lojas e links de proposta enviados (bloqueio automático, 01/12/2026)
      try { var pz = await rpc("pedesul_rmd_prazos"); (st.monitor.lojas || []).forEach(function (l) { l.acesso_ate = pz[l.slug] || null; }); } catch (x) { /* sem prazos ainda */ }
      try { st.links = await rpc("rmd_propostas_lista"); } catch (x) { st.links = null; }
    }
    catch (e) {
      if (e.codigo === "SEM_LOGIN") { st.monitor = null; st.monitorErro = null; st.avisoLogin = e.message; desenhar(); return; }
      st.monitorErro = /Could not find|PGRST202|not find the function/i.test(e.message) ? "O monitoramento ainda não foi colocado no banco da nuvem." : e.message;
    }
    st.monitorEm = new Date();
    desenhar();
  }

  // ------------------------------------------------------------ situação de cada empresa (desenho em monitor-visual.js, o mesmo da Área RMD)
  var V = window.RmdMonitorVisual;
  function enderecoDa(slug) { var x = SITES.filter(function (s) { return s.loja === slug; })[0]; return x ? x.url : null; }
  var NOME_SIT = { ok: ["bom", "No ar"], lento: ["meio", "Lento"], fora: ["ruim", "FORA DO AR"], suspenso: ["ruim", "SUSPENSO"], desconhecido: ["parado", "Não conferido"] };

  // ------------------------------------------------------------ links de proposta enviados pelo Vendas RMD (vencem sozinhos)
  function htmlLinks() {
    if (!st.links) return "";
    var h = '<h3 style="margin:16px 0 6px">🔗 Links enviados aos clientes (' + st.links.length + ')</h3>' +
      '<p class="sub" style="margin:0 0 6px;font-size:13px">Cada envio do Vendas RMD cria um link só daquele cliente. Depois do prazo ele para de abrir sozinho (o cliente vê "este link venceu" e o botão do seu WhatsApp).</p>';
    if (!st.links.length) return h + '<p class="sub">Nenhum link enviado ainda.</p>';
    return h + st.links.map(function (x) {
      var vivo = new Date(x.vence_em).getTime() > Date.now();
      var nomes = (x.itens || []).map(function (i) { return i.nome; }).join(", ");
      return '<div style="border:1px solid var(--linha);border-left:5px solid ' + (vivo ? "var(--bom)" : "var(--parado)") + ';border-radius:12px;padding:10px 12px;margin:0 0 8px;background:var(--sup)">' +
        '<b>' + esc(x.cliente || "Cliente sem nome") + '</b> · <span style="font-size:14px">' + esc(nomes) + '</span>' +
        '<div style="font-size:13px;color:var(--tx2)">Enviado ' + esc(V.dataHoraBr(x.criado_em)) + ' · ' +
        (vivo ? '<b style="color:var(--bom)">vale até ' + esc(V.dataHoraBr(x.vence_em)) + ' (faltam ' + esc(V.faltam(x.vence_em)) + ')</b>' : '<b>venceu ' + esc(V.dataHoraBr(x.vence_em)) + '</b>') + '</div>' +
        '<div style="font-size:13px">' + (x.aberturas ? '👀 O cliente abriu ' + x.aberturas + (x.aberturas === 1 ? ' vez' : ' vezes') + ' · última ' + esc(haQuanto(x.ultima_abertura)) : '👀 Ainda não abriu') + '</div>' +
        '<div class="acoes-rel" style="margin-top:6px"><button type="button" class="bt" data-link="' + esc(x.codigo) + '" data-horas="168">+7 dias</button>' +
        (vivo ? '<button type="button" class="bt" data-link="' + esc(x.codigo) + '" data-horas="0">Encerrar agora</button>' : '') + '</div></div>';
    }).join("");
  }

  // ------------------------------------------------------------ tela
  function htmlSite(s) {
    var n = NOME_SIT[s.situacao] || NOME_SIT.desconhecido;
    var abrir = ABRIR[s.id] !== undefined ? ABRIR[s.id] : s.url;
    return '<li class="site ' + n[0] + '"><span class="ponto" aria-hidden="true"></span><div class="site-txt"><b>' + esc(s.nome) + "</b>" +
      (s.motivo ? '<small>' + esc(s.motivo) + "</small>" : '<small>respondeu em ' + (s.ms / 1000).toFixed(1).replace(".", ",") + " s</small>") + "</div>" +
      '<span class="selo ' + n[0] + '">' + n[1] + "</span>" + (abrir ? '<a class="abrir" href="' + esc(abrir) + '" target="_blank" rel="noopener" aria-label="Abrir ' + esc(s.nome) + '">↗</a>' : "") + "</li>";
  }
  function desenhar() {
    var sites = st.sites || [];
    var probSites = sites.filter(function (s) { return s.situacao === "fora" || s.situacao === "suspenso"; });
    var lojas = (st.monitor && st.monitor.lojas) || [];
    var inicio = st.monitor && st.monitor.inicio_horas;
    var probLojas = lojas.filter(function (l) { var c = V.situacao(l).cor; return l.liberada && (c === "ruim" || c === "atencao"); });
    var semUso = lojas.filter(function (l) { var a = V.avaliacaoTeste(l, inicio); return a && a.bloquear; });
    var func = lojas.filter(function (l) { return V.situacao(l).cor === "bom"; }).length;

    var resumo = !st.sites ? '<div class="resumo parado">Conferindo os sistemas…</div>' :
      (probSites.length || probLojas.length || semUso.length)
        ? '<div class="resumo ruim"><b>⚠️ Atenção:</b> ' + [probSites.length ? probSites.length + " sistema(s) com problema: " + probSites.map(function (s) { return esc(s.nome); }).join(", ") : "",
            probLojas.length ? probLojas.length + " empresa(s) com problema: " + probLojas.map(function (l) { return esc(l.nome); }).join(", ") : "",
            semUso.length ? semUso.length + " teste(s) grátis sem uso: " + semUso.map(function (l) { return esc(l.nome); }).join(", ") : ""].filter(Boolean).join(" · ") + "</div>"
        : '<div class="resumo bom"><b>✅ Tudo no ar.</b> ' + sites.length + " sistemas conferidos" + (st.monitor ? " · " + func + " de " + lojas.length + " empresas do Pede Sul funcionando hoje" : "") + ".</div>";
    $("#resumo").innerHTML = resumo;

    var col = sites.filter(function (s) { return s.tipo === "coletivo"; }), ind = sites.filter(function (s) { return s.tipo !== "coletivo"; });
    $("#sites").innerHTML = !st.sites ? '<p class="sub">Conferindo…</p>' :
      '<h3 class="grupo">Sistemas coletivos <small>(várias empresas ou clientes)</small></h3><ul class="lista-sites">' + col.map(htmlSite).join("") + "</ul>" +
      '<h3 class="grupo">Sistemas individuais <small>(de um cliente só)</small></h3><ul class="lista-sites">' + ind.map(htmlSite).join("") + "</ul>" +
      '<p class="nota">Conferido às ' + hora(st.sitesEm) + (st.sitesDoServidor ? " pelo servidor da RMD." : " por este aparelho (o conferidor do servidor não respondeu).") + "</p>";

    var h, rel;
    if (!ler(CHAVE_SESSAO)) {
      // sem login: a caixa de entrada fica no topo, bem à vista (só é preciso entrar uma vez neste aparelho)
      var emailSalvo = ler("rmdempresas_email") || "";
      rel = '<div class="cx-login"><h3>🔒 Entre uma vez para ver o relatório</h3>' +
        '<p class="sub" style="margin:0">Use o mesmo e-mail e senha da Área RMD do Pede Sul. Depois disso o app fica entrado neste aparelho e mostra tudo sozinho.</p>' +
        '<form id="fLogin" class="login" autocomplete="on"><label>E-mail<input id="lEmail" type="email" autocomplete="username" required value="' + esc(emailSalvo) + '"></label>' +
        '<label>Senha<input id="lSenha" type="password" autocomplete="current-password" required></label>' +
        '<button class="bt forte" type="submit">Entrar e ver o relatório</button><p class="erro" id="lErro" role="alert">' + esc(st.avisoLogin || "") + '</p></form></div>';
      h = '<p class="sub">Aparece depois que você entrar, logo acima.</p>';
    } else {
      rel = (st.monitorErro ? '<div class="resumo ruim">' + esc(st.monitorErro) + "</div>" : "");
      h = "";
      if (st.monitor) {
        rel += V.relatorio(st.monitor) +
          '<div class="acoes-rel"><button type="button" class="bt forte" id="btEnviarRel">📤 Enviar relatório (WhatsApp)</button><button type="button" class="bt" id="btAtualizar2">↻ Atualizar agora</button></div>' +
          '<p class="nota">Conferido às ' + hora(st.monitorEm) + ". " + esc(V.nota(inicio)) + "</p>" +
          V.errosHtml(st.monitor, { botoes: true }) + htmlLinks();
        h += V.vitrine(st.monitor.vitrine);
        h += V.ordenar(lojas, inicio).map(function (l) {
          var end = enderecoDa(l.slug), si = end && (st.sites || []).filter(function (x) { return x.url === end; })[0];
          return V.cartao(l, { inicioHoras: inicio, endereco: end, siteSituacao: si ? (NOME_SIT[si.situacao] || NOME_SIT.desconhecido)[1] : "", botoes: true, erros: st.monitor.erros });
        }).join("");
      } else if (!st.monitorErro) rel += '<p class="sub">Carregando o relatório…</p>';
      h += '<p class="nota">Entrado como ' + esc((ler(CHAVE_SESSAO) || {}).email || "desenvolvedor") + ' · <button class="bt-link" type="button" id="btSair">Sair</button></p>';
    }
    $("#relatorio").innerHTML = rel;
    $("#empresas").innerHTML = h;
  }

  async function enviarRelatorio() {
    if (!st.monitor) return;
    var txt = V.relatorioTexto(st.monitor);
    try { if (navigator.share) { await navigator.share({ title: "Relatório de acessos RMD", text: txt }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(txt); alert("Relatório copiado. Cole no WhatsApp ou onde quiser."); }
    catch (e) { window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener"); }
  }

  document.addEventListener("submit", async function (ev) {
    if (ev.target.id !== "fLogin") return;
    ev.preventDefault();
    var b = ev.target.querySelector("button"); b.disabled = true; $("#lErro").textContent = "";
    var email = $("#lEmail").value.trim().toLowerCase();
    try { await auth("token?grant_type=password", { email: email, password: $("#lSenha").value }); gravar("rmdempresas_email", email); st.avisoLogin = null; desenhar(); carregarEmpresas(); if (window.RmdLicencas) window.RmdLicencas.carregar(); document.dispatchEvent(new Event("rmd-login")); }
    catch (e) { $("#lErro").textContent = e.message; b.disabled = false; }
  });
  document.addEventListener("click", async function (ev) {
    var lk = ev.target.closest && ev.target.closest("[data-link]");
    if (lk) {
      var h = Number(lk.dataset.horas);
      if (!confirm(h ? "Dar mais 7 dias para este link (a contar de agora)?" : "Encerrar este link agora? O cliente não consegue mais abrir.")) return;
      lk.disabled = true;
      try { await rpc("rmd_proposta_prazo", { p_codigo: lk.dataset.link, p_horas: h }); } catch (e) { alert(e.message); lk.disabled = false; return; }
      carregarEmpresas();
      return;
    }
    var ok = ev.target.closest && ev.target.closest("[data-acao='mon-erro-ok']");
    if (ok) {
      if (!confirm("Este erro já foi corrigido? Ele sai da lista. Se acontecer de novo, volta sozinho.")) return;
      ok.disabled = true;
      try { await rpc("pedesul_rmd_erro_resolvido", { p_id: Number(ok.dataset.id), p_resolvido: true }); }
      catch (e) { alert(e.message); ok.disabled = false; return; }
      carregarEmpresas();
      return;
    }
    var bt = ev.target.closest && ev.target.closest("[data-acao^='mon-']");
    if (bt) {
      var bloq = bt.dataset.acao === "mon-bloquear", nome = bt.dataset.nome;
      var motivo = bloq ? prompt("Bloquear " + nome + "? O cardápio, o painel e as outras telas param de funcionar até você desbloquear. Motivo (aparece para a loja):", "Teste grátis encerrado: o sistema não foi usado.") : null;
      if (bloq && motivo === null) return;
      if (!bloq && !confirm("Desbloquear " + nome + "? As telas voltam a funcionar.")) return;
      bt.disabled = true;
      try { await rpc("pedesul_rmd_salvar_loja", { p_slug: bt.dataset.slug, d: bloq ? { liberada: false, motivo: motivo } : { liberada: true, motivo: "" } }); alert(nome + (bloq ? " bloqueada." : " desbloqueada.")); }
      catch (e) { alert(e.message); bt.disabled = false; return; }
      carregarEmpresas();
      return;
    }
    if (ev.target.id === "btSair") { gravar(CHAVE_SESSAO, null); st.monitor = null; st.monitorErro = null; desenhar(); if (window.RmdLicencas) window.RmdLicencas.carregar(); document.dispatchEvent(new Event("rmd-login")); }
    if (ev.target.id === "btEnviarRel") { enviarRelatorio(); return; }
    if (ev.target.id === "btAtualizar" || ev.target.id === "btAtualizar2") { st.sites = null; desenhar(); conferirSites(); carregarEmpresas(); }
  });

  function tudo() { conferirSites(); carregarEmpresas(); }
  desenhar(); tudo();
  setInterval(function () { if (!document.hidden) tudo(); }, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && st.sitesEm && Date.now() - st.sitesEm > 30000) tudo(); });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* funciona sem */ });
  }
})();
