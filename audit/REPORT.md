# Auditoria Lighthouse — Kurio

Data da execução: 27/11/2026. Ferramenta: Lighthouse 13.6.0. Node: v24.12.0. Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`. Ambiente: Windows, build Vite de produção servida por `npm.cmd run preview -- --host 127.0.0.1 --port 4173`, MSW habilitado e cenário `success`. Foram feitas três medições independentes por página e perfil; a mediana é a execução central após ordenar os resultados.

## Resultados

| Página/perfil | Performance | Accessibility | Best Practices | SEO | LCP mediano | CLS mediano | TBT mediano |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início / desktop | 97 | 91 | 96 | 75 | 1,243 ms | 0,0116 | 0 ms |
| Início / mobile | 80 | 84 | 96 | 75 | 4,119 ms | 0 | 293,5 ms |
| Detalhe / desktop | 100 | 96 | 96 | 82 | 560 ms | 0,00002 | 0 ms |
| Detalhe / mobile | 90 | 96 | 96 | 82 | 1,553 ms | 0 | 397 ms |

Metas solicitadas: Performance ≥90, Accessibility ≥95, Best Practices ≥95 e SEO ≥90. As metas foram atingidas integralmente em Best Practices; Performance também foi atingida no desktop e no detalhe mobile. Accessibility ficou abaixo no Início e SEO ficou abaixo em todas as combinações.

## Diagnóstico

- SEO: faltam `meta description` e `robots.txt` válido; o fallback SPA está sendo servido como HTML para `robots.txt`. Isso explica as notas 75/82.
- Accessibility: o documento não expõe um landmark `<main>`; o menu mobile não possui nome acessível; imagens promocionais não têm `alt`; há ordem de headings inconsistente. Isso explica o Início com 91 desktop e 84 mobile.
- Performance mobile: o Início tem LCP mediano de 4,119 s e TBT de 293,5 ms. A causa principal é a página longa com catálogo, promoções, diário, rodapé e bundle inicial de aproximadamente 959 kB (330 kB gzip), além da fonte remota Space Mono render-blocking.
- Detalhe mobile: Performance mediana 90, com TBT de 397 ms; o bundle inicial e a execução do React continuam sendo o principal custo.
- Console: Lighthouse registrou `favicon.ico` 404 e falha do handshake WebSocket no preview estático. O segundo é uma limitação do transporte Socket.IO simulado pelo MSW no servidor Vite preview, não uma simplificação da aplicação.
- Source maps: o build de produção não publica mapas para o bundle grande; isso afeta o diagnóstico (`valid-source-maps`), mas não altera a medição de LCP/CLS/TBT.

## Artefatos

- Configuração versionada: [lighthouse-settings.json](./lighthouse-settings.json)
- Resumo JSON com todas as execuções: [summary.json](./results/summary.json)
- HTML Início desktop: [home-desktop-1.report.html](./results/home-desktop-1.report.html)
- HTML Início mobile: [home-mobile-1.report.html](./results/home-mobile-1.report.html)
- HTML Detalhe desktop: [detail-desktop-1.report.html](./results/detail-desktop-1.report.html)
- HTML Detalhe mobile: [detail-mobile-1.report.html](./results/detail-mobile-1.report.html)

Cada combinação possui três pares HTML/JSON em `audit/results/`, além do resumo consolidado. O comando reprodutível é `npm.cmd run audit:lighthouse`; ele exige o build e o preview disponíveis na porta 4173.
