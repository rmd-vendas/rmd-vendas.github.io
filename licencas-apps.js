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
    orcavidros: { nome: "RMD Orça-Vidros", url: "https://rmd-estudo.github.io/estudo-estatistico/orca-vidros/", para: "orçamento de vidros com desenho de cada peça", instalar: "https://rmd-estudo.github.io/estudo-estatistico/orca-vidros/instalar.html" },
    juridico: { nome: "RMD Jurídico", url: "https://rmd-estudo.github.io/estudo-estatistico/juridico/", para: "gestão do escritório de advocacia: processos, intimações, prazos, peças com IA e portal do cliente", planos: "Planos do RMD Jurídico: Solo R$ 129,90/mês (até 2 aparelhos), Escritório R$ 219,90/mês (até 5) e Banca R$ 389,90/mês (até 10).", instalar: "https://rmd-estudo.github.io/estudo-estatistico/juridico/instalar.html" }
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
      (app.instalar ? "No computador: abra o link no Edge ou no Chrome e clique em \"Instalar\" (passo a passo, já com o seu código: " + app.instalar + "?lic=" + l.codigo + ").\n\n" +
        "Ao abrir o link, escolha 💻 computador ou 📱 celular. Liberado para " + (l.acessos || 1) + (l.acessos > 1 ? " aparelhos" : " aparelho") + " (cada celular ou computador conta 1). No primeiro acesso o dono digita o nome dele e depois cadastra a equipe em Ajustes.\n" : "") +
      (app.planos && l.situacao === "teste" ? "\n" + app.planos + "\n" : "") +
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
  // 12/12/2026 (pedido do Rinaldo: "tem que ser mais claro"): a lista é separada pelo que você precisa fazer.
  function grupo(l) {
    var agora = Date.now(), fim = l.ate ? new Date(l.ate).getTime() : null;
    if (l.arquivado) return "arquivo";
    if (l.situacao === "bloqueado") return "bloq";
    if (fim && fim <= agora) return "decidir";                       // teste acabou ou liberação venceu
    if (l.situacao === "teste" && fim && fim - agora < 2 * 86400000) return "decidir";   // teste acaba em menos de 2 dias
    if (l.situacao === "teste") return "teste";
    return "lib";
  }
  function frase(l) {
    var fim = l.ate ? new Date(l.ate).getTime() : null, agora = Date.now();
    if (l.arquivado) return "🗑️ Tirado do sistema. O aplicativo dele está parado.";
    if (l.situacao === "bloqueado") return "🚫 Bloqueado" + (l.motivo ? " · " + esc(l.motivo) : "") + ". O aplicativo dele está parado.";
    if (l.situacao === "teste") return fim <= agora ? "⏹️ O teste <b>acabou em " + dataBr(l.ate) + "</b>. O aplicativo dele está parado esperando você." : "🧪 Testando grátis · <b>faltam " + faltam(l.ate) + "</b> (até " + dataBr(l.ate) + ")";
    if (fim && fim <= agora) return "⏹️ A liberação <b>venceu em " + dataBr(l.ate) + "</b>. Renove se ele pagou.";
    return "✅ Liberado " + (l.ate ? "até " + dataBr(l.ate) + " (faltam " + faltam(l.ate) + ")" : "sem prazo (comprou)");
  }
  function bt(acao, l, txt, cls) { return '<button type="button" class="bt ' + (cls || "") + '" data-lic="' + acao + '" data-cod="' + esc(l.codigo) + '">' + txt + '</button>'; }
  function cartao(l) {
    var g = grupo(l), app = APPS[l.sistema] || { nome: l.sistema };
    var uso = l.ultimo_uso ? "Usou " + l.usos + (l.usos === 1 ? " vez" : " vezes") + ", a última em " + dataHora(l.ultimo_uso) : "Ainda não abriu o aplicativo";
    var botoes = {
      decidir: bt("liberar", l, "✅ Pagou: liberar", "forte") + (l.situacao === "teste" ? bt("mais7", l, "➕ Mais 7 dias de teste") : "") + bt("cobrar", l, "💬 Cobrar no WhatsApp") + bt("arquivar", l, "🗑️ Não vai ficar: tirar do sistema", "perigo") + bt("excluir", l, "❌ Excluir de vez", "perigo"),
      teste: bt("liberar", l, "✅ Pagou: liberar", "forte") + bt("mais7", l, "➕ Mais 7 dias") + bt("enviar", l, "📲 Mandar o link de novo") + bt("arquivar", l, "🗑️ Tirar do sistema", "perigo") + bt("excluir", l, "❌ Excluir de vez", "perigo"),
      lib: bt("enviar", l, "📲 Mandar o link") + bt("acessos", l, "📱 Acessos: " + (l.acessos || 1)) + ((l.aparelhos || 0) ? bt("zerarap", l, "🔄 Liberar os aparelhos") : "") + bt("liberar", l, "📅 Mudar o prazo") + bt("bloquear", l, "🚫 Bloquear (não pagou)") + bt("excluir", l, "❌ Excluir de vez", "perigo"),
      bloq: bt("liberar", l, "✅ Desbloquear (pagou)", "forte") + bt("arquivar", l, "🗑️ Tirar do sistema", "perigo") + bt("excluir", l, "❌ Excluir de vez", "perigo"),
      arquivo: bt("voltar", l, "↩️ Trazer de volta") + bt("excluir", l, "❌ Excluir de vez", "perigo")
    }[g];
    return '<div class="lic-card ' + ({ decidir: "parado", teste: "meio", lib: "bom", bloq: "ruim", arquivo: "parado" }[g]) + '" data-busca="' + esc(((l.cliente || "") + " " + (l.fone || "") + " " + String(l.fone || "").replace(/\D/g, "") + " " + l.codigo).toLowerCase()) + '" id="card-' + esc(l.codigo) + '">' +
      '<div class="lic-top"><b>' + esc(l.cliente || "Cliente sem nome") + '</b><span class="selo">' + esc(app.nome) + '</span></div>' +
      '<div class="lic-info" style="font-size:15px;margin:6px 0">' + frase(l) + '</div>' +
      (l.origem === "auto" ? '<div class="lic-info">🆕 Pediu o teste sozinho pelo aplicativo em ' + dataHora(l.criado_em) + '</div>' : '') +
      '<div class="lic-info">' + (l.fone ? '📞 ' + esc(l.fone) + ' · ' : '') + '📱 ' + uso + '</div><div class="lic-info">📱 <b>' + (l.aparelhos || 0) + ' de ' + (l.acessos || 1) + '</b> aparelho(s) em uso (cada celular ou computador conta 1)' + ((l.equipe || []).length ? ' · 👥 ' + esc(l.equipe.join(", ")) : '') + '</div>' +
      '<div class="lic-info" style="opacity:.75">Código ' + esc(l.codigo) + '</div>' +
      '<div class="acoes-rel lic-acoes" style="margin-top:10px">' + botoes + '</div></div>';
  }
  var GRUPOS = [
    ["decidir", "⏳ Precisa da sua decisão", "O teste acabou (ou está acabando) ou a liberação venceu. Escolha: liberar se pagou, dar mais dias, ou tirar do sistema se não vai ficar."],
    ["teste", "🧪 Testando grátis agora", "Estão usando o teste. Não precisa fazer nada até o prazo acabar; se pagarem antes, toque em Liberar."],
    ["lib", "✅ Liberados (clientes pagando)", "Estão usando normalmente. Aqui você muda o prazo, o número de pessoas ou bloqueia se parar de pagar."],
    ["bloq", "🚫 Bloqueados", "O aplicativo deles está parado. Desbloqueie quando pagarem ou tire do sistema."],
    ["arquivo", "🗑️ Tirados do sistema", "Não aparecem mais nas outras listas e nada foi apagado: dá para trazer de volta. Para limpar de vez (contas de teste), use ❌ Excluir de vez."]
  ];
  function desenhar() {
    var el = $("#licencas"); if (!el) return;
    if (!logado()) { el.innerHTML = '<p class="sub">Entre no relatório de acessos (logo acima) para ver e liberar os aplicativos.</p>'; return; }
    var opts = Object.keys(APPS).map(function (k) { return '<option value="' + k + '">' + esc(APPS[k].nome) + '</option>'; }).join("");
    var h = '';
    if (st.erro) h += '<div class="resumo ruim">' + esc(st.erro) + '</div>';
    if (!st.lista) h += st.erro ? "" : '<p class="sub">Carregando…</p>';
    else {
      var por = {}; GRUPOS.forEach(function (g) { por[g[0]] = []; }); st.lista.forEach(function (l) { por[grupo(l)].push(l); });
      var nomes = {}; st.lista.forEach(function (l) { if (l.cliente) nomes[l.cliente] = l; });
      h += '<datalist id="licNomes">' + Object.keys(nomes).sort(function (a, b) { return a.localeCompare(b, "pt-BR"); }).map(function (n) { var l = nomes[n]; return '<option value="' + esc(n) + '">' + esc((APPS[l.sistema] || { nome: l.sistema }).nome + (l.fone ? " · " + l.fone : "")) + '</option>'; }).join("") + '</datalist>';
      h += '<label class="lic-busca">🔎 Procurar cliente<input id="licBusca" list="licNomes" placeholder="Toque e escolha o nome, ou digite nome, telefone ou código" autocomplete="off" value="' + esc(st.busca || "") + '"></label>';
      h += '<div class="lic-resumo">' + GRUPOS.slice(0, 4).map(function (g) { return '<a href="#lic-' + g[0] + '" class="lic-num ' + g[0] + '"><b>' + por[g[0]].length + '</b><span>' + g[1].replace(/^\S+\s/, "") + '</span></a>'; }).join("") + '</div>';
      if (!por.decidir.length) h += '<div class="resumo bom" style="margin:10px 0">👍 Nada esperando você agora.</div>';
      GRUPOS.forEach(function (g, k) {
        var lst = por[g[0]]; if (!lst.length && (g[0] === "arquivo" || g[0] === "bloq")) return;
        h += '<details class="lic-grupo" id="lic-' + g[0] + '"' + (k < 2 && lst.length ? " open" : "") + '><summary><b>' + g[1] + '</b> <span class="lic-cont">' + lst.length + '</span></summary>' +
          '<p class="sub" style="margin:6px 0 10px">' + g[2] + '</p>' + (lst.length ? lst.map(cartao).join("") : '<p class="sub">Ninguém aqui agora.</p>') + '</details>';
      });
    }
    h += '<details class="lic-grupo"><summary><b>➕ Criar um acesso e mandar para um cliente</b></summary><form id="fLic" class="lic-form-novo" style="margin-top:10px">' +
      '<div class="lic-linha"><label>Aplicativo<select id="licApp">' + opts + '</select></label><label>Cliente<input id="licCliente" list="licNomes" required maxlength="80" autocomplete="off" placeholder="Toque para ver os nomes já cadastrados"></label></div>' +
      '<div class="lic-linha"><label>WhatsApp do cliente<input id="licFone" inputmode="tel" maxlength="20" placeholder="(79) 99999-9999"></label>' +
      '<label>Aparelhos (acessos)<input id="licAcessos" type="number" min="1" max="500" value="1" inputmode="numeric"></label><label>Acesso<select id="licTipo"><option value="teste:7" selected>Teste grátis · 7 dias</option><option value="teste:3">Teste grátis · 3 dias</option><option value="teste:15">Teste grátis · 15 dias</option><option value="teste:30">Teste grátis · 30 dias</option>' +
      '<option value="liberado:31">Liberado (pagou) · 1 mês</option><option value="liberado:366">Liberado (pagou) · 1 ano</option><option value="liberado:">Liberado sem prazo (comprou)</option></select></label></div>' +
      '<div id="licJa"></div><button class="bt forte" type="submit">➕ Criar o acesso e mandar pelo WhatsApp</button><p class="erro" id="licErro" role="alert"></p></form>' +
      '<p class="sub">Também dá para o cliente pedir o teste sozinho: ele abre o aplicativo, toca em "Começar o teste grátis" e aparece aqui em "Testando grátis".</p></details>';
    if (!document.getElementById("licEstilo")) {
      var css = document.createElement("style"); css.id = "licEstilo";
      css.textContent = ".lic-resumo{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:6px 0 12px}.lic-num{display:flex;flex-direction:column;gap:2px;padding:12px;border-radius:14px;border:1px solid var(--linha);background:var(--sup);text-decoration:none;color:inherit}.lic-num b{font-size:26px}.lic-num span{font-size:13px;opacity:.85}.lic-num.decidir{border-color:#f59e0b;box-shadow:0 0 14px rgba(245,158,11,.25)}.lic-num.decidir b{color:#f59e0b}.lic-num.teste b{color:#38bdf8}.lic-num.lib b{color:#22c55e}.lic-num.bloq b{color:#ef4444}.lic-grupo{border:1px solid var(--linha);border-radius:16px;padding:10px 12px;margin:10px 0;background:var(--sup)}.lic-grupo summary{cursor:pointer;font-size:17px;list-style:none;display:flex;align-items:center;gap:8px;min-height:40px}.lic-grupo summary::-webkit-details-marker{display:none}.lic-grupo summary::after{content:'▾';margin-left:auto;opacity:.7}.lic-grupo[open] summary::after{content:'▴'}.lic-cont{display:inline-grid;place-items:center;min-width:28px;height:28px;padding:0 8px;border-radius:99px;background:var(--acento);color:#fff;font-size:14px}.lic-acoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.lic-acoes .bt{min-height:44px}.bt.perigo{border-color:#ef4444;color:#ef4444;background:transparent}.lic-busca{display:grid;gap:6px;font-weight:700;margin:6px 0 10px}.lic-busca input{font:inherit;font-size:16px;padding:12px;border-radius:12px;border:2px solid var(--acento);background:var(--sup);color:var(--tx);width:100%}.lic-ja{border:1px solid #f59e0b;border-radius:12px;padding:10px;margin:8px 0;font-size:14px}.lic-card.achado{outline:3px solid #f59e0b}";
      document.head.appendChild(css);
    }
    el.innerHTML = h;
    if (st.busca) filtrar(st.busca);
  }
  // busca: mostra só os cartões que batem e abre os grupos deles
  function filtrar(q) {
    st.busca = q; q = String(q || "").toLowerCase().trim(); var qd = q.replace(/\D/g, "");
    document.querySelectorAll("#licencas .lic-card").forEach(function (c) {
      var ok = !q || c.dataset.busca.indexOf(q) >= 0 || (qd.length >= 4 && c.dataset.busca.indexOf(qd) >= 0);
      c.style.display = ok ? "" : "none"; c.classList.toggle("achado", !!q && ok);
    });
    document.querySelectorAll("#licencas details.lic-grupo[id]").forEach(function (d) {
      var vis = d.querySelectorAll('.lic-card:not([style*="none"])').length;
      if (q) { d.open = vis > 0; d.style.display = vis ? "" : "none"; } else d.style.display = "";
    });
  }
  document.addEventListener("input", function (ev) {
    if (ev.target.id === "licBusca") filtrar(ev.target.value);
    if (ev.target.id === "licCliente") {
      var n = ev.target.value.trim().toLowerCase(), achou = (st.lista || []).filter(function (l) { return (l.cliente || "").toLowerCase() === n; });
      var box = $("#licJa"); if (!box) return;
      if (!achou.length) { box.innerHTML = ""; return; }
      var l = achou[0];
      if (l.fone && !$("#licFone").value) $("#licFone").value = l.fone;
      if (l.acessos) $("#licAcessos").value = l.acessos;
      if (APPS[l.sistema]) $("#licApp").value = l.sistema;
      box.innerHTML = '<div class="lic-ja">👤 <b>' + esc(l.cliente) + '</b> já tem acesso (' + esc(frase(l).replace(/<[^>]+>/g, "")) + '). Os dados foram preenchidos. Para só mudar os dias ou o plano, <a href="#" data-licver="' + esc(l.codigo) + '">abra a ficha dele</a>.</div>';
    }
  });
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("[data-licver]"); if (!a) return;
    ev.preventDefault(); var b = $("#licBusca"); if (b) { b.value = a.dataset.licver; filtrar(a.dataset.licver); }
    var c = document.getElementById("card-" + a.dataset.licver); if (c) c.scrollIntoView({ behavior: "smooth", block: "center" });
  });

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
    if (acao === "cobrar") {
      var telc = String(l.fone || "").replace(/\D/g, ""), txc = "Olá" + (l.cliente ? ", " + l.cliente : "") + "! O seu teste do " + (APPS[l.sistema] || APPS.orcavidros).nome + " terminou. Gostou? Para continuar usando é só fazer o pagamento que eu libero na hora. RMD Tecnologia";
      window.open("https://wa.me/" + (telc.length >= 10 ? (telc.length <= 11 ? "55" + telc : telc) : "") + "?text=" + encodeURIComponent(txc), "_blank", "noopener"); return;
    }
    if (acao === "arquivar") {
      if (!confirm("Tirar " + (l.cliente || "este cliente") + " do sistema?\n\nO aplicativo dele para de abrir e ele sai das listas. Nada é apagado: você pode trazer de volta em \"Tirados do sistema\".")) return;
      d = { arquivado: true };
    }
    if (acao === "voltar") { d = { arquivado: false }; }
    if (acao === "zerarap") {
      if (!confirm("Liberar os aparelhos de " + (l.cliente || "este cliente") + "?\n\nTodos os celulares e computadores saem da conta e precisam entrar de novo com nome e senha. Use quando ele trocou ou perdeu o aparelho. Os orçamentos continuam guardados.")) return;
      bt.disabled = true;
      try { await rpc("rmd_licenca_aparelhos_zerar", { p_codigo: l.codigo }); } catch (e) { alert(e.message); bt.disabled = false; return; }
      await carregar(); return;
    }
    if (acao === "excluir") {
      var uso1 = (l.usados || 0) > 0 || (l.usos || 0) > 0;
      if (!confirm("EXCLUIR DE VEZ " + (l.cliente || "este cliente") + " (código " + l.codigo + ")?\n\nO acesso some do sistema e não dá para trazer de volta." + (uso1 ? "\n\nAtenção: esse cliente já usou o aplicativo. A equipe e os orçamentos dele guardados na nuvem também serão apagados." : "") + "\n\nUse para limpar contas de teste.")) return;
      if (uso1 && !confirm("Confirma mesmo? " + (l.cliente || "Este cliente") + " já usou o aplicativo " + (l.usos || 0) + " vez(es).")) return;
      bt.disabled = true;
      try { await rpc("rmd_licenca_excluir", { p_codigo: l.codigo }); } catch (e) { alert(e.message); bt.disabled = false; return; }
      await carregar(); return;
    }
    if (acao === "mais7") { if (!confirm("Dar mais 7 dias de teste para " + (l.cliente || "este cliente") + "?")) return; d = { situacao: "teste", mais_dias: 7 }; }
    if (acao === "liberar") {
      var esc1 = prompt("Liberar " + (l.cliente || "este cliente") + " por quanto tempo?\n1 = 1 mês\n2 = 1 ano\n3 = sem prazo (comprou)", "1");
      if (esc1 === null) return;
      d = { situacao: "liberado", dias: esc1.trim() === "3" ? null : (esc1.trim() === "2" ? 366 : 31) };
    }
    if (acao === "acessos") {
      var q = prompt("Quantos aparelhos a empresa " + (l.cliente || "") + " pode usar no " + (APPS[l.sistema] || APPS.orcavidros).nome + "?\nCada celular ou computador conta como 1 acesso.\nHoje: " + (l.acessos || 1) + " · em uso: " + (l.aparelhos || 0), String(l.acessos || 1));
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
