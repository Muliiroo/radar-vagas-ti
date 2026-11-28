# Radar de Vagas TI — Microbloco 2

Painel web interativo desenvolvido em HTML, CSS e JavaScript puro para organizar buscas diárias de vagas em **Suporte Técnico N1**, **Help Desk** e **Suporte a Sistemas / Implantação**, com filtros por recência, geração de mensagens personalizadas e rastreador de candidaturas.

## Funcionalidades
- **Filtros por frente, localidade e recência (24h, 3d, 7d)** para os principais portais de emprego (LinkedIn, Gupy, Vagas.com.br, Indeed e InfoJobs).
- **Cards de oportunidades integrados** com busca via API pública e inclusão manual de vagas.
- **Gerador de mensagem de apresentação** preenchida automaticamente com empresa e cargo.
- **Timer de microfoco (25 min)** e **rastreador de candidaturas** persistido em `localStorage` com exportação em TSV para Google Sheets.

## Como executar localmente
Abra o arquivo `index.html` diretamente no navegador.

## Tecnologias
- HTML5
- CSS3
- JavaScript (Vanilla JS + LocalStorage + Fetch API)
