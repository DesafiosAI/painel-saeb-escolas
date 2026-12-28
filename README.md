# Painel Saeb por escola

Página de consulta dos resultados finais do Saeb 2021, 2023 e 2025 por escola estadual de uma regional de ensino (URE) de São Paulo.

- `index.html`: a página (visão geral, prioridades e uma página por escola).
- `dados.js`: os dados usados pela página.

É um site estático. Funciona em qualquer hospedagem de arquivos (GitHub Pages, Netlify, Cloudflare Pages ou servidor próprio), sem instalação.

## Fonte e critérios

- Dados públicos do Boletim da Escola, no Sistema Saeb do Inep (https://saeb.inep.gov.br/saeb/), resultados finais, coletados em 28/12/2026.
- Os níveis Abaixo do Básico, Básico, Adequado e Avançado seguem a classificação do SARESP (Seduc-SP), aplicada à escala do Saeb. O Inep não adota essa classificação.
- "Zona de fronteira" é a parte do Básico nos 25 pontos anteriores ao Adequado. As contagens de estudantes são estimativas (percentual do nível vezes presentes).
- Não há dado de estudante ou de turma: o boletim só divulga resultados agregados por escola.
