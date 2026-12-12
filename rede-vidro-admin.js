/* RMD Empresas — RMD Rede Vidro (04/12/2026, pedido do Rinaldo): cadastrar as fábricas, têmperas, distribuidoras
   e fornecedores de alumínio, dar teste grátis, liberar quem pagou e bloquear. A fábrica entra no portal com o
   código e a senha; o vidraceiro usa o Rede Vidro de dentro do Orça-Vidros (avisos, pedidos e chat).
   Usa a mesma entrada do RMD Empresas. Funções do banco (só conta RMD): rede_empresa_criar, rede_empresas_rmd,
   rede_empresa_mudar e rede_empresa_senha_inicial.
   06/12/2026: também usado pela área separada rede-vidro-admin/ (app próprio no celular). Depois de entrar ou sair,
   o RMD Empresas avisa com o evento "rmd-login" (antes a lista só aparecia 2 minutos depois). */
(function () {
  "use strict";
  var PORTAL = "https://rmd-estudo.github.io/estudo-estatistico/rede-vidro/";
  var SENHA_INICIAL = "1234"; /* a mesma do banco: rede_empresa_criar e rede_empresa_senha_inicial (06/12/2026) */
  var TIPOS = { tempera: "Têmpera", distribuidora: "Distribuidora de vidros", aluminio: "Fornecedor de alumínio", outro: "Outro fornecedor" };
  var st = { lista: null, erro: null };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function logado() { return !!(window.RmdLinks && window.RmdLinks.logado()); }
  function rpc(n, a) { return window.RmdLinks.rpc(n, a); }
  function dataBr(iso) { if (!iso) return ""; var d = new Date(iso); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(); }
  function dataHora(iso) { if (!iso) return ""; var d = new Date(iso); return dataBr(iso) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function faltam(iso) { var ms = new Date(iso).getTime() - Date.now(); if (ms <= 0) return "0"; var d = Math.floor(ms / 86400000); return d >= 1 ? d + (d === 1 ? " dia" : " dias") : Math.ceil(ms / 3600000) + " h"; }
  function situacao(f) {
    if (f.situacao === "bloqueado") return ["ruim", "🚫 Bloqueada"];
    var vencido = f.ate && new Date(f.ate).getTime() <= Date.now();
    if (f.situacao === "teste") return vencido ? ["parado", "⏹️ Teste encerrado"] : ["meio", "🧪 Testando"];
    return vencido ? ["parado", "⏹️ Plano vencido"] : ["bom", "✅ Liberada"];
  }
  function mensagem(f) {
    var prazo = f.situacao === "teste" ? "Seu teste grátis vale até " + dataBr(f.ate) + "." : (f.ate ? "Liberado até " + dataBr(f.ate) + "." : "Liberado.");
    return "Olá! Aqui está o acesso da " + f.nome + " ao portal da RMD Rede Vidro: avisos e promoções que aparecem na tela dos vidraceiros, pedidos de corte direto do orçamento deles e chat.\n\n" + prazo + "\n\n" +
      "Portal: " + PORTAL + "\nCódigo da empresa: " + f.codigo + "\nSenha inicial: " + SENHA_INICIAL + " (no primeiro acesso o portal pede para trocar por uma senha sua).\n\n" +
      "Para ficar com o ícone: abra no Chrome, toque nos 3 pontinhos ⋮ e em \"Instalar app\".\n\nQualquer dúvida, é só chamar. RMD Tecnologia";
  }
  function zap(fone, txt) {
    var tel = String(fone || "").replace(/\D/g, "");
    if (tel && tel.length >= 10) { window.open("https://wa.me/" + (tel.length <= 11 ? "55" + tel : tel) + "?text=" + encodeURIComponent(txt), "_blank", "noopener"); return; }
    if (navigator.share) { navigator.share({ text: txt }).catch(function () { /* cancelou */ }); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
  }

  async function carregar() {
    if (!logado()) { st.lista = null; desenhar(); return; }
    try { st.lista = await rpc("rede_empresas_rmd", {}); st.erro = null; }
    catch (e) { if (e.codigo === "SEM_LOGIN") document.dispatchEvent(new Event("rmd-sem-login")); st.erro = e.codigo === "SEM_LOGIN" ? null : (/Could not find|PGRST202/i.test(e.message) ? "O cadastro das fábricas ainda não está no banco da nuvem." : e.message); st.lista = null; }
    desenhar();
  }
  function cartao(f) {
    var s = situacao(f);
    var prazo = f.ate ? (new Date(f.ate).getTime() > Date.now() ? "vale até " + dataHora(f.ate) + " (faltam " + faltam(f.ate) + ")" : "venceu em " + dataHora(f.ate)) : "sem prazo";
    var uso = f.ultimo_login ? "🖥️ Entrou " + f.logins + (f.logins === 1 ? " vez" : " vezes") + " · última em " + dataHora(f.ultimo_login) : "🖥️ Ainda não entrou no portal";
    return '<div class="lic-card ' + s[0] + '"><div class="lic-top"><b>' + esc(f.nome) + '</b><span class="selo ' + s[0] + '">' + s[1] + '</span></div>' +
      '<div class="lic-info">' + esc(TIPOS[f.tipo] || f.tipo) + (f.cidade ? ' · ' + esc(f.cidade) + (f.uf ? '–' + esc(f.uf) : '') : '') + ' · código <b>' + esc(f.codigo) + '</b>' + (f.fone ? ' · ' + esc(f.fone) : '') + '</div>' +
      '<div class="lic-info">' + esc(prazo) + (f.motivo ? ' · ' + esc(f.motivo) : '') + (f.senha_inicial ? ' · 🔒 ainda com a senha inicial (<b>' + SENHA_INICIAL + '</b>)' : '') + '</div>' +
      '<div class="lic-info">' + uso + '</div>' +
      '<div class="lic-info">👥 Equipe: <b>' + (f.usados || 0) + ' de ' + (f.acessos == null ? 3 : f.acessos) + '</b> pessoa(s) liberada(s) além do responsável</div>' +
      '<div class="lic-info">📋 ' + f.pedidos + ' pedido(s), ' + f.pedidos_mes + ' nos últimos 30 dias · 📣 ' + f.avisos + ' aviso(s) no ar, ' + f.vistos + ' visualizações · 💬 ' + f.conversas + ' conversa(s)</div>' +
      '<div class="acoes-rel" style="margin-top:8px">' +
      '<button type="button" class="bt" data-rv="enviar" data-cod="' + esc(f.codigo) + '">📲 Mandar o acesso</button>' +
      (f.situacao === "teste" ? '<button type="button" class="bt" data-rv="mais7" data-cod="' + esc(f.codigo) + '">+7 dias de teste</button>' : '') +
      (f.situacao !== "liberado" || (f.ate && new Date(f.ate).getTime() <= Date.now()) ? '<button type="button" class="bt forte" data-rv="liberar" data-cod="' + esc(f.codigo) + '">✅ Liberar (pagou)</button>' : '<button type="button" class="bt" data-rv="liberar" data-cod="' + esc(f.codigo) + '">Mudar o prazo</button>') +
      (f.situacao === "bloqueado" ? '' : '<button type="button" class="bt" data-rv="bloquear" data-cod="' + esc(f.codigo) + '">🚫 Bloquear</button>') +
      '<button type="button" class="bt" data-rv="senha" data-cod="' + esc(f.codigo) + '">🔑 Esqueceu a senha</button>' +
      '<button type="button" class="bt" data-rv="acessos" data-cod="' + esc(f.codigo) + '">👥 Pessoas: ' + (f.acessos == null ? 3 : f.acessos) + '</button>' +
      '<button type="button" class="bt" style="border-color:#ef4444;color:#ef4444" data-rv="excluir" data-cod="' + esc(f.codigo) + '">❌ Excluir de vez</button>' +
      '</div></div>';
  }
  function desenhar() {
    var el = $("#redeVidro"); if (!el) return;
    if (!logado()) { el.innerHTML = '<p class="sub">Entre com o e-mail e a senha da Área RMD (no quadro de entrada desta tela) para cadastrar e liberar as fábricas.</p>'; return; }
    var h = '<form id="fRede" class="lic-form-novo">' +
      '<div class="lic-linha"><label>Nome da empresa<input id="rvNome" required maxlength="80" placeholder="Ex.: Têmpera Sergipe"></label>' +
      '<label>Tipo<select id="rvTipo">' + Object.keys(TIPOS).map(function (k) { return '<option value="' + k + '">' + esc(TIPOS[k]) + '</option>'; }).join("") + '</select></label></div>' +
      '<div class="lic-linha"><label>Cidade<input id="rvCidade" maxlength="60" value="Aracaju"></label><label>UF<input id="rvUf" maxlength="2" value="SE" style="text-transform:uppercase"></label></div>' +
      '<div class="lic-linha"><label>WhatsApp da empresa<input id="rvFone" inputmode="tel" maxlength="20" placeholder="(79) 99999-9999"></label>' +
      '<label>Acesso<select id="rvTipoAcesso"><option value="15" selected>Teste grátis · 15 dias</option><option value="7">Teste grátis · 7 dias</option><option value="30">Teste grátis · 30 dias</option>' +
      '<option value="lib:31">Liberada (pagou) · 1 mês</option><option value="lib:366">Liberada (pagou) · 1 ano</option><option value="lib:">Liberada sem prazo</option></select></label></div>' +
      '<button class="bt forte" type="submit">➕ Cadastrar a empresa e mandar o acesso</button><p class="erro" id="rvErro" role="alert"></p></form>';
    if (st.erro) h += '<div class="resumo ruim">' + esc(st.erro) + '</div>';
    if (!st.lista) h += st.erro ? "" : '<p class="sub">Carregando…</p>';
    else if (!st.lista.length) h += '<p class="sub">Nenhuma fábrica cadastrada ainda.</p>';
    else {
      var n = { testando: 0, paradas: 0, liberadas: 0, pedidos: 0 };
      st.lista.forEach(function (f) { var s = situacao(f)[1]; n.pedidos += f.pedidos_mes; if (/Testando/.test(s)) n.testando++; else if (/Liberada/.test(s)) n.liberadas++; else n.paradas++; });
      h += '<p class="sub" style="margin:12px 0 8px"><b>' + n.liberadas + '</b> liberadas · <b>' + n.testando + '</b> testando · <b>' + n.paradas + '</b> paradas ou bloqueadas · <b>' + n.pedidos + '</b> pedidos na rede nos últimos 30 dias</p>' + st.lista.map(cartao).join("");
    }
    el.innerHTML = h;
  }

  document.addEventListener("submit", async function (ev) {
    if (ev.target.id !== "fRede") return;
    ev.preventDefault();
    var b = ev.target.querySelector("button"), er = $("#rvErro"); er.textContent = ""; b.disabled = true;
    var ac = $("#rvTipoAcesso").value, lib = ac.indexOf("lib:") === 0, dias = lib ? ac.slice(4) : ac;
    try {
      var r = await rpc("rede_empresa_criar", { p_nome: $("#rvNome").value, p_tipo: $("#rvTipo").value, p_cidade: $("#rvCidade").value, p_uf: $("#rvUf").value.toUpperCase(), p_fone: $("#rvFone").value, p_dias: dias ? Number(dias) : null });
      if (lib && dias) await rpc("rede_empresa_mudar", { p_codigo: r.codigo, d: { situacao: "liberado" } });
      zap($("#rvFone").value, mensagem({ codigo: r.codigo, nome: $("#rvNome").value.trim(), situacao: lib ? "liberado" : "teste", ate: r.ate }));
      await carregar();
    } catch (e) { er.textContent = e.message; b.disabled = false; }
  });
  document.addEventListener("click", async function (ev) {
    var bt = ev.target.closest && ev.target.closest("[data-rv]"); if (!bt) return;
    var f = (st.lista || []).filter(function (x) { return x.codigo === bt.dataset.cod; })[0]; if (!f) return;
    var acao = bt.dataset.rv, d = null;
    if (acao === "enviar") { zap(f.fone, mensagem(f)); return; }
    if (acao === "senha") {
      if (!confirm("A " + f.nome + " esqueceu a senha? A senha volta para a inicial e o portal pede para trocar no próximo acesso.")) return;
      bt.disabled = true;
      try { await rpc("rede_empresa_senha_inicial", { p_codigo: f.codigo }); alert("Pronto: a senha voltou para a inicial: " + SENHA_INICIAL + ". Passe para a empresa por ligação ou mensagem. No próximo acesso o portal pede para trocar."); } catch (e) { alert(e.message); }
      bt.disabled = false; carregar(); return;
    }
    if (acao === "acessos") {
      var q = prompt("Quantas pessoas da equipe da " + f.nome + " podem entrar no portal (atendentes e supervisores, além do responsável)?\nHoje: " + (f.acessos == null ? 3 : f.acessos) + " · em uso: " + (f.usados || 0), String(f.acessos == null ? 3 : f.acessos));
      if (q === null) return;
      var nq = parseInt(q, 10); if (!(nq >= 0 && nq <= 200)) { alert("Digite um número de 0 a 200."); return; }
      if (nq < (f.usados || 0)) alert("A " + f.nome + " tem " + f.usados + " pessoas ativas. Quem já está cadastrado continua; ela só não consegue cadastrar ou reativar mais ninguém até ficar abaixo de " + nq + ".");
      d = { acessos: nq };
    }
    if (acao === "excluir") {
      if (!confirm("EXCLUIR DE VEZ a " + f.nome + " (código " + f.codigo + ")?\n\nSomem do sistema: o acesso ao portal, a equipe, os avisos, os pedidos de corte e as conversas dessa empresa. Não dá para trazer de volta.\n\nSe é só para parar por um tempo, use 🚫 Bloquear.")) return;
      if ((f.pedidos || f.conversas || f.logins) && !confirm("Confirma mesmo? A " + f.nome + " já tem " + (f.pedidos || 0) + " pedido(s) e " + (f.conversas || 0) + " conversa(s).")) return;
      bt.disabled = true;
      try { await rpc("rede_empresa_excluir", { p_codigo: f.codigo }); } catch (e) { alert(e.message); bt.disabled = false; return; }
      await carregar(); return;
    }
    if (acao === "mais7") { if (!confirm("Dar mais 7 dias de teste para " + f.nome + "?")) return; d = { situacao: "teste", mais_dias: 7 }; }
    if (acao === "liberar") {
      var e1 = prompt("Liberar " + f.nome + " por quanto tempo?\n1 = 1 mês\n2 = 1 ano\n3 = sem prazo", "1");
      if (e1 === null) return;
      d = { situacao: "liberado", dias: e1.trim() === "3" ? null : (e1.trim() === "2" ? 366 : 31) };
    }
    if (acao === "bloquear") {
      var m = prompt("Bloquear " + f.nome + "? O portal para de abrir, os avisos somem da tela dos vidraceiros e ela deixa de receber pedidos até você liberar. Motivo (aparece para a empresa):", "Pagamento em aberto");
      if (m === null) return;
      d = { situacao: "bloqueado", motivo: m };
    }
    if (!d) return;
    bt.disabled = true;
    try { await rpc("rede_empresa_mudar", { p_codigo: f.codigo, d: d }); } catch (e) { alert(e.message); bt.disabled = false; return; }
    await carregar();
    if (acao === "liberar" && confirm("Liberada! Mandar uma mensagem avisando a " + f.nome + "?")) zap(f.fone, "Olá! O portal da RMD Rede Vidro da " + f.nome + " está liberado. É só entrar: " + PORTAL + " Obrigado! RMD Tecnologia");
  });
  window.addEventListener("load", function () { desenhar(); carregar(); });
  setInterval(function () { if (!document.hidden && logado()) carregar(); }, 120000);
  document.addEventListener("rmd-login", carregar);
  window.RmdRedeVidro = { carregar: carregar };
})();
