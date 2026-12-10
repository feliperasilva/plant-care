# Definir lembrete — Especificação Técnica PlantCare

**Referência:** [Definir lembrete — Figma](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C/PlantCare?node-id=114-3)  
**Página:** Cliente  
**Tecnologias de implementação:** React Native + TypeScript + NativeWind (Tailwind CSS).

**Convenções utilizadas:**
- **Observado:** características, elementos e comportamentos existentes no Figma.
- **Recomendação:** orientações técnicas para implementação em React Native + TypeScript + NativeWind.

Não foram alterados o layout nem o protótipo originais.

---

## 1. Identificação e contexto

Tela mobile destinada à configuração de lembretes de cuidado do próprio jardim.

O usuário aparente é quem acompanha suas plantas na área Cliente.

A jornada vem das telas de entrada e login, sem autenticação real demonstrada.

A Home é a única origem direta e o único destino do formulário.

**Exemplo estático apresentado no Figma:**

- Planta: Costela-de-adão.
- Tipo de cuidado: Regar.
- Data: 29/10/2026.
- Horário: 08:00.
- Repetição: Não repetir.
- Receber notificação: Ligado.

**Importante:** esses valores são exemplos estáticos do protótipo e não devem ser tratados como valores padrão de produção.

## 2. Estrutura visual

**Observado:** a tela está organizada em oito regiões principais.

| Ordem | Região | Conteúdo |
|---|---|---|
| 1 | Cabeçalho | Seta à esquerda e “Definir lembrete”, sem menu, logo ou divisor. |
| 2 | Introdução | Sino e “Não esqueça de cuidar!”; abaixo, “Configure um lembrete para manter sua planta saudável.”, em duas linhas na referência. |
| 3 | Planta | Rótulo, seletor com folha, Costela-de-adão e chevron. |
| 4 | Tipo de cuidado | Três cartões em linha, ícone sobre texto: Regar (ativo), Adubar e Podar. |
| 5 | Agendamento | Data e Horário em colunas; calendário + 29/10/2026 e relógio + 08:00. |
| 6 | Repetição | Grade 2 × 2: Não repetir, Diariamente, Semanalmente e Personalizar. Rádio à direita, com check na seleção. |
| 7 | Notificação | Rótulo à esquerda e switch ligado à direita. |
| 8 | Ações | Salvar lembrete em largura total e Cancelar centralizado. Ambos no fluxo, não em rodapé fixo. |

**Elementos não presentes no frame:**
- Card externo de formulário.
- Fotografias.
- Barra de abas.
- Status bar explícita.
- Indicador inferior.

## 3. Paleta de cores

**Observado:** foram identificadas as seguintes cores na interface.

| Token | HEX | Finalidade e aplicação |
|---|---|---|
| Semantic/surface e Semantic/text-inverse | `#FAFAF7` | Fundo, cartões e rádios inativos, ponto do sino, texto Salvar, check e círculo do switch. |
| Semantic/surface-secondary | `#F4F5F1` | Campos de planta, data e hora; linha de notificação. |
| Semantic/border | `#D4D8D1` | Campos, cards inativos, aro selecionado e ponto do sino. |
| Semantic/text-primary | `#17221B` | Rótulos, valores e preferência. |
| Semantic/text-secondary | `#414C44` | Orientação, cuidados e frequências inativos. |
| Semantic/text-muted | `#59665C` | Cancelar e aro dos rádios inativos. |
| Green/green-800 | `#1B4332` | Título e acolhimento. |
| Semantic/action-primary | `#2D6A4F` | CTA, ícones, bordas e texto selecionados, rádio e switch ligados. |
| Semantic/action-secondary | `#D8F3DC` | Fundo selecionado de Regar. |
| Green/green-50 | `#E8F5EE` | Fundo selecionado de Não repetir. |

**Observações:**
- Não há cores aplicadas para erro, alerta, sucesso ou desabilitado neste frame.
- Verde ativo não indica gravação bem-sucedida.

## 4. Tipografia

**Observado:** a família tipográfica utilizada é Inter em todos os textos, com tracking de 0 px.

O line-height é calculado pelo percentual do estilo. Caixas de uma linha podem apresentar arredondamento em pixels.

