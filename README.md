# Painel Saeb e SARESP por escola

Página de consulta dos resultados do Saeb 2021, 2023 e 2025 e do SARESP 2024 e 2025 por escola estadual de uma regional de ensino (URE) de São Paulo.

- `index.html`: a página (visão geral, prioridades e uma página por escola).
- `dados.js` e `matriz.js`: dados e matrizes do Saeb.
- `dados-saresp.js`, `matriz-saresp.js` e `escola-saresp.js`: dados, matriz e telas do SARESP.
- `jornada.js`: lista das escolas PEI e regra que compara só escolas da mesma jornada.

Visão geral e prioridades: `#geral` e `#prioridades` (Saeb), `#geral-saresp` e `#prioridades-saresp` (SARESP).

Endereços por escola: `#escola-INEP` (Saeb), `#saresp-INEP` (SARESP) e `#plano-INEP` (plano de ação).

É um site estático. Funciona em qualquer hospedagem de arquivos (GitHub Pages, Netlify, Cloudflare Pages ou servidor próprio), sem instalação.

## Fonte e critérios

- Dados públicos do Boletim da Escola, no Sistema Saeb do Inep (https://saeb.inep.gov.br/saeb/), resultados finais, coletados em 28/12/2026.
- Os níveis Abaixo do Básico, Básico, Adequado e Avançado seguem a classificação do SARESP (Seduc-SP), aplicada à escala do Saeb. O Inep não adota essa classificação.
- "Zona de fronteira" é a parte do Básico nos 25 pontos anteriores ao Adequado. As contagens de estudantes são estimativas (percentual do nível vezes presentes).
- SARESP: microdados da Seduc-SP (cópia pública em https://zenodo.org/records/22145688), agregados por escola e por turma, com mínimo de 10 estudantes.
- Não há dado de estudante. O resultado por turma existe só no SARESP.
