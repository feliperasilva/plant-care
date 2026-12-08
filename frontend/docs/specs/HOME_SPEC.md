# PlantCare — Especificação da Home

## 1. Objetivo e escopo

Este documento consolida a especificação visual e funcional da Home do PlantCare, cruzando a análise do Figma com o estado atual do frontend e com o escopo do produto descrito em [`SPEC.md`](../../SPEC.md).

O documento orienta uma implementação futura da rota inicial, sem implementar componentes, navegação, integração com backend ou dados persistentes. Valores demonstrativos do frame não devem ser tratados como dados reais.

A Home apresenta um resumo do jardim, cuidados previstos para hoje, uma floricultura demonstrativa, uma recomendação patrocinada, um resumo do clima e uma ação de cadastro de planta. A presença de floriculturas e publicidade na tela precisa ser validada com o produto: esses itens não constam entre as funcionalidades essenciais de [`SPEC.md`](../../SPEC.md).

## 2. Referência visual e convenções

- **Frame:** `67:3`.
- **Dimensões:** 390 × 1370 px do design. Esses valores não são pixels físicos de um dispositivo.
- **Estado analisado:** posição inicial da tela.
- **Fonte visual:** análise integral do Figma fornecida para esta tarefa.

Neste documento:

- **Medido** indica dimensões ou posições reportadas como medidas no frame.
- **Calculado** indica conversões ou razões derivadas desses valores, como pixels de entrelinha e contraste.
- **Observado** indica texto, aparência ou comportamento visível/configurado no protótipo.
- **Hipótese** indica uma interpretação não confirmada; não é requisito de implementação.
- Os valores hexadecimais são transcritos da análise visual. Como ela não os classifica individualmente como medidos ou calculados, eles devem ser revalidados diretamente no Figma antes de uma implementação pixel-perfect.

Há destinos de navegação que aparecem em branco na análise fornecida (“Abre …” e “Existe uma tela …”). Esta especificação os mantém como **destino não identificado**; não infere rotas ou nomes de telas.

## 3. Estrutura da tela

A tela é composta por três regiões irmãs:

1. Cabeçalho fora da área rolável.
2. Conteúdo central com rolagem vertical.
3. Navegação inferior fora da área rolável.

Cabeçalho e navegação não são sobreposições sobre o conteúdo. O botão “Adicionar planta” pertence ao conteúdo rolável, não é fixo.

### 3.1 Regiões e ordem

| Ordem | Região/seção | Posição e dimensão reportadas | Conteúdo e organização |
|---|---|---|---|
| 1 | Respiro superior | `y=0`, altura 44 px | Espaço sem relógio, sinal ou bateria desenhados. |
| 2 | Cabeçalho | `y=44`, 390 × 177 px | Linha da marca com 105 px de altura; assinatura de 132 × 105 px centralizada e sino de 44 × 44 px no canto superior direito. Após 12 px, saudação e mensagem, separadas por 8 px. |
| 3 | Resumo do jardim | `y=241`, 342 × 117 px | Título “Visão geral do jardim” e duas métricas em colunas equivalentes. Padding de 16 px; 12 px entre título e métricas; 4 px entre número e legenda. |
| 4 | Cuidados de hoje | `y=378`, 342 × 209 px | Título à esquerda, “2 pendentes” à direita e dois cards de 80 px, separados por 12 px. |
| 5 | Floriculturas | `y=607`, 342 × 155 px | Título e “Ver todas” na mesma linha de 44 px; card de loja e legenda demonstrativa abaixo. |
| 6 | Recomendação patrocinada | `y=782`, 342 × 281 px | Título, rótulo “PUBLICIDADE” e card de produto patrocinado. |
| 7 | Clima | `y=1083`, 342 × 96 px | Ícone de clima, três linhas de texto e chevron. |
| 8 | Ação principal | `y=1199`, 342 × 52 px | Botão de largura total “Adicionar planta”, com ícone de adição. |
| 9 | Navegação inferior | `y=1288`, 390 × 82 px | Cinco destinos de larguras iguais e divisor superior de 1 px. |

### 3.2 Área rolável

- A área central começa em `y=221` e mede 390 × 1067 px no frame.
- O conteúdo dessa área mede 1054 px de altura, incluindo 20 px de padding superior e 24 px de padding inferior.
- No frame analisado, o conteúdo cabe e deixa 13 px de folga; não há excedente vertical para rolar.
- A rolagem vertical continua sendo necessária quando o viewport ou o conteúdo real causar excedente.
- A coluna e os cards usam margens laterais de 24 px: a largura útil observada é 342 px.
- O intervalo entre as seções do conteúdo é 20 px.

### 3.3 Árvore visual proposta

```text
Home
├── Cabeçalho fixo da rota
├── Conteúdo rolável
│   ├── Resumo do jardim
│   ├── Cuidados de hoje
│   ├── Floriculturas
│   ├── Recomendação patrocinada
│   ├── Clima
│   └── Adicionar planta
└── Navegação inferior do aplicativo
```