| Elementos | Estilo | Tamanho / peso | Line-height | Cor |
|---|---|---|---|---|
| Título | Headings/H2 | 24 / 600 | 130% = 31,2 | `#1B4332` |
| Acolhimento | Headings/H4 | 18 / 600 | 140% = 25,2 | `#1B4332` |
| Orientação | Body/Default | 14 / 400 | 150% = 21 | `#414C44` |
| Planta, data e hora como valores; preferência | Body/Default | 14 / 400 | 21 | `#17221B` |
| Rótulos do formulário | Label/Large | 14 / 500 | 140% = 19,6 | `#17221B` |
| Opções de repetição | Label/Large | 14 / 500 | 19,6 | `#2D6A4F` ativa; `#414C44` demais |
| Tipos de cuidado | Other/Button | 14 / 600 | 120% = 16,8 | `#2D6A4F` ativo; `#414C44` demais |
| Salvar lembrete | Other/Button | 14 / 600 | 16,8 | `#FAFAF7` |
| Cancelar | Label/Large | 14 / 500 | 19,6 | `#59665C` |

**Observações:**
- O acolhimento tem dois espaços iniciais; reproduzir a folga visual pelo layout, não pelo nome acessível.
- Cancelar alinha ao centro nos dois eixos.

## 5. Espaçamentos e dimensões

**Observado:** frame fixo de 390 × 844 px.

- Margens laterais: 24 px.
- Margem superior: 44 px.
- Padding inferior configurado: 20 px.
- Final das ações em y826, com 18 px visíveis embaixo.
- Gap vertical principal: 16 px.
- Recorte ligado, sem rolagem configurada.
- Regiões principais com largura de 342 px.
- Coordenadas y relativas ao frame.

| Região | Y e dimensões em px | Detalhes |
|---|---|---|
| Cabeçalho | 44 · 342 × 44 | Alvo 44 × 44, raio 10 transparente; gap 12, centro vertical. |
| Introdução | 104 · 342 × 76 | Linha 26, gap 8 até descrição 42; slot do sino 24 × 24, gap nominal 10, sino em camada absoluta. |
| Formulário | 196 · 342 × 510 | Gap 16 entre as seções. |
| Planta | 196 · 342 × 80 | Rótulo 20 + gap 8; seletor y224 de altura 52; raio 12, borda interna 1, padding horizontal 16, gap 12. |
| Cuidados | 292 · 342 × 102 | Rótulo 20 + gap 10; cards y322 com 108/107/107 × 72; gap 10, raio 14, borda 1/1,5 ativo; gap 6 entre ícone e texto, centralizados. |
| Data/hora | 410 · 342 × 80 | 2 × 165 de largura, gap 12; rótulo 20 + 8; campos y438, altura 52, raio 12, borda 1, padding horizontal 12, gap interno 8. |
| Repetição | 506 · 342 × 132 | Rótulo 20 + 10; linhas y536 e y592. Opções 166,5/165,5 e 166/166 × 46; gaps 10; raio 12, padding 12, gap interno 8; borda 1/1,5; rádio 16 × 16 de aro 1. |
| Notificação | 654 · 342 × 52 | Padding horizontal 12, raio 12 sem borda; space-between e centro vertical; trilho 46 × 28, raio 100, padding 3, círculo 22 × 22. |
| Ações | 722 · 342 × 104 | Salvar altura 52, raio 14, sem borda; gap 8; Cancelar y782, altura 44. |

**Observações:**
- Não há sombra ou elevação.
- Raio 100 no switch/rádio representa uma cápsula/círculo.

## 6. Componentes da interface

**Recomendação:** os elementos podem ser organizados em componentes reutilizáveis no React Native.

| Reutilização proposta | Composição | Interação observada |
|---|---|---|
| ScreenHeader + IconButton | H2 e vetor verde em alvo 44. | Volta à Home. |
| ReminderIntro | Sino, H4 e texto de orientação. | Informativo, não o sino acionável da Home. |
| FieldLabel + SelectorField | Rótulo 14/500, caixa neutra 52, folha e chevron. | Sem ação configurada. |
| CareGroup + CareOption | Cards de 72, ícone 22, texto de botão, estilos ativo/inativo. | Regar ativo estático. |
| DateTimeField | Campo 52, ícone 18, valor 14/400. | Valores estáticos, sem picker. |
| RecurrenceGroup + RadioOption | Opções 46 e rádio 16, texto 14/500. | Não repetir ativo estático. |
| NotificationSwitchRow | Linha 52, switch 46 × 28, texto 14/400. | Somente ligado, sem alternância. |
| PrimaryButton + TextButton | Primário 52, texto inverso; Cancelar 44, texto discreto. | Ambos levam à Home. |

