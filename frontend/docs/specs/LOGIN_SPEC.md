# PlantCare · Especificação da tela de Login

Handoff de Design para Front-end · React N ative, Expo e TypeScript

**Fonte:** [Login · 38:26](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=38-26), página Cliente. Referências: [Home](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=67-3) e [Cadastro](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=2-4).

**Leitura:** medido = valor do design; observado = elemento visível ou ligação configurada; calculado = valor derivado; recomendação = proposta de implementação, não um estado aprovado. Coordenadas em px do Figma, relativas ao canto superior esquerdo do frame. No aplicativo, trabalhar com unidades lógicas equivalentes, não pixels físicos.

## 1. Visão geral

A tela introduz o acesso às plantas, cuidados e lembretes de uma pessoa com conta. Apresenta e-mail, senha, recuperação, acesso com Google e caminho para cadastro. A presença desses controles não comprova integração de autenticação.

**Frame: 390 × 844.** Coluna útil: 342 px, com 24 px de cada lado (87,7% da largura, calculado). A marca é centralizada. Título, apoio e campos são alinhados à esquerda. Entrar é a ação visual dominante. Não há cabeçalho de navegação, botão de voltar ou barra de status desenhados.

**Ordem de leitura:** marca → título e apoio → e-mail → senha → lembrar/recuperar → Entrar → divisor “ou” → Google → cadastro. As folhas nos cantos são decorativas.

## 2. Identidade visual

| **Papel** | **HEX** | **Variável Figma / aplicação** |
|---|---|---|
| Superfície principal | #FAFAF7 | Semantic/surface · fundo e botão Google |
| Superfície secundária | #F4F5F1 | Semantic/surface-secondary · campos |
| Verde escuro | #1B4332 | primary-dark · folha principal, nome e título |
| Verde claro | #52B788 | accent · folha secundária |
| Ação primária | #2D6A4F | Semantic/action-primary · Entrar, ícones, checkbox, recuperação, Google e Criar conta |
| Texto secundário | #414C44 | Semantic/text-secondary · apoio, campos, lembrar e Não tem conta? |
| Texto discreto | #59665C | Semantic/text-muted · “ou” |
| Texto inverso | #FAFAF7 | Semantic/text-inverse · rótulo Entrar; mesmo HEX do fundo, mas papel distinto |
| Contorno neutro | #D4D8D1 | Semantic/border · campos e divisor |
| Contorno forte | #A8B0A7 | Semantic/border-strong · botão Google |
| Marca Google | #FFFFFF, #E33629, #F8BD00, #587DBD, #319F43 | Cores do vetor; não aplicar tint |

Não há sombras, desfoques ou gradientes. Campos usam raio 12 e borda interna de 1 px. Botões usam raio 14: Entrar sem borda, Google com borda interna de 1 px. Não há cor de erro, sucesso ou aviso aplicada. A decoração dos cantos é imagem.

**Tipografia medida:** Inter, letter spacing 0 px. Entrelinhas em px abaixo são conversões, não alturas arredondadas das caixas.

| **Uso** | **Estilo Figma** | **Peso / tamanho** | **Entrelinha** |
|---|---|---|---|
| PlantCare e “Bem-vindo de Volta!” | Headings/H2 | 600 / 24 px | 130% · 31,2 px |
| Apoio | Body/Default | 400 / 14 px | 150% · 21 px |
| “E-mail” e “Senha” | Body/Large | 400 / 16 px | 150% · 24 px |
| Entrar e Continuar com o Google | Other/Button | 600 / 14 px | 120% · 16,8 px |
| “Lembrar de mim”, “ou” e “Não tem conta?” | Body/Small | 400 / 12 px | 150% · 18 px |
| “Criar conta” | Trecho sem estilo aplicado; mesmas métricas de Body/Small | 400 / 12 px | 150% · 18 px |
| “Esqueceu a senha?” | Label/Default | 500 / 12 px | 140% · 16,8 px |

