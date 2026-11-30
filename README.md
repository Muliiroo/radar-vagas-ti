# Radar de Vagas & Freelas TI — Microbloco 2

Painel web interativo desenvolvido em HTML, CSS e JavaScript puro para organizar buscas diárias tanto de **vagas fixas (CLT)** em Suporte Técnico N1 / Help Desk / Sistemas quanto de **projetos freelance** (suporte remoto, planilhas e páginas HTML/CSS/JS).

## Funcionalidades
- **Seletor de Modo (`Tudo`, `Vagas Fixas CLT` e `Somente Freelas / Projetos`)**: alterna os filtros, plataformas e modelos de proposta automaticamente.
- **Links diretos para plataformas de freela e emprego**: Workana, 99Freelas, Freelancer.com, LinkedIn (incluindo filtro de contratos/temporários), Gupy e Vagas.com.br.
- **Assistente Gemini (API Interactions `v1` + `gemini-4-hydrogen`)**:
  - **Análise de aderência (0–100%)** com saída estruturada (`response_format` em JSON Schema): extrai empresa, cargo, tipo (`CLT`/`FREELA`), categoria e modelo, além de listar pontos fortes, lacunas/alertas e perguntas estratégicas, permitindo salvar a oportunidade direto na lista de cards.
  - **Leitura opcional de links via `url_context`**: informe a URL de uma vaga ou projeto para o Gemini consultar o conteúdo antes de analisar.
  - **Proposta IA por card & refinamento multi-turno**: gere mensagens sob medida em qualquer card e refine o texto em sequência usando estado no servidor (`previous_interaction_id`), com opção de alternar entre `gemini-4-hydrogen`, `gemini-4-argon` e `gemini-4-neon`.
- **Cards de oportunidades integrados** com busca via API pública e inclusão manual de vagas ou freelas.
- **Gerador de propostas e mensagens de apresentação** com modelos dedicados para CLT e para clientes de projetos freela.
- **Timer de microfoco (25 min)** e **rastreador de envios/propostas** persistido em `localStorage` com exportação em TSV para Google Sheets.

## Como configurar o Assistente Gemini
1. Gere uma chave de API gratuita ou paga no [Google AI Studio](https://aistudio.google.com/apikey).
2. No painel, clique em **⚙️ Configurar Gemini & Perfil**, cole sua API Key e personalize seu perfil base (se desejar).
3. Por padrão ou ao desmarcar **"Lembrar chave neste navegador"**, a chave fica apenas na sessão atual (`sessionStorage`); se marcada, é salva localmente no navegador (`localStorage`) e enviada somente às chamadas diretas para `https://generativelanguage.googleapis.com/v1/interactions`.

## Como executar localmente
Abra o arquivo `index.html` diretamente no navegador (sem necessidade de build ou servidor).