O cabeçalho deve permanecer fora do `ScrollView`; a navegação inferior deve continuar sob responsabilidade do layout/navegador, também fora da rolagem.

## 4. Especificação das seções

### 4.1 Cabeçalho

- Fundo principal `#FAFAF7`.
- Assinatura “PlantCare”: símbolo vetorial de duas folhas acima do nome, dimensões totais observadas de 132 × 105 px, centralizada na linha superior.
- Botão do sino no canto superior direito: 44 × 44 px, raio 12 px, contorno de 1 px, ícone de 22 × 22 px e ponto de 6 × 6 px.
- A única versão desenhada do sino tem ponto de notificação. A condição que acende ou apaga esse ponto não foi definida.
- Saudação observada: “Bom dia, Ryon!”.
- Mensagem observada: “Vamos cuidar das suas plantas?”.
- Saudação e mensagem são alinhadas à esquerda; há 12 px após a linha da marca e 8 px entre os dois textos.
- A relação entre os 44 px superiores e a área segura do aparelho não está estabelecida.

### 4.2 Resumo do jardim

- Título: “Visão geral do jardim”.
- Card: 342 × 117 px, raio 16 px, contorno de 1 px incluído, padding 16 px.
- Métricas observadas: “08 plantas cadastradas” e “02 tarefas para hoje”.
- Duas colunas de 134,5 px cada.
- Divisor vertical: 1 × 44 px; há 20 px livres de cada lado.
- Números: 28 px, peso 700, entrelinha de 120%.
- Não foi definida a regra de zeros à esquerda para dados dinâmicos. “08” e “02” são os textos mostrados no frame, não uma regra de formatação confirmada.

### 4.3 Cuidados de hoje

- Título: “Cuidados de hoje”.
- Indicador: “2 pendentes”.
- Cards separados por 12 px; cada card mede 342 × 80 px, com raio 16 px, padding de 12 px e gap horizontal de 12 px.
- Cada card contém foto de 50 × 52 px com raio 10 px, coluna central de texto, ícone de tarefa de 16 × 16 px e chevron de 18 × 18 px em espaço de 32 × 44 px.
- Primeiro cuidado observado: “Costela-de-adão” / “Regar o solo”, com ícone de gota.
- Segundo cuidado observado: “Lírio-da-paz” / “Borrifar as folhas”, com ícone de borrifador.
- O card inteiro de Costela-de-adão é interativo no protótipo; o destino visual/nome da tela aparece em branco na análise recebida.
- A estrutura atual de `src/app/` não tem rota de detalhes de planta; a interação do card Costela-de-adão fica pendente até o destino ser definido.
- O card Lírio-da-paz não tem interação configurada, apesar do tratamento visual semelhante.

### 4.4 Floriculturas

- Linha do título: “Conheça floriculturas” e ação “Ver todas”, altura de 44 px.
- “Ver todas” ocupa 69 × 44 px.
- Card da loja: 342 × 80 px, raio 16 px, padding de 14 px vertical e 12 px horizontal, gaps de 12 px.
- Selo: 52 × 52 px, raio 12 px, com ícone de casa e broto.
- Localização com pin de 16 × 16 px.
- Seta em superfície de 36 × 36 px, raio 12 px.
- Conteúdo observado: “Casa do Broto”, “Campinas, SP” e a legenda externa “Loja demonstrativa”.
- O card inteiro da loja é interativo; o destino visual/nome da tela aparece em branco na análise recebida.
- “Ver todas” navega para uma tela de busca e redefine a busca conforme a seção 9.
- Floriculturas não aparecem como funcionalidade essencial em [`SPEC.md`](../../SPEC.md); confirmar o escopo antes de tratar a seção como requisito de produto.

### 4.5 Recomendação patrocinada

- Título: “Recomendado para seu jardim”.
- Rótulo “PUBLICIDADE”, 4 px abaixo do título.
- Há 12 px entre o rótulo e o card do produto.
- Card de produto: 342 × 226 px, raio 16 px, padding 12 px, borda de 1 px incluída nas dimensões e gaps verticais de 10 px.
- Foto do produto: 100 × 100 px, raio 10 px.
- Produto observado: “Fertilizante Orgânico Forth Jardim”.
- Floricultura parceira observada: “Floricultura Verde Vida”, acompanhada de selo circular de 24 × 24 px com iniciais “VV”.
- Descrição observada: “Nutrição equilibrada para ajudar suas plantas a crescerem mais saudáveis e bonitas.”
- Rodapé: “R$ 24,90” e botão de 166 × 44 px, raio 14 px, texto “Conhecer produto”.
- Preço e título de seção usam 18 px, peso 600 e entrelinha de 140%.
- O botão aparenta ser primário, mas não tem destino configurado.
- Publicidade, monetização, parceiro e destino do produto não estão definidos em [`SPEC.md`](../../SPEC.md). A seção exige validação de produto; não presumir link de compra ou integração comercial.

### 4.6 Clima

