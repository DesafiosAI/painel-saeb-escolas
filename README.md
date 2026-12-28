# Painel Saeb por escola

Página de consulta dos resultados finais do Saeb 2021, 2023 e 2025 por escola estadual de uma regional de ensino (URE) de São Paulo.

- `index.html`: a página (visão geral, prioridades e uma página por escola).
- `dados.js`: os dados usados pela página.

É um site estático. Funciona em qualquer hospedagem de arquivos (GitHub Pages, Netlify, Cloudflare Pages ou servidor próprio), sem instalação.

## Fonte e critérios

- Dados públicos do Boletim da Escola, no Sistema Saeb do Inep (https://saeb.inep.gov.br/saeb/), resultados finais, coletados em 28/12/2026.
- "Adequado" usa os cortes do Todos Pela Educação: 200, 275 e 300 pontos em Língua Portuguesa e 225, 300 e 350 em Matemática (5º ano, 9º ano e Ensino Médio). O Inep não define corte oficial de adequação.
- "Zona de fronteira" é o nível da escala imediatamente abaixo do corte. As contagens de estudantes são estimativas (percentual do nível vezes presentes).
- Não há dado de estudante ou de turma: o boletim só divulga resultados agregados por escola.
