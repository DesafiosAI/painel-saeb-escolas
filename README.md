# Painel Saeb e SARESP por escola

Página de consulta dos resultados do Saeb 2021, 2023 e 2025 e do SARESP 2024 e 2025 por escola estadual de uma regional de ensino (URE) de São Paulo.

- `index.html`: a página (visão geral, prioridades e uma página por escola).
- `dados.js` e `matriz.js`: dados e matrizes do Saeb.
- `dados-saresp.js`, `matriz-saresp.js` e `escola-saresp.js`: dados, matriz e telas do SARESP.
- `jornada.js`: lista das escolas PEI e regra que compara só escolas da mesma jornada.

Visão geral e prioridades: `#geral` e `#prioridades` (Saeb), `#geral-saresp` e `#prioridades-saresp` (SARESP).

Endereços por escola: `#escola-INEP` (Saeb), `#saresp-INEP` (SARESP) e `#plano-INEP` (plano de ação).

É um site estático. Funciona em qualquer hospedagem de arquivos (GitHub Pages, Netlify, Cloudflare Pages ou servidor próprio), sem instalação.

## Créditos dos dados

- Saeb: Inep, Boletim da Escola, [Sistema Saeb](https://saeb.inep.gov.br/saeb/), resultados finais, coletados em 28/12/2026. As médias de 2025 foram conferidas com as planilhas do Ideb 2025 por escola. As descrições das habilidades por nível são texto do Inep.
- SARESP: microdados de 2024 e 2025 da Secretaria da Educação do Estado de São Paulo, obtidos da cópia em https://zenodo.org/records/22145688 (licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Foram agregados por escola e por turma. Das 498 médias por escola, 487 coincidem com as oficiais até a primeira casa decimal e 11 diferem em no máximo 0,6 ponto, conforme as médias reproduzidas em https://github.com/pedrosoale/tempo-docente.
- Matrizes do Saeb: Inep, [Língua Portuguesa](https://download.inep.gov.br/educacao_basica/prova_brasil_saeb/menu_do_professor/o_que_cai_nas_provas/Matriz_de_Referencia_de_Lingua_Portuguesa.pdf) e [Matemática](https://download.inep.gov.br/educacao_basica/prova_brasil_saeb/menu_do_professor/o_que_cai_nas_provas/Matriz_de_Referencia_de_Matematica.pdf), consultadas em 29/12/2026.
- Matrizes do SARESP: Seduc-SP, Matrizes de Referência para a Avaliação, Documento Básico, 2009, transcritas da [cópia mantida pela USP](https://fep.if.usp.br/~profis/arquivo/avaliacao/saresp/MR_DocBasico_2019.pdf). Sobre o 2º ano: [publicação do SARESP 2021](https://saresp.vunesp.com.br/2021/resultadoslp2ef.html).
- Escolas PEI: Seduc-SP, [Transparência Educação](https://transparencia.educacao.sp.gov.br/Home/Programas), consultado em 29 e 31/12/2026.
- Inse por escola: Inep, [Inse 2023](https://download.inep.gov.br/informacoes_estatisticas/indicadores_educacionais/2023/nivel_socioeconomico/INSE_2023_escolas.xlsx). Horas-aula diárias: Inep, Indicadores Educacionais, Censo Escolar 2021 a 2025.

## Critérios

- Os níveis Abaixo do Básico, Básico, Adequado e Avançado seguem a classificação do SARESP (Seduc-SP), aplicada à escala do Saeb. O Inep não adota essa classificação.
- "Zona de fronteira" é a parte do Básico nos 25 pontos anteriores ao Adequado. No Saeb, as contagens de estudantes são estimativas (percentual do nível vezes presentes).
- Não há dado de estudante. O resultado por turma existe só no SARESP, com mínimo de 10 estudantes.