- Card: 342 × 96 px, raio 16 px, padding 14 px e gap horizontal de 12 px.
- Ícone de sol entre nuvens: 32 × 32 px.
- Texto: “Clima de hoje”, “24° · Parcialmente nublado” e “Ver previsão”; as três linhas têm 4 px de separação.
- Chevron de 18 × 18 px.
- O card inteiro é interativo. “Ver previsão” não possui ação separada.
- O card navega para a mesma tela que a aba “Clima”; o nome/rota da tela aparece em branco na análise recebida.
- Clima é compatível com a integração essencial prevista em [`SPEC.md`](../../SPEC.md), mas o valor e a condição mostrados são demonstrativos, não uma previsão real.

### 4.7 Ação principal

- Botão de largura total: 342 × 52 px, raio 14 px, fundo verde de ação.
- Ícone de adição de 20 × 20 px e gap de 8 px até “Adicionar planta”.
- O conjunto ícone e texto é centralizado.
- Não há interação configurada na Home. A análise cita uma tela existente, mas o nome/destino aparece em branco.
- Cadastro de plantas é essencial em [`SPEC.md`](../../SPEC.md), mas a ligação entre a Home e a tela de cadastro ainda precisa ser confirmada.

### 4.8 Navegação inferior

- Barra: 390 × 82 px, divisor superior de 1 px.
- Padding: 8 px no topo, 10 px nas laterais e 18 px na base.
- Cinco destinos de 74 × 48 px: “Início”, “Minhas plantas”, “Explorar”, “Clima” e “Perfil”.
- Ícones de 21 × 21 px, exceto a bússola de 24 × 24 px.
- Ícone/cápsula e rótulo têm 4 px de separação.
- Cápsula de 50 × 30 px, raio 16 px; preenchimento somente na aba ativa.
- “Início” está visualmente selecionada. Tocar novamente nela não tem ação configurada.
- Os rótulos e ícones inativos usam cor discreta; a seleção é indicada por cor e cápsula, não apenas por tamanho/peso do texto.
- A análise indica destinos para quatro abas, mas os nomes de tela/rotas aparecem em branco para “Minhas plantas”, “Clima” e “Perfil”; “Explorar” leva à mesma tela de busca de “Ver todas”.

## 5. Sistema visual

### 5.1 Tipografia

Todos os textos visíveis usam Inter e letter spacing de 0 px. Os tamanhos, pesos e percentuais abaixo são os reportados pela análise; os valores em pixels de entrelinha são calculados a partir dos percentuais.

| Uso observado | Peso | Tamanho | Entrelinha | Entrelinha calculada |
|---|---:|---:|---:|---:|
| Números “08” e “02” | Bold (700) | 28 px | 120% | 33,6 px |
| Marca “PlantCare” e saudação | Semi Bold (600) | 24 px | 130% | 31,2 px |
| Títulos de seção e preço | Semi Bold (600) | 18 px | 140% | 25,2 px |
| “Ver todas”, “Conhecer produto” e “Adicionar planta” | Semi Bold (600) | 14 px | 120% | 16,8 px |
| Nomes de plantas, loja e produto; título do clima | Medium (500) | 14 px | 140% | 19,6 px |
| Mensagem de boas-vindas | Regular (400) | 14 px | 150% | 21 px |
| Título do resumo, “2 pendentes” e “Ver previsão” | Medium (500) | 12 px | 140% | 16,8 px |
| Legendas das métricas, tarefas, localização, parceira, descrição e condição climática | Regular (400) | 12 px | 150% | 18 px |
| “PUBLICIDADE”, “VV” e rótulos da navegação | Medium (500) | 10 px | 140% | 14 px |
| “Loja demonstrativa” | Regular (400) | 10 px | 150% | 15 px |

“Início” usa o mesmo peso e tamanho das outras abas. O preço não usa a escala dos números do resumo.

### 5.2 Comparação com tokens atuais

Os tokens em [`src/theme/typography.ts`](../../frontend/src/theme/typography.ts) oferecem tamanhos 10, 12, 14, 18, 24 e 28 px e famílias de fonte para pesos 400, 500, 600 e 700. Portanto, tamanhos e pesos necessários estão representados.

As variantes existentes de [`Typography`](../../frontend/src/components/ui/Typography.tsx), porém, não cobrem diretamente a hierarquia toda:

- O componente oferece 28 px bold, 24 px semibold, 16 px regular, 14 px regular, 12 px regular e 14 px semibold.
- O Figma também usa 18 px semibold, 12 px medium, 10 px medium/regular e 14 px semibold com entrelinha de 120%.
- O token atual de entrelinha tem fatores 1.2, 1.5 e 1.7. O Figma usa 1.2, 1.3, 1.4 e 1.5.
- A variante `heading` aplica letter spacing de -0,5 px, diferente do letter spacing 0 px observado na Home.

Para a Home, aplicar variantes existentes somente quando coincidirem. Estilos locais da funcionalidade podem representar os pares exatos de tamanho/peso/entrelinha que faltam. Não alterar os tokens globais só para antecipar esta tela; se a implementação comprovar repetição em outras telas, justificar e propor a ampliação global em revisão própria.

