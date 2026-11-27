# Analytics & BI / HTML

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Plataforma de analytics de produto em HTML + Tailwind: site público e produto com visão geral (usuários ativos, sessões, conversão, receita) e seletor de período, construtor de funil que monta as etapas a partir dos eventos, matriz de retenção por coorte, catálogo de eventos com sparkline, segmentos com construtor de condições, relatórios agendados e alertas por métrica. Os KPIs saem das séries, então gráfico e número nunca divergem. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Construtor de funil sobre os eventos
- Matriz de retenção por coorte
- Segmentos com construtor de condições
- Relatórios agendados e alertas
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Visão geral: KPIs e série por período
- Funil: Etapas e queda
- Coortes: Matriz de retenção
- Segmentos: Construtor de condições

## Stack

- HTML5
- JavaScript
- Tailwind CSS v4
- ApexCharts

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `analista@prisma.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.
Gera as páginas e assets otimizados em `dist/`. Os arquivos HTML também funcionam servidos direto por qualquer servidor estático.

## Estrutura do projeto

```
17 HTML pages at the root
assets/
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- React 19: https://github.com/danilo62x/analytics-react
- Vue 3: https://github.com/danilo62x/analytics-vue3
- Angular 19: https://github.com/danilo62x/analytics-angular
- Laravel 11: https://github.com/danilo62x/analytics-laravel

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
