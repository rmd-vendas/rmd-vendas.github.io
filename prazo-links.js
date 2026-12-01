/* Links com prazo (pedido do Rinaldo, 01/12/2026): todo link que o Vendas RMD manda ao cliente vence sozinho
   (24 horas a 7 dias; já vem 7 dias). O link vira v.html?c=CÓDIGO; vencido, o cliente vê "este link venceu".
   Usa a mesma entrada do RMD Empresas (e-mail e senha da Área RMD), guardada neste aparelho. */
(function () {
  "use strict";
  var CFG = window.RMD_EMPRESAS_CFG || {};
  var URL_B = String(CFG.SUPABASE_URL || "").replace(/\/$/, "");
  var CHAVE = CFG.CHAVE_PUBLICA || "";
  var CHAVE_SESSAO = "rmdempresas_sessao";
  function ler() { try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO) || "null"); } catch (e) { return null; } }
  function gravar(v) { try { if (v == null) localStorage.removeItem(CHAVE_SESSAO); else localStorage.setItem(CHAVE_SESSAO, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
  function semLogin() { return Object.assign(new Error("Para o link ter prazo, entre uma vez no RMD Empresas (com o e-mail e a senha da Área RMD)."), { codigo: "SEM_LOGIN" }); }

  async function token() {
    var s = ler();
    if (!s) return null;
    if (s.expira_em - Date.now() < 60000) {
      var r = await fetch(URL_B + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: CHAVE, "Content-Type": "application/json", Authorization: "Bearer " + CHAVE }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
        .catch(function () { throw new Error("Sem internet agora. Tente de novo."); });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok) { gravar(null); return null; }
      s = { access_token: j.access_token, refresh_token: j.refresh_token, expira_em: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email };
      gravar(s);
    }
    return s.access_token;
  }
  async function rpc(nome, args) {
    var tk = await token();
    if (!tk) throw semLogin();
    var r = await fetch(URL_B + "/rest/v1/rpc/" + nome, { method: "POST", headers: { apikey: CHAVE, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) })
      .catch(function () { throw new Error("Sem internet agora. Tente de novo."); });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401) { gravar(null); throw semLogin(); }
    if (!r.ok) throw new Error(j.hint || j.message || ("Erro " + r.status));
    return j;
  }
  var BASE = (window.RMD_ENDERECO || "https://rmd-vendas.github.io/").replace(/\/?$/, "/");
  window.RmdLinks = {
    logado: function () { return !!ler(); },
    // itens: [{nome, url}]; devolve { codigo, vence_em, link(i) }
    criar: async function (itens, cliente, horas) {
      var r = await rpc("rmd_proposta_criar", { p_itens: itens.map(function (x) { return { nome: x.nome, url: x.url }; }), p_cliente: cliente || null, p_horas: horas });
      r.link = function (i) { return BASE + "v.html?c=" + r.codigo + (itens.length > 1 ? "&i=" + i : ""); };
      return r;
    },
    rpc: rpc
  };
})();