### 5.3 Cores

| Cor reportada | Hex | Uso observado | Correspondência em `src/theme/colors.ts` |
|---|---|---|---|
| Verde de marca/títulos | `#1B4332` | Folha principal, marca, saudação, títulos de seção, métricas, loja, preço e ponto do sino | `primary.dark` |
| Verde de ação | `#2D6A4F` | Botões preenchidos, links, ícones de ação e aba ativa | `primary.main`, `semantic.actionPrimary` |
| Verde de destaque | `#52B788` | Folha secundária do símbolo | `primary.accent` |
| Fundo principal/texto sobre botão | `#FAFAF7` | Tela, cabeçalho, navegação, cards de cuidado e floricultura; texto/ícone sobre botão | `primary.background`, `semantic.surface`, `semantic.textInverse` |
| Superfície branca | `#FFFFFF` | Card patrocinado | Não há token branco explícito |
| Superfície neutra | `#F4F5F1` | Botão do sino e card do clima | `neutral.gray100`, `semantic.surfaceSecondary` |
| Superfície verde suave | `#E8F5EE` | Card do resumo | `green.50` |
| Verde claro de apoio | `#D8F3DC` | Borda do resumo, ícones da loja, selo “VV” e cápsula ativa | `primary.backgroundSoft`, `green.100`, `semantic.actionSecondary` |
| Texto principal de card | `#17221B` | Plantas, produto e título do clima | `neutral.gray900`, `semantic.textPrimary` |
| Texto secundário | `#414C44` | Saudação secundária, tarefas, descrição, parceira e condição climática | `neutral.gray700`, `semantic.textSecondary` |
| Texto/ícones discretos | `#59665C` | Localização, legenda da loja, publicidade e abas inativas | `neutral.gray600`, `semantic.textMuted` |
| Contorno neutro | `#D4D8D1` | Sino, cards e divisor superior da navegação | `neutral.gray300`, `semantic.border` |
| Divisor do resumo | `#B7E4C7` a 40% | Divisor entre métricas, sobre `#E8F5EE` | `green.200` |

Não há tokens globais de sucesso, alerta ou erro identificáveis nesta tela. Não criar estados de cor por analogia. `#FFFFFF` é a única superfície sem correspondência direta no tema atual; decidir entre um valor local específico do card e um token semântico global somente se necessário e justificado na implementação.

### 5.4 Bordas, raios e efeitos

- Contornos observados: 1 px. No card patrocinado, a borda é incluída nas dimensões reportadas.
- Raios: cards principais 16 px; sino e selo/seta da loja 12 px; fotos 10 px; botão e CTA do produto 14 px; cápsula da aba 16 px.
- Efeitos visíveis: nenhuma sombra, desfoque ou gradiente definido.
- As fotos de plantas e do produto devem ser assets; não substituir por preenchimentos sólidos ou cores aproximadas.

Correspondência com [`src/theme/radius.ts`](../../frontend/src/theme/radius.ts): 16 px (`xl`) e 12 px (`lg`) já existem. 10 px e 14 px não existem. A escala [`src/theme/spacing.ts`](../../frontend/src/theme/spacing.ts) oferece 4, 8, 16, 24, 32 e 64 px; gaps/paddings de 12 e 20 px não estão tokenizados. Para esta tela, preservar os valores medidos em estilos locais de feature é preferível a aumentar o tema global sem evidência de reutilização.

## 6. Componentes reutilizáveis e específicos da Home

### 6.1 Reutilizáveis verificados

| Componente | Avaliação para a Home |
|---|---|
| [`Button`](../../frontend/src/components/ui/Button.tsx) | Tem variantes primary, secondary e outline, estado disabled e papel acessível. Pode servir de base para CTAs preenchidos, mas só recebe `title`, não aceita ícone/children e não expõe estilo tipográfico interno. O botão “Adicionar planta” requer ícone; o CTA de produto usa 44 px de altura, raio 14 px e entrelinha 120%, diferentes dos estilos base. Reutilizar somente com composição/extensão estritamente necessária ou um componente local de Home; não forçar correspondência por aproximação. |
| [`Card`](../../frontend/src/components/ui/Card.tsx) | É um contêiner `View` simples com estilo customizável. Pode servir de superfície para cards. Não implementa toque/navegação; cards clicáveis devem ter um único `Pressable` envolvendo o conteúdo e manter o card como elemento visual. Sobrescrever padding e raio conforme cada card. |
| [`Typography`](../../frontend/src/components/ui/Typography.tsx) | Reutilizável para textos cuja variante coincida. A tipografia da Home inclui combinações ausentes (por exemplo, 10 px medium, 18 px semibold e 12 px medium), além de entrelinhas 130%/140%; aplicar estilo local explícito onde necessário. |

### 6.2 Componentes existentes do template que não são correspondência direta

