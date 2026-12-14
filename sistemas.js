/* Vendas RMD — catálogo dos sistemas que a RMD vende (29/11/2026, pedidos do Rinaldo).
   PARA COLOCAR UM SISTEMA NOVO: copie um bloco { ... }, troque os dados e salve. A tela se monta sozinha.
   - url: a página de venda PÚBLICA (o que o cliente recebe).
   - pagina: (opcional) a mesma página dentro do app, para apresentar mesmo antes de estar na internet.
   - demo: (opcional) o sistema funcionando. Sem demo, o botão "Ver funcionando" não aparece.
   - ramo: o grupo do filtro lá em cima.
   - embreve: true = aparece com o selo "Em breve".
   - videos: lista de vídeos { titulo, arquivo (em pé, na pasta videos), deitado (opcional: versão para computador), soDeitado (true se o vídeo já é deitado), min (duração) }.
   - mensagem: texto que vai junto quando você envia pelo WhatsApp.
   PLANOS_INTERNOS: páginas só suas (estratégia, custos). Ficam no Claude e só abrem com o seu login. */
window.RMD_ENDERECO = "https://rmd-vendas.github.io/";   // endereço do Vendas RMD na internet (para os links de vídeo e páginas novas)

window.RMD_VIDEOS_GERAIS = [
  { titulo: "RMD Tecnologia: todos os sistemas", arquivo: "rmd_tecnologia.mp4", deitado: "rmd_tecnologia_deitado.mp4", min: "2:21",
    mensagem: "Conheça a RMD Tecnologia: sistemas e aplicativos para vários ramos." }
];