Nenhum texto está sublinhado. Os tamanhos usam font-size-2xl (24), font-size-base (16), font-size-md (14) e font-size-sm (12), com os pesos regular, medium e semibold da coleção de tipografia.

**Comparação com a Home:** compartilham Inter, paleta, margem 24 e CTA de 52 px com raio 14. O CTA da Home tem ícone; Entrar só tem texto. O Login usa imagens nos cantos e não tem navegação inferior nem cards de conteúdo. A assinatura também muda de composição: Login 180 × 103, nome a 72 px do topo e símbolo a 66 px da esquerda do grupo; Home 132 × 105, nome a 70 px e símbolo a 41,81 px. Usar a marca de Login para preservar seu alinhamento específico.

## 3. Estrutura dos componentes

As caixas usam a notação x, y; largura × altura. Cores e estilos estão na seção 2.

| **Elemento** | **Caixa medida** | **Construção e conteúdo** |
|---|---|---|
| Marca | 105, 82; 180 × 103 | Sem fundo ou borda. Símbolo em 171, 82; 58 × 76. Nome em 105, 154; 180 × 31, centralizado. Centro da caixa do símbolo fica 5 px à direita do centro do grupo; não recentralizar separadamente. |
| Título | 24, 236; 342 × 31 | “Bem-vindo de Volta!”, alinhado à esquerda, a 51 px da base da marca. |
| Apoio | 24, 282; 342 × 42 | “Faça login para acessar suas plantas,” seguido de quebra explícita e “cuidados e lembretes”; 15 px após o título, 30 px antes do campo. |
| E-mail | 24, 354; 342 × 52 | Fundo neutro, borda interna 1, raio 12. Padding lateral nominal 16 e gap 12. Envelope 20 × 20 em 41, 370; texto em 73, 368; 276 × 24. A borda entra no layout: recuo medido do ícone é 17 px. Sem rótulo externo. |
| Senha | 24, 422; 342 × 52 | Mesmo tratamento, 16 px após e-mail. Cadeado 20 × 20 em 41, 438, traço 1,5 px; texto em 73, 436; 276 × 24. Sem ícone de olho, controle à direita ou valor preenchido. |
| Lembrar de mim | Ícone 24, 494; 20 × 20. Texto 52, 495; 110 × 18 | Marcado no visual. Desenho do checkbox \\~16,67 × 16,67 dentro da caixa de 20. Gap de 8 px até o texto; faixa 20 px abaixo da senha. Não há hitbox comum configurada. |
| Esqueceu a senha? | 232, 495; 134 × 17 | Alinhado à direita na faixa de lembrar; verde, 12/500, sem sublinhado. |
| Entrar | 24, 542; 342 × 52 | A 28 px da base da caixa do checkbox; raio 14, sem borda, padding lateral nominal 16. Rótulo central em 174, 559,5; 42 × 17. A camada se chama Botão-cadastro, mas o rótulo é Entrar. |
| Divisor | 55, 610; 279 × 18 | 16 px depois de Entrar. “ou” em 187, 610; 16 × 18. Traços neutros de 1,5 px, centrados em y=620: x=55–173 e x=213–334. |
| Google | 24, 640; 342 × 52 | 12 px depois do divisor, raio 14, borda interna forte de 1 px e padding nominal 16. Ícone 16 × 16 em 100, 658; gap 10; texto “Continuar com o Google” em 126, 657,5; 164 × 17. Conjunto centralizado. |
| Cadastro | 24, 742; 342 × 18 | 50 px depois de Google. Frase “Não tem conta? Criar conta”, centralizada; só “Criar conta” está em verde. O toque está associado à camada de texto inteira. |
| Decoração | Ver seção 8 | Duas instâncias da mesma imagem nos cantos. Não fazem parte da assinatura. |

## 4. Campos, validações e estados