- [`ThemedText`](../../frontend/src/components/themed-text.tsx) e [`ThemedView`](../../frontend/src/components/themed-view.tsx) consomem `Colors` de [`src/constants/theme.ts`](../../frontend/src/constants/theme.ts), uma paleta do template distinta da paleta personalizada em `src/theme/colors.ts`. Não os usar automaticamente para reproduzir as cores da Home.
- Os navegadores atuais em [`app-tabs.tsx`](../../frontend/src/components/app-tabs.tsx) e [`app-tabs.web.tsx`](../../frontend/src/components/app-tabs.web.tsx) oferecem duas abas (“Home/Explore” ou “Home/Explore” web) e não correspondem à navegação Figma de cinco destinos.
- `Collapsible`, `HintRow`, `AnimatedIcon`, `AnimatedSplashOverlay`, `ExternalLink` e `WebBadge` são componentes do template. Não substituem os componentes específicos da Home.
- A assinatura oficial PlantCare está em `frontend/assets/images/brand`. As fotografias originais das plantas e do produto não estão no frontend; para a reprodução visual foram criados recortes temporários da captura fornecida, que devem ser substituídos pelos exports originais em alta resolução.

### 6.3 Componentes específicos da Home

Foram implementados somente os componentes necessários à composição observada:

- `HomeHeader`: marca, saudação, mensagem e sino.
- `GardenSummaryCard`: título, métricas e divisor.
- `TodayCareSection` e `CareTaskCard`: seção e linhas de cuidado; a interação do card de Lírio-da-paz continua desativada até decisão.
- `FloristSection`: loja demonstrativa e rótulo “Ver todas”, sem navegação enquanto o destino não existir.
- `SponsoredProductSection`: identificação publicitária, conteúdo e CTA apenas visual.
- `WeatherPreviewCard`: resumo meteorológico demonstrativo, sem navegação enquanto o destino não existir.
- `AddPlantButton`: ícone e rótulo apenas visuais, sem destino inventado.
- `HomeBottomNavigation`: apresentação estática das cinco opções, com “Início” selecionada; não cria destinos para as demais abas.

`Card` e `Typography` são reutilizados. Os CTAs usam composição local, pois os controles permanecem sem ação e os estilos definidos não coincidem integralmente com o `Button` genérico.

## 7. Arquitetura e organização de arquivos

### 7.1 Estado atual relevante

- `src/app/` contém `_layout.tsx`, `index.tsx` e `explore.tsx`.
- `src/app/index.tsx` compõe `HomeScreen`.
- `src/app/_layout.tsx` carrega as fontes, configura `ThemeProvider` e monta `AppTabs`.
- A navegação permanece no Expo Router. O navegador atual mantém somente as rotas existentes; a Home apresenta sua barra visual própria de cinco opções, sem destinos inventados.
- `src/components/ui/` contém Button, Card, Typography e Collapsible.
- Existem componentes de tema do template em `src/components/`, tokens em `src/theme/` e hooks de tema.
- `src/features/home/` contém a composição, componentes e dados demonstrativos da Home.
- Não há diretórios `src/services/` ou `src/types/` atualmente.
- Não há serviço de dados, integração com backend ou persistência da Home no frontend inspecionado.

### 7.2 Estrutura adotada

```text
src/
├── app/
│   ├── _layout.tsx                 # layout e navegação Expo Router existentes
│   ├── index.tsx                   # rota inicial; compõe a Home
│   └── ...                         # rotas de destino após confirmação
└── features/
    └── home/
        ├── HomeScreen.tsx          # composição e scroll da Home
        ├── data/
        │   └── homeDemoData.ts     # tipos e fixture visual demonstrativa
        └── components/
            ├── HomeHeader.tsx
            ├── GardenSummaryCard.tsx
            ├── TodayCareSection.tsx
            ├── CareTaskCard.tsx
            ├── FloristSection.tsx
            ├── SponsoredProductSection.tsx
            ├── WeatherPreviewCard.tsx
            ├── AddPlantButton.tsx
            └── HomeBottomNavigation.tsx
```

`src/app/index.tsx` permanece como fronteira de rota e integra a feature; componentes de apresentação não decidem destinos de negócio. Os controles sem destinos definidos permanecem não interativos. Não adicionar `services/api`, `services/storage` ou uma camada de estado para dados fictícios.

O layout da Home mantém cabeçalho, área rolável e barra visual inferior como regiões separadas; somente o conteúdo central rola. A navegação funcional de cinco destinos continua pendente e deverá ser conectada ao Expo Router depois que suas rotas forem definidas.

### 7.3 Modelos TypeScript de apresentação

Os tipos abaixo são formas sugeridas para o fixture visual, não modelos de domínio, API ou banco:

```ts
export type CareTaskKind = 'watering' | 'misting';

export type GardenSummaryDemo = {
  plantCountLabel: string;
  tasksTodayLabel: string;
  pendingCountLabel: string;
};

export type CareTaskDemo = {
  id: string;
  plantName: string;
  actionLabel: string;
  kind: CareTaskKind;
  imageSource: number;
};

export type FloristDemo = {
  name: string;
  locationLabel: string;
  disclosureLabel: string;
};

export type SponsoredProductDemo = {
  productName: string;
  partnerName: string;
  partnerBadgeLabel: string;
  description: string;
  priceLabel: string;
  productImageSource: number;
};

export type WeatherDemo = {
  temperatureLabel: string;
  conditionLabel: string;
};

export type HomeDemoData = {
  greetingName: string;
  garden: GardenSummaryDemo;
  careTasks: CareTaskDemo[];
  florist: FloristDemo;
  sponsoredProduct: SponsoredProductDemo;
  weather: WeatherDemo;
};
```

Os campos `*Label` preservam literalmente os textos de demonstração e evitam inventar formatação numérica, unidade interna ou regras de negócio. Os assets usados nesta primeira reprodução são recortes locais da captura fornecida e não substituem os originais em alta resolução. Ícones usam `expo-symbols`; o selo da loja é uma aproximação vetorial local.

### 7.4 Dados demonstrativos do frame

Usar somente como fixture local de apresentação:

- Saudação: “Bom dia, Ryon!”; mensagem: “Vamos cuidar das suas plantas?”.
- Resumo: “08”, “plantas cadastradas”, “02”, “tarefas para hoje”.
- Pendências: “2 pendentes”.
- Cuidados: Costela-de-adão / Regar o solo; Lírio-da-paz / Borrifar as folhas.
- Floricultura: Casa do Broto / Campinas, SP / Loja demonstrativa.
- Produto: Fertilizante Orgânico Forth Jardim / Floricultura Verde Vida / “VV” / descrição transcrita na seção 4 / R$ 24,90.
- Clima: 24° · Parcialmente nublado.

Esses valores não são dados de usuário, cadastros reais, inventário, preço vigente ou previsão. A análise não define regras de atualização, ordenação, pluralização, zeros à esquerda, origem dos dados ou timestamp climático.

## 8. Interações e navegação

### 8.1 Interações configuradas no protótipo

As nove interações abaixo são acionadas por toque e navegam com transição instantânea. Nenhuma abre modal, menu ou sobreposição.

| Elemento | Comportamento confirmado | Informação ainda ausente |
|---|---|---|
| Sino | Abre um destino de lembrete, não uma lista de notificações. | Nome/rota exata e regra do ponto não foram fornecidos. |
| Card Costela-de-adão | Navega ao tocar em qualquer parte do card. | Nome/rota exata do destino não foi fornecido. |
| “Ver todas” | Abre uma tela de busca com termo vazio, texto inicial restaurado, foco desativado e lista habilitada. | Nome/rota exata da tela não foi fornecido. |
| Card Casa do Broto | Navega ao tocar em qualquer parte do card. | Nome/rota exata do destino não foi fornecido. |
| Card “Clima de hoje” | O card todo navega; “Ver previsão” não é ação independente. | Nome/rota exata do destino não foi fornecido. |
| Aba “Minhas plantas” | Navega para uma tela. | Nome/rota exata não foi fornecido. |
| Aba “Explorar” | Abre a mesma tela de busca de “Ver todas” e aplica a mesma redefinição. | Nome/rota exata não foi fornecido. |
| Aba “Clima” | Abre a mesma tela do card de clima. | Nome/rota exata não foi fornecido. |
| Aba “Perfil” | Navega para uma tela. | Nome/rota exata não foi fornecido. |

O texto recebido omite os nomes dos destinos em todos os campos “Abre …”. Não os reconstruir por inferência. O fato de uma navegação estar configurada no protótipo confirma a intenção de navegar, mas não define por si só o path do Expo Router.

### 8.2 Ações não configuradas

| Elemento | Estado observado | Regra para implementação |
|---|---|---|
| Aba “Início” tocada novamente | Está selecionada; não há ação para retap/voltar ao topo. | Não adicionar ação de scroll-to-top sem decisão. |
| Card Lírio-da-paz | Mesmo tratamento visual do primeiro card, sem interação. Abrir detalhes é hipótese. | Não tornar clicável até confirmação. |
| “Conhecer produto” | Aparência de botão primário; sem destino. | Não inventar detalhes, checkout ou link externo. |
| “Adicionar planta” | Sem interação configurada na Home. A existência de outra tela é citada, mas o nome foi omitido. | Confirmar destino antes de conectar. |
| Ponto do sino | Uma versão visível com ponto. | Confirmar qual condição o mostra/oculta. |

Os requisitos do produto em [`SPEC.md`](../../SPEC.md) incluem cadastro/visualização de plantas, lembretes locais e previsão meteorológica, mas não substituem a definição dos destinos de navegação do protótipo.

## 9. Estados da interface

O frame representa somente a apresentação com conteúdo disponível. Não há variantes desenhadas para carregamento, vazio, erro ou indisponibilidade.