Esses componentes são propostas para a implementação, não instâncias visuais independentes no frame.

As cores e métricas por componente estão descritas nos tópicos 3, 4 e 5.

## 7. Ícones e imagens

**Observado:** a interface utiliza ícones vetoriais e não apresenta imagens rasterizadas.

| Recurso | Caixa / vetor (px) | Aparência e posição |
|---|---|---|
| Seta voltar | Alvo 44, vetor 20 × 18 | Preenchimento `#2D6A4F`, centro. |
| Sino | Contêiner absoluto 36 × 30 em −2/−2; caixa 22; vetor 16,5 × 18,33; ponto 6 × 6 | Traço verde 1,7; ponto `#FAFAF7` com borda `#D4D8D1` de 1; geometria do sino igual à Home, marcador distinto. |
| Folha | 22; vetor 17,42 × 17,42 | Esquerda do seletor; verde, traço 1,7. |
| Chevron | 16; vetor 8 × 4 | Direita do seletor; verde, 1,7. |
| Gota | 22; vetor 12,83 × 17,42 | Acima de Regar; verde, 1,7. |
| Broto | 22; vetor 14,67 × 16,5 | Acima de Adubar; verde, 1,7. |
| Tesoura | 22; vetor 15,58 × 16,5 | Acima de Podar; verde, 1,7. |
| Calendário | 18; vetor 13,5 × 15 | Início de Data; verde, 1,7. |
| Relógio | 18; vetor 15 × 15 | Início de Horário; verde, 1,7. |
| Check | 11; vetor 7,33 × 5,04 | Centrado no rádio, `#FAFAF7`, traço 1,8. |

**Observações:**
- Nomes bell, sprout, scissors e calendar-days sugerem uma convenção de biblioteca de contorno, mas a origem não está confirmada.
- Há equivalentes visuais de cuidado em Detalhes da planta; não assumir igualdade de asset.
- Reusar SVGs originais com viewBox e traços, registrando qualquer substituição.
- Sem raster; rádio e switch usam geometria de UI.

## 8. Responsividade

### Observado no Figma

- Apenas frame de 390 × 844 px.
- Horizontalmente, seções e colunas preenchem a largura.
- Não há variante tablet.
- Não há rolagem configurada.
- Não há breakpoints definidos.

### Recomendação para React Native

| Dispositivo | Recomendações |
|---|---|
| 320–360 px | Largura útil de 272–312 px, mantendo 24 px de margem. Em 320, cada opção de repetição tem aproximadamente 131 px externos e 83 px para texto. Testar “Semanalmente” e “Personalizar”, permitindo quebra e altura maior antes de empilhar. |
| 375–414 px | Utilizar colunas flexíveis e reproduzir o layout de referência em 390 px. |
| 415 px ou superiores | Preservar alturas mínimas, ícones e gaps; limitar largura de leitura se necessário. |
| Tablets | Centralizar coluna somente se houver suporte, sem inventar uma nova grade. |

**Cuidados adicionais:**
- Aplicar insets reais sem duplicar os 44 px superiores.
- Permitir rolagem quando faltar altura, mantendo as ações no fluxo.
- Testar fonte ampliada e alvos mínimos de 44 px.
- Ampliar a área de toque do switch sem alterar o desenho.

## 9. Fluxo de navegação verificado

Foram inspecionadas 143 interações na página Cliente e 84 na página Floricultura.

O fluxo global “Flow 1” começa no splash; o fluxo local começa na Home, sem ponto inicial próprio no lembrete.

Há uma única entrada direta, três saídas para Home e nenhuma condição, variável, ação de escrita, parâmetro ou modal no caminho direto.

### 9.1. Mapeamento do fluxo