| **Estado** | **No Figma** | **Recomendação, não aprovada visualmente** |
|---|---|---|
| Padrão | Campos vazios com “E-mail” e “Senha” estáticos dentro deles. | Usar TextInput, com nomes acessíveis persistentes além do texto interno. |
| Foco | Ausente; sem cursor ou teclado. | Indicar foco e oferecer avanço do e-mail à senha; não inferir nova cor. |
| Preenchido | Ausente. | Separar valor de placeholder e testar preenchimento automático. |
| Senha visível/oculta | Não há olho, alternância ou máscara demonstrada. | Proteger por padrão com secureTextEntry. Não acrescentar alternador sem confirmação. |
| Obrigatórios | Sem asteriscos, regras ou mensagens. | Validar presença dos dois campos e a regra de e-mail acordada com a autenticação. Não aplicar automaticamente a política de criação de senha do Cadastro. |
| Erros | Não representados. | Distinguir erro por campo de erro geral de autenticação/rede, anunciar o feedback acessivelmente e não revelar se um e-mail tem conta. Aprovar texto e visual. |
| Desabilitado | Não representado. | Definir quando bloquear ações e expor o estado semanticamente; não assumir botão inicialmente desabilitado. |
| Carregamento | Rótulo normal; sem spinner. | Impedir envios duplicados e indicar estado ocupado sem mudar o espaço do botão; alinhar a aparência com Design. |
| Lembrar de mim | Checkbox marcado, sem ação de alternância ou persistência no protótipo. | Confirmar valor inicial e duração da sessão. Não persistir a senha. |
| Recuperação e Google | Controles visuais sem destinos configurados. | Confirmar integração, fluxo de retorno e cancelamento, sem inventar rota ou modal. |

## 5. Layout e responsividade

A raiz mede 390 × 844, recorta conteúdo, não tem Auto Layout global nem overflow de protótipo. Não há rodapé fixo, área rolável ou viewport com teclado desenhado. Os 52 px dos campos e botões referem-se ao estado normal; não são regra para ampliação de fonte.

**Recomendação:** modelar a interface como coluna flexível, preservando as distâncias de referência e reservando posição absoluta para a decoração. Aplicar áreas seguras sem duplicar o respiro visual. Em alturas menores, teclado aberto ou texto ampliado, permitir rolagem até o campo focado e o CTA; testar KeyboardAvoidingView e ScrollView conforme a estratégia do app em iOS e Android. Não escalar a tela inteira proporcionalmente. Manter a marca em proporção e permitir a acomodação do texto. O Figma não define breakpoints, margens alternativas ou altura compacta.

## 6. Acessibilidade

| **Par medido** | **Contraste calculado** |
|---|---|
| Título/marca sobre fundo | 10,59:1 |
| Texto secundário sobre fundo / campo | 8,57:1 / 8,19:1 |
| Texto inverso em Entrar e links verdes sobre fundo | 6,11:1 |
| Ícones verdes sobre campo | 5,84:1 |
| “ou” sobre fundo | 5,77:1 |
| Borda do campo contra preenchimento / fundo | 1,32:1 / 1,38:1 |
| Preenchimento do campo contra fundo | 1,05:1 |
| Borda Google sobre fundo | 2,13:1 |

Os textos medidos passam 4,5:1 no estado mostrado. As bordas ficam abaixo de 3:1; validar com Design se são essenciais para perceber os limites dos controles. O checkbox tem caixa visual de 20 px e as ações em texto de 17–18 px de altura. Recomenda-se ampliar as áreas acionáveis sem mudar a aparência (referências da plataforma: 44 pt no iOS, 48 dp no Android), evitando sobreposição.

Associar nomes aos campos e expor o estado marcado do checkbox. Ignorar decoração, linhas e ícones redundantes na navegação assistiva. Testar foco com teclado físico, VoiceOver e TalkBack; oferecer ampliação sem truncamento. Anunciar erros em linguagem clara e não depender só de cor.

## 7. Navegação confirmada

| **Origem** | **Destino e limites observados** |
|---|---|
| Entrar · 38:40 | Abre a [Home · 67:3](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=67-3) instantaneamente, sem condição ou autenticação. Não reproduzir o acesso incondicional em produção. |
| Não tem conta? Criar conta · 45:76 | Abre o [Cadastro · 2:4](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=2-4) instantaneamente; o gatilho está na frase inteira. |