| Estado/condição | Definição disponível | Tratamento visual |
|---|---|---|
| Conteúdo apresentado | Estado visual do frame, com os dados demonstrativos da seção 7.4. | É o único estado detalhado. |
| Carregamento | Não especificado. | Skeleton, spinner e prioridade entre seções pendentes de design. |
| Sem plantas | Não especificado. | Texto, ilustração, CTA e remoção/visibilidade das seções pendentes. |
| Sem cuidados pendentes | Não especificado. | Conteúdo e contagem pendentes. |
| Sem floriculturas/anúncio | Não especificado. | Ocultação, espaço reservado ou mensagem pendentes. |
| Clima indisponível/offline | Não especificado. | Mensagem, cache e timestamp pendentes. |
| Erro de seção | Não especificado. | Retry, isolamento da seção e comunicação pendentes. |

Para uma primeira implementação puramente visual, usar somente o fixture e o estado apresentado. Não inventar mensagens ou skeletons. Quando as integrações forem desenvolvidas, decidir os estados por seção; em particular, a indisponibilidade do clima não deve bloquear o gerenciamento de plantas, conforme [`SPEC.md`](../../SPEC.md).

## 10. Responsividade e acessibilidade

### 10.1 Responsividade

- O único frame fornecido mede 390 × 1370 px; a altura do viewport de produção não está definida.
- Na referência, conteúdo e cards ocupam a largura disponível entre margens de 24 px.
- A navegação divide os 370 px internos (390 px menos paddings laterais de 10 px) em cinco itens de 74 px.
- Fotos, ícones e vários controles mantêm dimensões fixas no frame.
- Em larguras menores, a área de texto tende a diminuir antes de fotos e ícones.
- Pontos prioritários para teste: “Conheça floriculturas” com “Ver todas”; preço com CTA de 166 px; rótulo “Minhas plantas”, que ocupa 73 dos 74 px da aba.
- O documento visual não define quebra, truncamento, pontos de quebra ou rearranjo. Não introduzir regras sem validação.
- A relação dos 44 px superiores e 18 px inferiores com safe areas permanece em aberto.

### 10.2 Alvos de toque observados

| Controle | Dimensão desenhada |
|---|---:|
| Sino | 44 × 44 px |
| “Ver todas” | 69 × 44 px |
| Item da navegação | 74 × 48 px |
| CTA do produto | 166 × 44 px |
| “Adicionar planta” | 342 × 52 px |

Essas são dimensões desenhadas, não confirmação da hit area efetiva no aplicativo. Cards com navegação confirmada devem manter o card inteiro como um único alvo; chevrons/setas não devem receber foco/ações independentes.

### 10.3 Acessibilidade

Os contrastes abaixo são **calculados** pela análise fornecida para as cores e o estado visível; não equivalem a uma auditoria da aplicação completa.

| Par | Contraste calculado |
|---|---:|
| Verde de marca sobre fundo principal | 10,59:1 |
| Texto principal do produto sobre branco | 16,39:1 |
| Texto secundário sobre fundo principal | 8,57:1 |
| Texto discreto sobre fundo principal | 5,77:1 |
| Texto claro sobre botão verde | 6,11:1 |
| Verde ativo sobre cápsula verde clara | 5,41:1 |
| Borda neutra sobre fundo principal | 1,38:1 |
| Cápsula ativa sobre fundo principal | 1,13:1 |

Pontos de implementação/validação:

- Rótulos da navegação, “PUBLICIDADE” e “Loja demonstrativa” têm 10 px; testar leitura e ampliação de texto.
- Bordas e cápsula ativa têm contraste baixo; não podem ser o único indicador de controle ou seleção.
- Expor semanticamente o estado selecionado da aba.
- O nome acessível do sino deve refletir a ação confirmada de abrir um lembrete; o texto exato não foi definido.
- Manter cada card interativo como único alvo/foco e evitar foco duplicado no ícone interno.
- Validar ordem de foco, leitor de tela, texto ampliado e estados de foco/pressionado/desabilitado; o frame não os especifica.

## 11. Decisões arquiteturais propostas

1. **Rota:** manter Expo Router. `src/app/index.tsx` continua sendo a entrada da Home; futuramente, substituir o conteúdo de boas-vindas Expo pela composição da feature. Não trocar o roteador.
2. **Separação:** manter visual e fixture em `src/features/home/`; a rota/layout controla composição de navegação. Componentes não escolhem destinos de negócio.
3. **Rolagem:** cabeçalho fixo da tela e navegação inferior pelo layout; somente o conteúdo central rola. Não posicionar o botão principal fora do conteúdo.
4. **Dados:** começar por um fixture local, explicitamente demonstrativo. Não adicionar serviços, persistência ou integração com backend para esta especificação.
5. **Tema:** usar primeiro os tokens em `src/theme/`; o frame encontra correspondência para a maior parte das cores, tamanhos e raios. Valores faltantes (branco puro, raios de 10/14 px, gaps de 12/20 px e entrelinhas 130/140%) podem permanecer locais à feature até haver evidência de reutilização. Não alterar a paleta global sem justificativa.
6. **Componentes:** compor com Button/Card/Typography somente onde a API e os estilos existentes atendam ao Figma. Criar componentes de feature para combinações específicas e para o botão com ícone.
7. **Navegação:** manter `app-tabs.tsx` e `app-tabs.web.tsx` como implementações por plataforma do Expo Router; quando as cinco abas e destinos forem aprovados, sincronizar ambas. Não inventar paths com base apenas nos rótulos.
   - Na primeira entrega visual, a barra de cinco itens é estática e aparece na rota Home. As barras próprias do Expo Router ficam ocultas, mas as rotas e triggers atuais são preservados. Os itens sem destino aprovado não navegam; integrar a barra ao navegador quando esses destinos forem definidos.
