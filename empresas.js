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
  async function rpc(nome) {
    var tk = await token();
    if (!tk) throw Object.assign(new Error("Entre com o login de desenvolvedor."), { codigo: "SEM_LOGIN" });
    var resp = await fetch(URL_B + "/rest/v1/rpc/" + nome, { method: "POST", headers: { apikey: CHAVE, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: "{}" });
    var j = await resp.json().catch(function () { return {}; });
    if (!resp.ok) throw Object.assign(new Error(j.hint || j.message || ("Erro " + resp.status)), { codigo: j.message });
    return j;
  }
  async function carregarEmpresas() {
    if (!ler(CHAVE_SESSAO)) { st.monitor = null; desenhar(); return; }
    try { st.monitor = await rpc("pedesul_rmd_monitor"); st.monitorErro = null; }
    catch (e) {
      if (e.codigo === "SEM_LOGIN") st.monitor = null;
      st.monitorErro = /Could not find|PGRST202|not find the function/i.test(e.message) ? "O monitoramento ainda não foi colocado no banco da nuvem." : e.message;
    }
    st.monitorEm = new Date();
    desenhar();
  }

  // ------------------------------------------------------------ situação de cada empresa
  function situacaoLoja(l) {
    var p = l.paginas || {};
    var equipe = maisRecente([p.painel && p.painel.ultimo, p.cozinha && p.cozinha.ultimo, p.entregador && p.entregador.ultimo]);
    var tudo = maisRecente([equipe, p.cardapio && p.cardapio.ultimo, l.ultimo_pedido]);
    if (!l.liberada) return { cor: "ruim", txt: "Suspensa" };
    if (l.erros_abertos > 0) return { cor: "atencao", txt: "Com erro (" + l.erros_abertos + ")" };
    if (horasDesde(equipe) < 24 || horasDesde(l.ultimo_pedido) < 24) return { cor: "bom", txt: "Funcionando hoje" };
    if (horasDesde(tudo) < 24 * 7) return { cor: "meio", txt: "Pouco movimento" };
    return { cor: "parado", txt: tudo ? "Parada há mais de 7 dias" : "Ainda sem registro" };
  }
  var NOME_SIT = { ok: ["bom", "No ar"], lento: ["meio", "Lento"], fora: ["ruim", "FORA DO AR"], suspenso: ["ruim", "SUSPENSO"], desconhecido: ["parado", "Não conferido"] };

  // ------------------------------------------------------------ tela
  function htmlSite(s) {
    var n = NOME_SIT[s.situacao] || NOME_SIT.desconhecido;
    var abrir = ABRIR[s.id] !== undefined ? ABRIR[s.id] : s.url;
    return '<li class="site ' + n[0] + '"><span class="ponto" aria-hidden="true"></span><div class="site-txt"><b>' + esc(s.nome) + "</b>" +
      (s.motivo ? '<small>' + esc(s.motivo) + "</small>" : '<small>respondeu em ' + (s.ms / 1000).toFixed(1).replace(".", ",") + " s</small>") + "</div>" +
      '<span class="selo ' + n[0] + '">' + n[1] + "</span>" + (abrir ? '<a class="abrir" href="' + esc(abrir) + '" target="_blank" rel="noopener" aria-label="Abrir ' + esc(s.nome) + '">↗</a>' : "") + "</li>";
  }
  function htmlLoja(l) {
    var s = situacaoLoja(l), p = l.paginas || {};
    var linha = function (k, nome) { var x = p[k] || {}; return "<li>" + nome + ": <b>" + (x.hoje || 0) + "</b> hoje · " + (x.semana || 0) + " na semana · " + esc(haQuanto(x.ultimo)) + "</li>"; };
    var o = l.origens || {};
    return '<article class="empresa ' + s.cor + '"><div class="emp-topo"><h3>' + esc(l.nome) + '</h3><span class="selo ' + s.cor + '">' + esc(s.txt) + "</span></div>" +
      '<p class="emp-tipo">' + (l.vitrine ? "Coletivo · na vitrine do Pede Sul" : "Individual · sistema próprio") + (l.modo === "real" ? " · vendendo de verdade" : " · em teste") + (l.aberto === false ? " · marcada FECHADA" : "") + "</p>" +
      "<ul>" + linha("cardapio", "📱 Clientes no cardápio") + linha("painel", "🖥️ Painel da loja") + linha("cozinha", "👨‍🍳 Cozinha") + linha("entregador", "🛵 Entregador") +
      "<li>🧾 Pedidos: <b>" + (l.pedidos_hoje || 0) + "</b> hoje · " + (l.pedidos_semana || 0) + " na semana · último " + esc(haQuanto(l.ultimo_pedido)) + "</li>" +
      (l.erros_abertos ? '<li class="txt-ruim">🛠️ ' + l.erros_abertos + " erro(s) em aberto · último " + esc(haQuanto(l.ultimo_erro)) + "</li>" : "") + "</ul>" +
      ((o.proprio || o["pede-sul"]) ? '<p class="emp-tipo">Acessos da semana: ' + (o.proprio || 0) + " pelo endereço próprio · " + (o["pede-sul"] || 0) + " pelo Pede Sul</p>" : "") + "</article>";
  }
  function desenhar() {
    var sites = st.sites || [];
    var probSites = sites.filter(function (s) { return s.situacao === "fora" || s.situacao === "suspenso"; });
    var lojas = (st.monitor && st.monitor.lojas) || [];
    var probLojas = lojas.filter(function (l) { var c = situacaoLoja(l).cor; return c === "ruim" || c === "atencao"; });
    var func = lojas.filter(function (l) { return situacaoLoja(l).cor === "bom"; }).length;

    var resumo = !st.sites ? '<div class="resumo parado">Conferindo os sistemas…</div>' :
      (probSites.length || probLojas.length)
        ? '<div class="resumo ruim"><b>⚠️ Atenção:</b> ' + [probSites.length ? probSites.length + " sistema(s) com problema: " + probSites.map(function (s) { return esc(s.nome); }).join(", ") : "",
            probLojas.length ? probLojas.length + " empresa(s) com problema: " + probLojas.map(function (l) { return esc(l.nome); }).join(", ") : ""].filter(Boolean).join(" · ") + "</div>"
        : '<div class="resumo bom"><b>✅ Tudo no ar.</b> ' + sites.length + " sistemas conferidos" + (st.monitor ? " · " + func + " de " + lojas.length + " empresas do Pede Sul funcionando hoje" : "") + ".</div>";
    $("#resumo").innerHTML = resumo;

    var col = sites.filter(function (s) { return s.tipo === "coletivo"; }), ind = sites.filter(function (s) { return s.tipo !== "coletivo"; });
    $("#sites").innerHTML = !st.sites ? '<p class="sub">Conferindo…</p>' :
      '<h3 class="grupo">Sistemas coletivos <small>(várias empresas ou clientes)</small></h3><ul class="lista-sites">' + col.map(htmlSite).join("") + "</ul>" +
      '<h3 class="grupo">Sistemas individuais <small>(de um cliente só)</small></h3><ul class="lista-sites">' + ind.map(htmlSite).join("") + "</ul>" +
      '<p class="nota">Conferido às ' + hora(st.sitesEm) + (st.sitesDoServidor ? " pelo servidor da RMD." : " por este aparelho (o conferidor do servidor não respondeu).") + "</p>";

    var h;
    if (!ler(CHAVE_SESSAO)) {
      h = '<p class="sub">Para ver os acessos e a situação de cada empresa, entre com o mesmo login de desenvolvedor da Área RMD do Pede Sul.</p>' +
        '<form id="fLogin" class="login" autocomplete="on"><label>E-mail do desenvolvedor<input id="lEmail" type="email" autocomplete="username" required></label>' +
        '<label>Senha<input id="lSenha" type="password" autocomplete="current-password" required></label>' +
        '<button class="bt forte" type="submit">Entrar</button><p class="erro" id="lErro" role="alert"></p></form>';
    } else {
      h = (st.monitorErro ? '<div class="resumo ruim">' + esc(st.monitorErro) + "</div>" : "");
      if (st.monitor) {
        var v = st.monitor.vitrine || {};
        h += '<article class="empresa bom"><div class="emp-topo"><h3>🏖️ Vitrine do Pede Sul</h3><span class="selo meio">Coletivo</span></div><ul>' +
          "<li>Aberta <b>" + (v.hoje || 0) + "</b> vez(es) hoje · " + (v.ontem || 0) + " ontem · " + (v.semana || 0) + " nos últimos 7 dias · última " + esc(haQuanto(v.ultimo)) + "</li></ul></article>";
        var ordem = { ruim: 0, atencao: 1, parado: 2, meio: 3, bom: 4 };
        h += lojas.slice().sort(function (a, b) { return ordem[situacaoLoja(a).cor] - ordem[situacaoLoja(b).cor] || a.nome.localeCompare(b.nome); }).map(htmlLoja).join("");
        h += '<p class="nota">Conferido às ' + hora(st.monitorEm) + ". Conta só as páginas abertas e a quantidade de pedidos: sem nomes, telefones ou valores.</p>";
      } else if (!st.monitorErro) h += '<p class="sub">Carregando…</p>';
      h += '<p class="nota"><button class="bt-link" type="button" id="btSair">Sair do login de desenvolvedor</button></p>';
    }
    $("#empresas").innerHTML = h;
  }

  document.addEventListener("submit", async function (ev) {
    if (ev.target.id !== "fLogin") return;
    ev.preventDefault();
    var b = ev.target.querySelector("button"); b.disabled = true; $("#lErro").textContent = "";
    try { await auth("token?grant_type=password", { email: $("#lEmail").value.trim().toLowerCase(), password: $("#lSenha").value }); desenhar(); carregarEmpresas(); }
    catch (e) { $("#lErro").textContent = e.message; b.disabled = false; }
  });
  document.addEventListener("click", function (ev) {
    if (ev.target.id === "btSair") { gravar(CHAVE_SESSAO, null); st.monitor = null; st.monitorErro = null; desenhar(); }
    if (ev.target.id === "btAtualizar") { st.sites = null; desenhar(); conferirSites(); carregarEmpresas(); }
  });

  function tudo() { conferirSites(); carregarEmpresas(); }
  desenhar(); tudo();
  setInterval(function () { if (!document.hidden) tudo(); }, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && st.sitesEm && Date.now() - st.sitesEm > 30000) tudo(); });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* funciona sem */ });
  }
})();