| Origem | Elemento acionador | Ação | Destino | Observações |
|---|---|---|---|---|
| splash (23:2) | Após 1 s | Navegar com animação 300 ms, ease-out. | inicio (9:2) | Início global. |
| inicio / inicio-v2 / inicio-v3 | Temporizador, Entrar ou Criar conta | Ciclo de boas-vindas ou clique. | Variante seguinte, login ou Cadastro. | Mesmos destinos de clique nas três variantes. |
| Cadastro (2:4) | Criar conta, Entrar ou seta | Navegar. | login (38:26) | Não comprova criação de conta. |
| login | Entrar (38:40) | Navegar instantâneo. | Home (67:3) | Sem checagem de credenciais nessa ação; Criar conta leva a Cadastro. |
| Home | Sino Notificações (67:12) | Navegar instantâneo. | Definir lembrete (114:3) | 116:280; não abre central de notificações. |
| Definir lembrete | Voltar (114:5) | Navegar instantâneo. | Home | 116:282; destino explícito, não histórico. |
| Definir lembrete | Salvar lembrete (114:69) | Navegar instantâneo. | Home | 116:283; só navegação. |
| Definir lembrete | Cancelar (114:71) | Navegar instantâneo. | Home | 116:284; sem confirmação. |
| Home | Card de Cuidado da Costela-de-adão (67:32) | Navegar. | Detalhes da planta (234:2) | Ramo de cuidado, não etapa do lembrete. |
| Minhas plantas | Card Costela-de-adão (209:83) | Navegar. | Detalhes da planta | Outra origem para o detalhe. |
| Detalhes da planta | Voltar (234:4) | Navegar. | Minhas plantas (209:2) | Destino fixo, mesmo quando veio da Home. |
| Detalhes da planta | Definir lembrete (234:56) | Nenhuma interação. | — | Atalho visual, não funcional. |
| Adicionar planta (314:2) | Voltar (314:4) | Navegar instantâneo. | Home | Não se liga diretamente ao lembrete. |

### 9.2. Outros ramos identificados

- Clima, Minhas plantas, Meu perfil e Descoberta chegam à Home por Início.
- Clima e Descoberta também têm seta.
- Os estados de Descoberta “Carregando” e “Lista vazia” podem voltar à Home; Carregando também segue para a Descoberta.
- As variantes da vitrine pública voltam à Home pela seta.
- Catálogo, busca e contato são ramos próprios.
- A gestão de Floricultura abre a vitrine por URL e não liga diretamente ao formulário.
- Nenhum ramo externo muda os destinos do lembrete.

## 10. Interfaces relacionadas e dados

| Relação | Interface | Finalidade e comunicação demonstrada |
|---|---|---|
| Direta | [Home](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C/PlantCare?node-id=67-3) | Entrada pelo sino e retorno pelas três ações. Tem Cuidados de hoje, Costela-de-adão e Regar o solo, mas não transmite planta nem recebe tarefa ou contador atualizado. Reusa geometria do sino; tem barra inferior, ao contrário do formulário. |
| Indireta, mesmo domínio | [Minhas plantas](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C/PlantCare?node-id=209-2) | Acesso pela Home; mostra Costela-de-adão e “Regar hoje · 08:00”, abre Detalhes. Não demonstra alimentar o seletor. |
| Indireta, mesmo domínio | [Detalhes da planta](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C/PlantCare?node-id=234-2) | Mostra Costela-de-adão, rega pendente às 08:00, adubação e poda. Reusa linguagem de ícones e botões com raio 14, aqui com 48 px de altura. O CTA visual de lembrete não abre o formulário nem passa plantId. |
| Adjacente, sem integração | [Adicionar planta](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C/PlantCare?node-id=314-2) | Campos e CTA 52/raio 14 semelhantes. Costela-de-adão é exemplo de nome. Voltar abre Home; CTAs Adicionar planta em Home/Minhas plantas e Cadastrar planta não demonstram ligação ou gravação. |
| Indireta, anterior | Splash, início, Cadastro, login | Jornada de entrada. Não transmite sessão ou dados de cadastro ao formulário. |
| Indireta / fluxo independente | Clima, Meu perfil, Descoberta, vitrine e gestão de Floricultura | Relacionam-se por Home ou pela vitrine. A linha Notificações do perfil não abre o lembrete; a data de Clima não alimenta seu formulário. Seguir, busca, contato e catálogo não compartilham dados com ele. |

**Observação importante:** texto igual, proximidade no canvas e navegação não provam entidade compartilhada, sincronização ou persistência.

## 11. Comportamentos e estados