8. **Falhas parciais:** quando serviços reais forem conectados, isolar o estado indisponível do clima e de conteúdo não essencial para que isso não bloqueie o gerenciamento de plantas, em linha com `SPEC.md`. A apresentação de fallback ainda precisa de design.

## 12. Critérios de aceitação

### 12.1 Para a composição visual inicial

- A Home corresponde à ordem das seções e aos textos observados neste documento.
- A referência de validação é o frame 390 × 1370 px, mantendo claro que são unidades do design.
- Cabeçalho e navegação inferior permanecem fora da área rolável; a ação “Adicionar planta” permanece dentro dela.
- Cores, dimensões, raios, pesos e entrelinhas usam os valores transcritos, sem adicionar sombra, blur, gradiente ou imagens de preenchimento.
- A tela pode rolar quando o conteúdo exceder o viewport; no frame, a análise informa que não há excedente vertical.
- Os valores usados para a primeira apresentação são fixture/demonstração, não dados reais.
- Não há backend, cadastro persistente ou integração externa implementados como consequência desta especificação.

### 12.2 Para interações

- As interações confirmadas reproduzem o toque e os destinos funcionais descritos na seção 8, quando as rotas forem identificadas.
- “Ver todas” e “Explorar” aplicam a redefinição de busca especificada.
- O card de clima e “Ver previsão” constituem um único alvo; o card de floricultura e o card Costela-de-adão também navegam pelo card inteiro.
- Não são adicionadas ações para o card Lírio-da-paz, o retap de “Início”, “Conhecer produto” ou “Adicionar planta” até decisão.
- Nenhum botão navega para uma tela inferida ou abre modal/menu/overlay, pois isso não foi observado.

### 12.3 Pendentes para aceitação funcional e responsiva

Uma reprodução integral não pode ser aprovada enquanto faltarem destinos exatos, fotos originais em alta resolução e decisões sobre estados sem dados. O comportamento em telas menores, safe areas e ampliação de texto também precisa de validação.

## 13. Pendências e decisões futuras

### 13.1 Bloqueiam a implementação funcional correspondente

1. Recuperar os nomes/paths omitidos dos destinos de navegação configurados no protótipo.
2. Definir o destino de “Conhecer produto” e “Adicionar planta”.
3. Decidir se o card Lírio-da-paz navega; não tratar a hipótese de detalhe como confirmação.
4. Definir se tocar novamente em “Início” tem alguma ação.
5. Definir o destino do sino e o estado que controla o ponto.
6. Fornecer/aprovar fotos originais das plantas e do produto em alta resolução e validar a aproximação vetorial do selo da loja. Os recortes da captura usados nesta versão são provisórios; o logotipo oficial PlantCare já está integrado.
7. Confirmar se floriculturas, conteúdo patrocinado, parceiro e preço fazem parte do escopo de produto, pois não constam em [`SPEC.md`](../../SPEC.md).

### 13.2 Bloqueiam a definição de estados reais e da responsividade

1. Definir conteúdo e comportamento sem plantas, sem cuidados, sem floriculturas/anúncio e com clima indisponível.
2. Definir estados de carregamento, erro, retry e cache, incluindo quando uma seção pode falhar sem afetar as demais.
3. Definir a altura/viewport de produção, relação com safe areas e tratamento da área superior/inferior.
4. Validar larguras menores, quebra/truncamento e escala de fonte.
5. Definir origem, atualização e formatação dos números, pluralização e previsão do clima; os valores do frame não dão essas regras.
6. Definir nome acessível exato do sino, ordem de foco e aparência de foco/pressionado/desabilitado.
7. Confirmar se o total de “tarefas para hoje” inclui ou não tarefas vencidas. `SPEC.md` exige visão de tarefas vencidas, mas a Home mostrada não indica uma métrica separada nem essa relação.

### 13.3 Não bloqueiam um primeiro protótipo estático

- A composição das seções pode ser construída com os dados demonstrativos já transcritos, desde que os dados sejam explicitamente mock e as interações pendentes permaneçam sem comportamento inventado.
- O ajuste de tokens globais pode aguardar confirmação de reutilização dos valores de espaçamento, raio e entrelinha ausentes.
- Nomes internos de arquivos podem seguir a estrutura proposta; não devem ser confundidos com paths de navegação aprovados.