window.RMD_SISTEMAS = [
  {
    id: "pedesul", nome: "Pede Sul", para: "Restaurantes", ramo: "Comércio",
    frase: "App de delivery dos restaurantes da Zona Sul, sem comissão por pedido. A partir de R$ 69,90 por mês.",
    url: "https://rmd-pedesul.github.io/para-restaurantes.html",
    demo: "https://rmd-pedesul.github.io/?demo=1",
    cor: "#f2552c", sigla: "PS",
    mensagem: "Conheça o Pede Sul: app de delivery dos restaurantes da Zona Sul, sem comissão por pedido.",
    videos: [
      { titulo: "Propaganda Pede Sul 2027", arquivo: "pedesul_propaganda_2027.mp4", deitado: "pedesul_propaganda_2027_deitado.mp4", min: "1:25" },
      { titulo: "Filme: o comércio no Pede Sul", arquivo: "pedesul_filme_comercio.mp4", deitado: "pedesul_filme_comercio_deitado.mp4", min: "1:47" },
      { titulo: "Para donos de loja", arquivo: "pedesul_donos_de_loja.mp4", soDeitado: true, min: "0:53" },
      { titulo: "Para os clientes", arquivo: "pedesul_clientes.mp4", deitado: "pedesul_clientes_deitado.mp4", min: "0:32" }
    ]
  },
  {
    id: "proprio", nome: "Delivery Próprio", para: "Restaurantes com marca própria", ramo: "Comércio",
    frase: "App de delivery com o nome, a logo e o endereço do restaurante. Aluguel a partir de R$ 149,90 ou compra.",
    url: "https://rmd-pedesul.github.io/delivery-proprio.html",
    demo: "https://rmd-aterrisse.github.io/",
    cor: "#0e7c86", sigla: "DP",
    mensagem: "Conheça o Delivery Próprio da RMD: um app de delivery com o nome do seu restaurante, sem comissão.",
    videos: [
      { titulo: "Exemplo: Aterrisse Delivery", arquivo: "delivery_proprio_aterrisse.mp4", soDeitado: true, min: "1:20" }
    ]
  },
  {
    id: "neurotrilha", nome: "NeuroTrilha", para: "Clínicas e psicólogos", ramo: "Saúde",
    frase: "Avaliação cognitiva adaptativa no tablet, com relatório, devolutiva e exercícios em casa. Ferramenta complementar.",
    url: "https://rmd-neurotrilha.github.io/para-clinicas.html",
    demo: "https://rmd-neurotrilha.github.io/apresentacao.html",
    cor: "#2563a8", sigla: "NT",
    mensagem: "Conheça o NeuroTrilha: avaliação cognitiva no tablet que se adapta a cada criança. Teste grátis por 14 dias.",
    videos: [
      { titulo: "NeuroTrilha: divulgação", arquivo: "neurotrilha.mp4", deitado: "neurotrilha_deitado.mp4", min: "2:15" }
    ]
  },
  {
    id: "pontoface", nome: "RMD PontoFace", para: "Empresas", ramo: "Empresas",
    frase: "Controle de presença pelo celular do funcionário, com rosto e localização. A partir de R$ 59,90 por mês.",
    url: "https://rmd-vendas.github.io/p/pontoface.html", pagina: "p/pontoface.html",
    cor: "#6d28d9", sigla: "PF",
    mensagem: "Conheça o RMD PontoFace: controle de presença pelo celular do funcionário, com rosto e localização.",
    videos: [
      { titulo: "PontoFace: divulgação", arquivo: "pontoface.mp4", deitado: "pontoface_deitado.mp4", min: "1:55" }
    ]
  },
  {
    id: "atendimento", nome: "RMD Atendimento", para: "Empresas que atendem por mensagem", ramo: "Empresas",
    frase: "Conversas com clientes, robô de respostas, orçamentos e agenda num lugar só. A partir de R$ 79,90 por mês.",
    url: "https://rmd-vendas.github.io/p/atendimento.html", pagina: "p/atendimento.html",
    cor: "#0b7a5a", sigla: "AT",
    mensagem: "Conheça o RMD Atendimento: conversas, orçamentos e agenda da sua empresa num lugar só.",
    videos: []
  },
  {
    id: "audiolab", nome: "RMD AudioLab", para: "Igrejas, escolas de música e professores", ramo: "Música e igrejas",
    frase: "Treinamento de som, voz e regência, com treino em casa e certificado. A partir de R$ 99,90 por mês.",
    url: "https://rmd-vendas.github.io/p/audiolab.html", pagina: "p/audiolab.html",
    cor: "#0f8fb3", sigla: "AL",
    mensagem: "Conheça o RMD AudioLab: treinamento de som, voz e regência, com treino em casa pelo celular.",
    videos: [
      { titulo: "AudioLab: apresentação", arquivo: "audiolab_apresentacao.mp4", deitado: "audiolab_apresentacao_deitado.mp4", min: "4:00" },
      { titulo: "Conhecendo o Som: para pastores", arquivo: "conhecendo_o_som_pastores.mp4", deitado: "conhecendo_o_som_pastores_deitado.mp4", min: "1:26" },
      { titulo: "Conhecendo o Som: para levitas", arquivo: "conhecendo_o_som_levitas.mp4", deitado: "conhecendo_o_som_levitas_deitado.mp4", min: "1:43" },
      { titulo: "Treino em casa (para alunos)", arquivo: "audiolab_treino_em_casa.mp4", deitado: "audiolab_treino_em_casa_deitado.mp4", min: "6:25" }
    ]
  },
  {
    id: "church", nome: "RMD Church", para: "Igrejas", ramo: "Música e igrejas",
    frase: "Membros, presença nos cultos e mensagens pelo WhatsApp da própria igreja. A partir de R$ 49,90 por mês.",
    url: "https://rmd-vendas.github.io/p/church.html", pagina: "p/church.html",
    cor: "#7a3b8f", sigla: "CH",
    mensagem: "Conheça o RMD Church: gestão da igreja e comunicação com os membros.",
    videos: []
  },
  {
    id: "obra360", nome: "Obra 360", para: "Obras e reformas", ramo: "Obras e casa",
    frase: "Orçamentos, obras, diário com fotos, materiais, equipe e financeiro no celular. A partir de R$ 59,90 por mês.",
    url: "https://rmd-vendas.github.io/p/obra360.html", pagina: "p/obra360.html",
    cor: "#c2660c", sigla: "O3",
    mensagem: "Conheça o Obra 360: gestão de obras e reformas no celular.",
    videos: []
  },
  {
    id: "orcavidros", nome: "RMD Orça-Vidros", para: "Vidraçarias", ramo: "Obras e casa",
    frase: "Orçamento de vidros com desenho de cada peça, cortes, peso e roldanas, manutenção, ordem de serviço e recibo. A partir de R$ 39,90 por mês.",
    url: "https://rmd-vendas.github.io/p/orcavidros.html", pagina: "p/orcavidros.html",
    cor: "#0ea5c6", sigla: "OV",
    mensagem: "Conheça o RMD Orça-Vidros: orçamento de vidros com desenho de cada peça, no celular e no computador. Teste grátis por 7 dias.",
    videos: [
      { titulo: "Orça-Vidros: apresentação para vidraceiros", arquivo: "orcavidros_apresentacao.mp4", deitado: "orcavidros_apresentacao_deitado.mp4", min: "1:32" },
      { titulo: "Orça-Vidros: a loja e a equipe conectadas", arquivo: "orcavidros_loja_e_equipe.mp4", deitado: "orcavidros_loja_e_equipe_deitado.mp4", min: "1:36" }
    ]
  },
  {
    id: "juridico", nome: "RMD Jurídico", para: "Advogados e escritórios", ramo: "Empresas",
    frase: "Processos com andamentos automáticos, intimações do DJEN, prazos em dias úteis com dupla checagem, peças com IA, controle de horas, relatórios, financeiro e portal do cliente com assinatura. Planos: Solo R$ 129,90 (2 acessos), Escritório R$ 219,90 (5 acessos) e Banca R$ 389,90 (10 acessos) por mês.",
    url: "https://rmd-estudo.github.io/estudo-estatistico/juridico/instalar.html?v=2", demo: "https://rmd-estudo.github.io/estudo-estatistico/juridico/",
    cor: "#5b6cff", sigla: "JU",
    mensagem: "Conheça o RMD Jurídico: processos, intimações, prazos, peças com IA e portal do cliente para o seu escritório, no celular e no computador. Teste grátis por 7 dias.",
    videos: [
      { titulo: "RMD Jurídico: apresentação (celular, em pé)", arquivo: "juridico_apresentacao.mp4", min: "1:55" },
      { titulo: "RMD Jurídico: apresentação (computador, deitado)", arquivo: "juridico_apresentacao_deitado.mp4", soDeitado: true, min: "1:55" }
    ]
  },
  {
    id: "redevidro", nome: "RMD Rede Vidro", para: "Têmperas e distribuidoras", ramo: "Obras e casa",
    frase: "Portal das têmperas, distribuidoras e fornecedores de alumínio: avisos na tela dos vidraceiros, pedidos de corte e atendimento com equipe. A partir de R$ 129,90 por mês.",
    url: "https://rmd-vendas.github.io/p/redevidro.html", pagina: "p/redevidro.html",
    cor: "#14b8a6", sigla: "RV",
    mensagem: "Conheça a RMD Rede Vidro: sua têmpera ou distribuidora ligada aos vidraceiros, com avisos, pedidos de corte e atendimento com equipe. Teste grátis por 15 dias.",
    videos: [
      { titulo: "Rede Vidro: apresentação para têmperas e distribuidoras", arquivo: "redevidro_apresentacao.mp4", deitado: "redevidro_apresentacao_deitado.mp4", min: "1:44" }
    ]
  },
  {
    id: "automacao", nome: "RMD Automação", para: "Casas e escritórios", ramo: "Obras e casa",
    frase: "Os aparelhos da casa num painel só, no celular, no tablet ou no computador. Pacotes a partir de R$ 1.490.",
    url: "https://rmd-vendas.github.io/p/automacao.html", pagina: "p/automacao.html",
    cor: "#1d6fd8", sigla: "AU",
    mensagem: "Conheça a RMD Automação: sua casa inteligente num painel só.",
    videos: []
  },
  {
    id: "beta", nome: "Beta", para: "Assistente com voz", ramo: "Assistentes",
    frase: "Assistente virtual que conversa por voz e ajuda a usar o celular. A partir de R$ 29,90 por mês.",
    url: "https://rmd-vendas.github.io/p/beta.html", pagina: "p/beta.html",
    cor: "#d63384", sigla: "BE",
    mensagem: "Conheça a Beta: assistente virtual com voz.",
    videos: []
  },
  {
    id: "secretaria", nome: "RMD Secretária", para: "Quem marca compromisso pelo WhatsApp", ramo: "Assistentes",
    frase: "Acha os compromissos no WhatsApp, guarda na agenda e envia mensagens por voz. R$ 39,90 por mês.",
    url: "https://rmd-vendas.github.io/p/secretaria.html", pagina: "p/secretaria.html",
    cor: "#b4472f", sigla: "SE",
    mensagem: "Conheça a RMD Secretária: uma secretária no seu WhatsApp.",
    videos: []
  },
  {
    id: "libras", nome: "RMD Libras", para: "Acessibilidade", ramo: "Assistentes", embreve: true,
    frase: "Tradutor entre a Libras e o português, com avatar. Em desenvolvimento.",
    url: "https://rmd-vendas.github.io/p/libras.html", pagina: "p/libras.html",
    cor: "#2f855a", sigla: "LI",
    mensagem: "Em breve: RMD Libras, tradutor entre a Libras e o português.",
    videos: []
  }
];

window.RMD_PLANOS_INTERNOS = [
  { nome: "Plano de vendas do delivery", sobre: "Pede Sul e Delivery Próprio: concorrência, preços, promoções, lucro, passo a passo e mensagens",
    url: "https://claude.ai/artifact/4C2XRYS67bhw6jeC11feNr" },
  { nome: "Plano de vendas do NeuroTrilha", sobre: "Regras, concorrência, preços, promoções, lucro, passo a passo e mensagens",
    url: "https://claude.ai/artifact/2aUMUvaHdxcjgozuP5dzRG" },
  { nome: "Preços dos outros sistemas", sobre: "PontoFace, Atendimento, AudioLab, Church, Obra 360, Automação, Beta e Secretária: mercado, preços, custos e lucro",
    url: "https://claude.ai/artifact/H2AG4M3FAozhRGj2eVkPJc" }
];

window.RMD_WHATSAPP = "(79) 98865-3766";