| Gesto | Comportamento no Figma | Proposta para produção |
|---|---|---|
| Tocar sino da Home | Abre formulário preenchido estaticamente. | Abrir rota de criação, sem deduzir planta de card adjacente. |
| Tocar Planta | Não responde. | Abrir seletor e atualizar valor ao confirmar; definir vazio e carregamento. |
| Tocar um cuidado | Não responde. | Alterar seleção única e estilo na própria tela. |
| Tocar Data/Horário | Não responde. | Picker nativo; confirmar altera valor, dispensar preserva anterior. |
| Tocar recorrência | Não responde. | Alternar opção; definir frequência, intervalo e término antes de desenhar Personalizar. |
| Tocar switch | Não responde. | Alterar preferência no rascunho, separada de permissão do SO. |
| Tocar Salvar | Só navega à Home. | Validar, gravar e tratar agendamento; prevenir duplo toque; manter rascunho em erro; sair após sucesso conforme contrato aprovado. |
| Tocar Voltar/Cancelar | Navega à Home. | Não gravar; decidir política de descarte em caso de alteração. |
| Tocar opções em Detalhes | Alterna visibilidade do menu da planta por variável booleana. | Menu local, não modal de lembrete. Editar/Excluir e Registrar cuidado/Definir lembrete não têm ação configurada. |

**Estados não demonstrados no Figma:**

- Alteração de campos.
- Foco.
- Teclado.
- Switch desligado.
- Overlay.
- Feedback.
- Estados vazios.
- Loading.
- Erro.
- Sucesso.
- Permissão do sistema operacional.
- Persistência.
- Entrega de notificação.

## 12. Navegação recomendada em React Native

**Recomendação:** React Navigation com Native Stack + Bottom Tabs é suficiente.

Se o aplicativo já utilizar Expo Router, manter grupos público/autenticado, um grupo de abas e rota irmã para lembretes.

Não há necessidade de Drawer.

### 12.1. Rotas conceituais

- Splash.
- Boas-vindas.
- Login.
- Cadastro.
- Abas:
  - Home.
  - Minhas plantas.
  - Explorar.
  - Clima.
  - Perfil.
- Detalhes da planta.
- Lembretes / Novo.

A rota de criação de lembretes deve ficar no Stack acima das abas.

### 12.2. Comportamento da navegação

- Pickers podem ser locais ou modais nativos, não novas rotas exigidas pelo Figma.
- Voltar no Stack evita duplicar a Home quando ela foi a origem.
- Em entrada sem histórico, definir Home como fallback.
- Unificar botão do Android, seta e Cancelar.
- Manter rascunho ao dispensar picker e decidir descarte na saída.
- Passar IDs, não objetos completos.
- PlantId inicial somente se a entrada por Detalhes for aprovada.
- Definir destino de retorno e pré-seleção.
- Atualizar dados da Home via cache/repositório após gravação real, não por parâmetros visuais.

**Importante:** nenhum dado compartilhado foi demonstrado na navegação atual.

## 13. Implementação React Native + TypeScript + NativeWind

### 13.1. Primitivas recomendadas

- **SafeAreaView:** utilizar `react-native-safe-area-context`.
- **View e Text:** estrutura e textos.
- **Pressable:** ações e seletores.
- **ScrollView:** formulário em alturas curtas.
- **FlatList:** somente se houver uma lista longa no seletor.
- **TextInput:** somente quando houver edição ou busca real.
- **SVGs:** para os ícones da interface.

Não há necessidade de utilizar Image no formulário.

### 13.2. Layout e estilização

Utilizar:
- `flex-row`.
- `items-center`.
- `justify-between`.
- `flex-1`.
- `min-w-0`.

Sugestões de classes NativeWind:

- `px-6`
- `gap-2`
- `gap-2.5`
- `gap-3`
- `gap-4`
- `rounded-xl`
- `rounded-[14px]`
- `h-[52px]`
- `min-h-[44px]`
- `border-[1.5px]`

**Cuidados:**
- Evitar larguras fixas de 342/165 px.
- Utilizar altura mínima quando a escala da fonte exigir crescimento.
- Criar tema de tokens para cores.
- Utilizar Inter 400/500/600 e line-height do tópico 4.
- Conferir arredondamento e padding tipográfico do Android.
- Aplicar estilos específicos a bordas fracionárias, vetores ou switch nativo que não reproduza 46 × 28.
- Se customizar switch, preservar semântica e acessibilidade.

### 13.3. Modelo de dados proposto

- `plantId`.
- União de tipo de cuidado.
- Data civil e hora local separadas no formulário.
- União para recorrência.
- Preferência booleana de notificação distinta da permissão do SO.

Separar o rascunho do estado de envio.

Formatar em pt-BR/HH:mm.

