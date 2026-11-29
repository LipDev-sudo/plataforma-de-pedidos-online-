# Mesaora

**Do cardápio ao pedido, direto.**

Mesaora é uma demonstração funcional de cardápio digital e gestão da jornada de pedidos para restaurantes, lanchonetes e pequenos deliveries. O produto é apresentado por meio do **Forno da Vila**, uma pizzaria artesanal fictícia com menu, linguagem e dados consistentes.

[Abrir demonstração](https://cardapio-achse.vercel.app/) · [Ver portfólio](https://lipdev.vercel.app/)

![Mesaora em desktop](docs/screenshots/mesaora-desktop.png)

> Este é um produto demonstrativo. Nenhum pedido ou pagamento real é processado.

## Proposta do produto

Mesaora organiza uma experiência direta entre o restaurante e o cliente: descoberta do cardápio, personalização do item, carrinho, checkout e acompanhamento do pedido no mesmo fluxo. A interface prioriza o uso no celular sem perder clareza em telas maiores.

## Fluxo demonstrado

1. explore ou pesquise o cardápio do Forno da Vila;
2. escolha uma pizza e seus complementos;
3. revise quantidades e valores no carrinho;
4. informe um endereço fictício e uma forma de pagamento;
5. confirme o pedido simulado;
6. acompanhe os estados `Preparando`, `A caminho` e `Entregue`;
7. repita um pedido concluído.

Carrinho e pedidos são persistidos no `localStorage` do navegador. Os dados podem ser removidos limpando os dados do site.

![Acompanhamento do pedido demonstrativo](docs/screenshots/mesaora-acompanhamento.png)

## Identidade

- **Produto:** Mesaora;
- **Slogan:** Do cardápio ao pedido, direto.;
- **Restaurante demonstrativo:** Forno da Vila;
- **Público:** restaurantes, lanchonetes e pequenos deliveries;
- **Tom:** acolhedor, direto e operacional;
- **Direção visual:** papel quente, vermelho de forno, tipografia limpa e estados semânticos de alto contraste.

## Tecnologias

- React 18;
- TypeScript;
- Vite 6;
- React Router 7;
- Tailwind CSS 4;
- Lucide React;
- Playwright, ESLint e GitHub Actions.

## Executar localmente

Requisitos: Node.js 22 e npm.

```bash
git clone https://github.com/LipDev-sudo/plataforma-de-pedidos-online-.git
cd plataforma-de-pedidos-online-
npm ci
npm run dev
```

## Validações

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

Os testes percorrem o fluxo completo em `1440×900` e `390×844`, verificando persistência, mudança de status, repetição do pedido, navegação por teclado, links, metadata, erros de console e overflow horizontal.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Desktop](docs/screenshots/mesaora-desktop.png) | ![Mobile](docs/screenshots/mesaora-mobile.png) |

## Implantação para um cliente

Na demonstração (`demonstracao: true`), o botão "Ver onde entra sua marca" mostra etiquetas sobre a logo, o nome, a capa, o cardápio, a taxa de entrega, as formas de pagamento e o WhatsApp. Com `demonstracao: false` elas não aparecem.

O pedido é montado no site e enviado ao WhatsApp do restaurante, sem comissão por pedido e sem servidor próprio.

1. Copie o repositório para um novo projeto do cliente.
2. Em [`src/restaurante.ts`](src/restaurante.ts): troque `demonstracao` para `false` e preencha nome, marca, capa, `whatsapp` (só dígitos, com 55 e DDD), cores, taxa de entrega, formas de pagamento, SEO e rodapé. O `index.html` é preenchido a partir desse arquivo no build.
3. Em [`src/app/data/menu-data.ts`](src/app/data/menu-data.ts): cadastre categorias (`categoryNames`) e itens, com fotos próprias do cliente em `public/`.
4. Troque `public/favicon.svg` e, se houver, `robots.txt` e `sitemap.xml` pelo domínio do cliente.
5. Rode `npm run typecheck && npm run lint && npm run build` e publique a pasta `dist/` numa hospedagem estática que permita uso comercial (por exemplo Cloudflare Pages; o plano gratuito da Vercel não permite). Configure o redirecionamento de todas as rotas para `index.html`.

Com `demonstracao: false`, a simulação de preparo e entrega some: o andamento do pedido é combinado pelo WhatsApp. Os testes de ponta a ponta usam o cardápio de demonstração.

## Limites da demonstração

- não há autenticação, API, banco de dados ou painel administrativo;
- pagamentos são apenas opções visuais;
- estoque, entrega e mudança de status são simulados localmente;
- imagens do cardápio são carregadas de fontes externas.

## Autor

Hamilton Felipe Soares da Silva · [GitHub](https://github.com/LipDev-sudo) · [LinkedIn](https://www.linkedin.com/in/hamilton-felipe-875054383/)

## Licença

Distribuído sob a [licença MIT](LICENSE).

## Painel do restaurante (`/admin`)

O restaurante atualiza o cardápio sozinho, sem mexer no código:

- **Hoje:** "Fechar agora" e "Esgotado hoje", que valem na hora.
- **Cardápio:** itens com foto, preço, categoria e opções (tamanhos, adicionais), categorias e a ordem delas.
- **Horários:** um horário por dia da semana. Fora dele o cardápio continua visível, mas não aceita pedidos.
- **Entrega e pagamento:** taxa, entrega grátis acima de um valor e formas de pagamento.
- **Restaurante:** nome, WhatsApp, cor, logo e capa.

`src/restaurante.ts` e `src/app/data/menu-data.ts` viram o cardápio inicial de cada implantação. Depois do primeiro "Salvar", vale o que está gravado no servidor.

Na demonstração (`demonstracao: true`) o painel funciona, mas as alterações ficam só no navegador de quem está testando.

### Hospedagem no Cloudflare Pages (sem custo)

O painel grava pelas funções em `functions/api`, que rodam no Cloudflare Pages com o KV gratuito.

1. Crie o projeto em **Workers & Pages → Create → Pages**, ligado a este repositório. Use o comando de build `npm run build` e a pasta `dist`.
2. Em **Storage & Databases → KV**, crie um namespace (por exemplo `cardapio-nome-do-cliente`).
3. No projeto Pages, em **Settings → Bindings**, adicione um **KV namespace** com o nome de variável `CARDAPIO`, apontando para o namespace criado.
4. Em **Settings → Variables and Secrets**, crie o segredo `ADMIN_SENHA` com a senha do painel e entregue essa senha ao restaurante.
5. Refaça o deploy e entre em `https://seu-endereco/admin`.

Sem o KV ou sem a senha, o site funciona com o cardápio inicial e o painel avisa que não está configurado.

## Testes

- `npm run test:unit`: regras (horário, taxa de entrega, validação) e funções do servidor.
- `npm test`: Playwright, inclusive o painel em `tests/e2e/painel.spec.ts`.