Não há outras ligações, modais ou sobreposições configurados no frame. Destinos de recuperação e Google e estratégia de voltar pós-login não estão definidos.

## 8. Recursos e assets

| **Asset** | **Localização na página Cliente → login** | **Formato e uso** |
|---|---|---|
| logo, Símbolo de duas folhas e Nome PlantCare | [38:27](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=38-27); símbolo 38:28 e texto 38:31 | Vetores 38:29/38:30 e texto Inter. Exportar da origem de Login ou reproduzir a composição com o símbolo original. |
| carbon:email | Frame 1 → 38:46 | Envelope vetorial de 20 × 20. |
| charm:padlock | Frame 2 → 45:53 | Cadeado vetorial de 20 × 20. |
| akar-icons:check-box-fill | 45:58 | Checkbox marcado de 20 × 20. |
| devicon:google | Botão-google → 45:67 | Vetor multicolorido de 16 × 16. |
| folhas superior esquerda | [38:35](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=38-35) | Caixa local 177 × 173; após rotação de 90° e reflexão, caixa de x=-9 a 164 e y=0 a 177. Matriz local \\[\\[0,-1,164\\],\\[-1,0,177\\]\\]; recortada pelo frame à esquerda. |
| folhas inferior direita | [38:34](https://www.figma.com/design/ZhnVIKfQKBRwQfvT4VDE7C?node-id=38-34) | Caixa 191, 706; 199 × 138, sem rotação, rente à direita e à base. |

As duas decorações usam a mesma imagem visível, **1873 × 2499 px**, modo FILL, opacidade 100%, sem ajustes de cor. O preenchimento oculto não participa do desenho. Nome original da imagem não identificado; preservar a composição, incluindo recortes e reflexo, na exportação.

## 9. Diretrizes para React Native, Expo e TypeScript

- Mapear os papéis da seção 2 para tokens de tema já adotados pelo app. Os nomes em Figma não comprovam como o tema está estruturado no projeto mobile.
- Carregar Inter 400, 500 e 600 com o fluxo de fontes do app, como expo-font quando aplicável. Conferir alturas e quebras reais em ambos os sistemas. Reusar o fluxo SVG instalado, como react-native-svg, preservando os vetores e as cores do Google.
- Compartilhar com Cadastro a base de campo com ícone inicial, botão preenchido, Google contornado, divisor e marca de autenticação. No Cadastro, e-mail e senha também são 342 × 52, raio 12 e mesmos ícones/superfície/contorno; o texto começa em x=48 local contra x=49 no Login. Os botões também usam 342 × 52 e raio 14. Reusar a base sem impor as mesmas coordenadas ou regras de validação.
- Usar teclado de e-mail sem capitalização automática, avanço para senha, entrada protegida e autofill. Tipar valores, erros por campo, estado da requisição e rotas separadamente. Encaminhar para a Home em produção só após sucesso da autenticação.
- Critérios de aceite: comparar o estado padrão a 390 × 844, verificar detalhes dos assets, toque, cadastro, foco, teclado, ampliação de fonte e rolagem em telas menores; testar latência e falhas após aprovação dos estados funcionais.

## 10. Observações e pendências

1. Validar contrato de autenticação e regras, textos e aparência dos estados ausentes: foco, preenchido, erro, desabilitado, carregamento e sucesso.
2. Definir destinos, retornos e tratamento de cancelamento para recuperação de senha e Google.
3. Confirmar o significado, valor inicial e duração de “Lembrar de mim”; não inferir persistência a partir da marcação visual.
4. Decidir se haverá alternância de senha; ela não existe no desenho atual.
5. Confirmar área segura, teclado, rolagem e adaptação para largura/altura menores e texto ampliado. Não há medidas responsivas no frame.
6. Validar contraste não textual, tamanho dos alvos, nomes acessíveis e ordem de foco em produção.
7. Confirmar o pacote de assets e os componentes/tokens já disponíveis no projeto Expo antes de adicionar novos.