Definir:
- Timezone.
- Horário de verão.
- Datas passadas.
- Repetição.
- Término.
- Duplicidade.

Não utilizar a data do mock como padrão.

### 13.4. Acessibilidade

- Nomear Voltar.
- Associar rótulo e valor aos campos.
- Anunciar seleção nos grupos.
- Utilizar checked no switch.
- Preservar escala de fonte.
- Ocultar glifos puramente decorativos do leitor de tela.
- Validar estados novos.

### 13.5. Organização de pastas

| Diretório | Responsabilidade |
|---|---|
| `app/navigation` | Rotas e navegação. |
| `features/reminders` | Tela, formulário, modelos e validação. |
| `UI` comum | Header, botões e seletores. |
| `assets/icons` | Arquivos SVG. |
| `theme` | Tokens e fontes. |
| `data/services` | Plantas, persistência e agendamento do sistema operacional. |

Nenhum código de tela foi gerado nesta especificação.

## 14. Design System e padronização

As cores do formulário são vinculadas a variáveis PlantCare e os textos aos estilos Headings, Body, Label e Other/Button.

### 14.1. Padrões identificados em outras telas

- Home, Minhas plantas e Adicionar planta demonstram CTA verde `#2D6A4F` de 52 px e raio 14.
- Detalhes tem CTAs de 48 px com a mesma linguagem; não igualar suas alturas.
- O sino da Home compartilha geometria, não estilo do marcador.
- A barra inferior não acompanha o formulário.

### 14.2. Tokens recomendados

| Grupo de tokens | Conteúdo |
|---|---|
| Cor | surface, surfaceSecondary, border, textPrimary, textSecondary, textMuted, textInverse, title, actionPrimary, selectedSurface, selectedSurfaceSubtle. |
| Espaços | 3, 6, 8, 10, 12, 16, 24; respiro externo separado dos insets. |
| Forma | Raios 10, 12, 14 e cápsula; borda 1 normal/1,5 ativa; sem elevação. |
| Controle | Ativos de toque 44, repetição 46, campos e Salvar 52, cartões de cuidado 72; ícones 11, 16, 18, 22, 24 por papel. |
| Tipografia | 24/600 e 18/600 para títulos; 14/400, 14/500, 14/600 com altura de linha por papel. |

## 15. Checklist final de implementação

Utilizar os seguintes critérios para validar o desenvolvimento.

| Categoria | Critérios de aceite |
|---|---|
| A. Estrutura visual | Ordem dos oito blocos, margens, alinhamento, grade e ações em fluxo; sem abas novas. |
| B. Componentes | Header, campos, cartão de cuidado, opção de rádio, switch e botões componíveis e acessíveis. |
| C. Estilização | Dez HEX observados, Inter, métricas, gaps, raios, bordas 1/1,5 e ausência de sombra. |
| D. Recursos visuais | Preservar SVGs, proporções, cores, traços e ponto do sino; anotar substituições. |
| E. Responsividade | Testar 320/360/390/414/415+, fonte ampliada, rolagem e safe areas. Ações ao alcance. |
| F. Navegação e fluxo | Testar Home → sino → lembrete → Home pelas três ações; evitar duplicidade de Home; não assumir atalho por Detalhes ou parâmetros. |
| G. Funcionalidades | Aprovar defaults, pickers, seleção de planta, regras de recorrência, permissões, validação e feedback; testar persistência e retorno sem gravação em Cancelar. |
| H. Implementação | Separar UI, rotas, tipos TypeScript, tokens NativeWind, persistência e serviço de notificações; testar estados e navegação. |

### 15.1. Pendências prioritárias

Antes de finalizar a implementação, é necessário definir:

1. **Integração com Detalhes:** definir se Detalhes abre a tela, com qual planta e qual será o comportamento de retorno.
2. **Valores padrão:** escolher defaults e estados de lista vazia.
3. **Personalização:** especificar o funcionamento da opção Personalizar.
4. **Agendamento:** definir timezone e regras de repetição.
5. **Notificações:** especificar a política de permissões e funcionamento das notificações.
6. **Persistência:** definir o contrato de gravação, os possíveis erros e a atualização da Home.

---

**Objetivo final:** utilizar esta especificação como referência técnica para desenvolver a funcionalidade Definir lembrete no PlantCare, mantendo fidelidade ao Figma, consistência com o Design System e integração adequada com os fluxos de navegação da aplicação.