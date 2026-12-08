# PlantCare — Register Specification

## 1. Visão geral

A tela de Cadastro do PlantCare apresenta um formulário com quatro campos para criação de conta, uma alternativa visual de acesso com Google e dois caminhos de retorno ao Login.

Esta especificação contempla o cadastro de usuários da área Cliente, não o fluxo de cadastro de floriculturas.

**Pontos importantes:**

- O botão Criar conta abre o Login diretamente no protótipo.
- Não existe criação real de conta, validação ou confirmação configurada.
- O botão Continuar com o Google possui apenas representação visual, sem ação configurada.
- Nenhum elemento da interface foi alterado durante a análise.

### Convenções

- **Medido:** propriedade identificada no design.
- **Observado:** conteúdo visível ou interação configurada.
- **Calculado:** valor derivado de medidas identificadas.
- **Recomendação:** orientação de implementação, não uma regra aprovada.
- **Não identificado:** informação que o Figma não estabelece.

---

## 2. Referência do frame

| Propriedade          | Valor                                                     |
| -------------------- | --------------------------------------------------------- |
| Página               | Cliente                                                   |
| Frame                | ID 2:4                                                    |
| Referência visual    | ID 38:26                                                  |
| Dimensões originais  | 390 × 844 px                                              |
| Fundo                | #FAFAF7                                                   |
| Coluna principal     | 342 px                                                    |
| Margens laterais     | 24 px                                                     |
| Organização da raiz  | Posicionamento manual                                     |
| Auto Layout          | Utilizado internamente nos campos e botões                |
| Grade de design      | 4 colunas centralizadas de 70 px, com 20 px entre colunas |
| Recorte              | Ativado                                                   |
| Rolagem no protótipo | Não configurada                                           |
| Área segura          | Não identificada                                          |

As coordenadas são relativas ao canto superior esquerdo do frame.

As dimensões representam pixels do Figma. No React Native, devem ser utilizadas unidades lógicas equivalentes para reproduzir a referência.

A grade do Figma é apenas uma guia visual, não uma regra de responsividade.

---

## 3. Estrutura visual

### 3.1 Ordem dos elementos

A ordem de leitura da tela é:

1. Seta de voltar.
2. Marca PlantCare.
3. Título e texto de apoio.
4. Campo Nome completo.
5. Campo E-mail.
6. Campo Senha.
7. Campo Confirmar senha.
8. Botão Criar conta.
9. Divisor "ou".
10. Botão Continuar com o Google.
11. Link Já tem uma conta? Entrar.

As folhas decorativas dos cantos não fazem parte da sequência de leitura.

### 3.2 Posicionamento e dimensões

| Elemento           | Posição X, Y | Dimensões    |
| ------------------ | ------------ | ------------ |
| Seta de voltar     | 16, 20       | 44 × 44 px   |
| Marca PlantCare    | 105, 70      | 180 × 103 px |
| Título Criar conta | 24, 216      | 342 × 31 px  |
| Texto de apoio     | 24, 262      | 342 × 42 px  |
| Formulário         | 24, 328      | 342 × 244 px |
| Botão Criar conta  | 24, 596      | 342 × 52 px  |
| Divisor "ou"       | 55, 672      | 279 × 18 px  |
| Botão Google       | 24, 704      | 342 × 52 px  |
| Retorno ao Login   | 24, 788      | 342 × 18 px  |

### 3.3 Espaçamentos

- O título está 43 px abaixo da base do grupo da marca.
- O texto de apoio começa 15 px após a caixa do título.
- O formulário começa 24 px após o texto de apoio.
- Os campos possuem 52 px de altura.
- O intervalo entre os campos é de 12 px.
- O botão principal está 24 px após o último campo.
- O divisor está 24 px após o botão principal.
- O botão Google está 14 px após o divisor.
- O retorno ao Login está 32 px após o botão Google.
- A caixa do retorno ao Login termina 38 px antes da base do frame.

### 3.4 Elementos decorativos

| Elemento                    | Posição | Dimensões    |
| --------------------------- | ------- | ------------ |
| Folhas superiores direitas  | 261, 0  | 145 × 221 px |
| Folhas inferiores esquerdas | 0, 720  | 129 × 124 px |

A decoração superior é recortada na borda direita.

A decoração inferior encosta na borda esquerda e na base do frame.

A hierarquia visual é estabelecida pelo título de 24 px, pelo botão principal preenchido e pelo contraste com o botão Google contornado.

---

## 4. Especificação dos componentes

### 4.1 Marca, título e navegação superior

| Componente         | ID          | Especificação                                     |
| ------------------ | ----------- | ------------------------------------------------- |
| Seta de voltar     | 45:106      | Área de 44 × 44 px, sem fundo, contorno ou sombra |
| Logo               | 51:3        | Grupo de 180 × 103 px                             |
| Símbolo da marca   | 51:4        | 58 × 76 px                                        |
| Folhas da marca    | 51:5 e 51:6 | Elementos vetoriais                               |
| Nome PlantCare     | 51:7        | Inter 24/600, #1B4332                             |
| Título Criar conta | 51:8        | Inter 24/600, entrelinha 130%, #1B4332            |
| Texto de apoio     | 51:9        | Inter 14/400, entrelinha 150%, #414C44            |

O símbolo da marca possui seu centro 5 px à direita do centro do grupo. Essa composição deve ser preservada na exportação.

Texto de apoio:

"Crie sua conta para começar a cuidar das suas plantas."

O texto não possui quebra manual. Ele ocupa duas linhas na largura de referência.

A seta utiliza o ícone `eva:arrow-back-fill`, com vetor verde #2D6A4F, medindo aproximadamente 29,33 × 25,67 px.

### 4.2 Campos do formulário

Todos os campos compartilham as seguintes propriedades:

| Propriedade             | Valor             |
| ----------------------- | ----------------- |
| Largura                 | 342 px            |
| Altura                  | 52 px             |
| Fundo                   | #F4F5F1           |
| Borda                   | 1 px, #D4D8D1     |
| Raio                    | 12 px             |
| Padding horizontal      | 16 px             |
| Espaçamento ícone/texto | 12 px             |
| Ícone                   | 20 × 20 px        |
| Texto                   | 16 px             |
| Tipografia              | Inter Regular 400 |
| Entrelinha              | 24 px             |
| Cor do texto            | #414C44           |

O layout interno é horizontal, com filhos centralizados verticalmente.

A caixa do ícone começa em x=16, y=16 locais.

A caixa do texto começa em x=48, y=14 locais, medindo 278 × 24 px.

A borda não participa do cálculo do Auto Layout de Cadastro.

### 4.3 Identificação dos campos

| Campo           | ID da camada | Texto           | Ícone                 |
| --------------- | ------------ | --------------- | --------------------- |
| Nome completo   | 51:10        | Nome completo   | carbon:user · 51:11   |
| E-mail          | 51:14        | E-mail          | carbon:email · 51:15  |
| Senha           | 51:18        | Senha           | charm:padlock · 51:19 |
| Confirmar senha | 51:24        | Confirmar senha | charm:padlock · 51:25 |

**Observação sobre o campo Nome completo:** apesar do nome da camada ser `carbon:user`, o vetor apresentado é um envelope, com o mesmo caminho do ícone de e-mail. Para fidelidade visual, preservar o desenho existente até que haja aprovação para substituí-lo.

### 4.4 Botão Criar conta

| Propriedade        | Valor        |
| ------------------ | ------------ |
| ID                 | 51:30        |
| Dimensões          | 342 × 52 px  |
| Raio               | 14 px        |
| Fundo              | #2D6A4F      |
| Borda              | Sem borda    |
| Sombra             | Sem sombra   |
| Padding horizontal | 16 px        |
| Texto              | Criar conta  |
| Tipografia         | Inter 14/600 |
| Cor                | #FAFAF7      |
| Alinhamento        | Centralizado |

Não há ícone no botão.

### 4.5 Divisor

| Propriedade        | Valor        |
| ------------------ | ------------ |
| ID                 | 45:83        |
| Texto              | ou           |
| Posição do texto   | 187, 672     |
| Dimensões do texto | 16 × 18 px   |
| Tipografia         | Inter 12/400 |
| Cor                | #59665C      |

O divisor possui dois traços de 1,5 px, na cor #D4D8D1, centralizados em y=682.

- Linha esquerda: x=55 até x=173.
- Linha direita: x=213 até x=334.

### 4.6 Botão Continuar com o Google

| Propriedade             | Valor         |
| ----------------------- | ------------- |
| ID                      | 45:95         |
| Dimensões               | 342 × 52 px   |
| Raio                    | 14 px         |
| Fundo                   | #FAFAF7       |
| Borda                   | 1 px, #A8B0A7 |
| Padding horizontal      | 16 px         |
| Ícone                   | 16 × 16 px    |
| Espaçamento ícone/texto | 10 px         |
| Texto                   | Inter 14/600  |
| Cor do texto            | #2D6A4F       |

O ícone Google é multicolorido e não deve receber a cor do tema por cima.

O conjunto de ícone e texto permanece centralizado.

### 4.7 Link para Login

Texto:

"Já tem uma conta? Entrar"

| Propriedade          | Valor        |
| -------------------- | ------------ |
| ID                   | 45:103       |
| Dimensões            | 342 × 18 px  |
| Alinhamento          | Centralizado |
| Tipografia           | Inter 12/400 |
| Cor do texto inicial | #414C44      |
| Cor de Entrar        | #2D6A4F      |
| Sublinhado           | Não          |

O toque está configurado na frase inteira.

---

## 5. Campos e interações

Os textos internos dos campos são camadas de texto estáticas no Figma. Não há propriedades funcionais de input que confirmem placeholder, máscara, teclado ou comportamento de edição.

### 5.1 Especificação das entradas

| Campo           | Texto visível   | Entrada recomendada                                                 |
| --------------- | --------------- | ------------------------------------------------------------------- |
| Nome completo   | Nome completo   | Entrada textual, permitindo acentos, espaços e caracteres legítimos |
| E-mail          | E-mail          | Entrada de e-mail, sem capitalização automática                     |
| Senha           | Senha           | Entrada protegida com `secureTextEntry`                             |
| Confirmar senha | Confirmar senha | Entrada protegida                                                   |

### 5.2 Estados dos campos

| Estado          | Evidência no Figma                         | Orientação                                               |
| --------------- | ------------------------------------------ | -------------------------------------------------------- |
| Padrão          | Campos vazios com ícones e textos internos | Reproduzir o estado visual                               |
| Foco            | Não identificado                           | Garantir foco perceptível                                |
| Preenchido      | Não identificado                           | Preservar legibilidade dos valores                       |
| Erro            | Não identificado                           | Definir posteriormente com Produto                       |
| Obrigatoriedade | Não identificada                           | Não deduzir apenas pelos textos                          |
| Desabilitado    | Não identificado                           | Definir aparência posteriormente                         |
| Carregamento    | Não identificado                           | Evitar envios duplicados                                 |
| Sucesso         | Não identificado                           | Encaminhar somente após resposta bem-sucedida do serviço |

### 5.3 Mostrar e ocultar senha

Não existe ícone de olho nem alternância de visibilidade no frame.

Portanto, não acrescentar esse controle com base nesta especificação sem uma decisão de design.

### 5.4 Validações

O Figma não estabelece:

- Política de senha.
- Quantidade mínima de caracteres.
- Obrigatoriedade dos campos.
- Regras de formato do e-mail.
- Regras de confirmação da senha.
- Mensagens de erro.
- Critérios de sucesso.

Essas regras devem ser definidas com Produto e com a implementação da autenticação.

---

## 6. Navegação

| Elemento                 | Comportamento configurado     |
| ------------------------ | ----------------------------- |
| Criar conta              | Abre diretamente o Login      |
| Já tem uma conta? Entrar | Abre o Login                  |
| Seta de voltar           | Abre diretamente o Login      |
| Continuar com o Google   | Nenhuma interação configurada |

As transições para Login são instantâneas.

**Importante:** o comportamento demonstrativo de abrir o Login não deve ser interpretado como criação de conta bem-sucedida.

Não há modal, confirmação de e-mail ou tela de sucesso configurada.

O fluxo real deverá ser definido posteriormente.

---

## 7. Identidade visual

### 7.1 Cores

| Papel                 | HEX     | Variável Figma             | Uso                  |
| --------------------- | ------- | -------------------------- | -------------------- |
| Fundo principal       | #FAFAF7 | Semantic/surface           | Frame e botão Google |
| Superfície dos campos | #F4F5F1 | Semantic/surface-secondary | Quatro campos        |
| Verde escuro          | #1B4332 | Green/green-800            | Marca e título       |
| Verde claro           | #52B788 | Green/green-400            | Folha esquerda       |
| Verde de ação         | #2D6A4F | Semantic/action-primary    | CTA, seta e ícones   |
| Texto secundário      | #414C44 | Semantic/text-secondary    | Apoio e textos       |
| Texto discreto        | #59665C | Semantic/text-muted        | Divisor              |
| Texto inverso         | #FAFAF7 | Semantic/text-inverse      | CTA principal        |
| Borda neutra          | #D4D8D1 | Semantic/border            | Campos e divisor     |
| Borda forte           | #A8B0A7 | Semantic/border-strong     | Botão Google         |

Cores do ícone Google:

- #FFFFFF
- #E33629
- #F8BD00
- #587DBD
- #319F43

As cores das folhas decorativas pertencem à imagem raster, não aos tokens.

Não há sombras, desfoques ou gradientes nas camadas visíveis.

Cores de erro, sucesso e avisos não foram identificadas.

### 7.2 Tipografia

A família tipográfica utilizada é Inter, com letter spacing de 0 px.

| Uso                        | Peso | Tamanho | Entrelinha     |
| -------------------------- | ---- | ------- | -------------- |
| Nome PlantCare e título    | 600  | 24 px   | 130% · 31,2 px |
| Texto de apoio             | 400  | 14 px   | 150% · 21 px   |
| Textos dos campos          | 400  | 16 px   | 150% · 24 px   |
| Botões                     | 600  | 14 px   | 120% · 16,8 px |
| Divisor e retorno ao Login | 400  | 12 px   | 150% · 18 px   |

### 7.3 Consistência com o Login

As telas compartilham:

- Família tipográfica Inter.
- Estilos tipográficos.
- Neutros.
- Verde de ação.
- Coluna de 342 px.
- Base visual dos campos e botões.

Diferenças importantes:

- O Cadastro possui quatro campos.
- O Cadastro não possui lembrar de mim ou recuperação de senha.
- O Cadastro não possui checkbox de termos.
- O Cadastro utiliza posicionamento interno de ícone e texto em x=16 e x=48.
- No Login, esses elementos começam em x=17 e x=49.
- A marca começa em y=70 no Cadastro e y=82 no Login.
- As folhas decorativas mudam de canto e transformação.

Preservar as diferenças visuais entre as telas, mesmo ao reutilizar componentes.

---

## 8. Responsividade

### 8.1 Evidências verificadas

- Existe um único frame de 390 × 844 px.
- Não existe viewport alternativo.
- Não há rolagem configurada no protótipo.
- O conteúdo principal cabe no frame de referência.
- Não há comportamento fixo de cabeçalho ou rodapé demonstrado.
- Breakpoints, margens alternativas e altura compacta não foram identificados.
- Insets de área segura não foram identificados.

### 8.2 Recomendações para React Native

1. Implementar o formulário como coluna flexível.
2. Reproduzir os espaçamentos medidos na largura de referência.
3. Não utilizar coordenadas absolutas para toda a tela.
4. Não escalar o layout inteiro proporcionalmente à janela.
5. Aplicar os insets reais do dispositivo.
6. Manter a seta acessível em aparelhos com recortes de tela.
7. Permitir rolagem suficiente quando o teclado estiver aberto.
8. Garantir acesso aos campos, ao botão principal e ao retorno ao Login.
9. Manter as folhas decorativas fora do fluxo do formulário.
10. Impedir que as folhas interceptem toques.
11. Validar o recorte das folhas em telas menores.
12. Permitir quebra de texto com fontes ampliadas.

Os 52 px dos controles representam as medidas do estado de referência, não uma obrigação de cortar conteúdo quando a fonte aumentar.

---

## 9. Acessibilidade

### 9.1 Áreas de toque

| Elemento         | Caixa medida | Orientação                                                  |
| ---------------- | ------------ | ----------------------------------------------------------- |
| Seta de voltar   | 44 × 44 px   | Utilizar a caixa inteira e nome acessível "Voltar ao Login" |
| Campos           | 342 × 52 px  | Tornar toda a superfície focável                            |
| CTA principal    | 342 × 52 px  | Utilizar a caixa inteira                                    |
| Google           | 342 × 52 px  | Não atribuir destino até definição do fluxo                 |
| Retorno ao Login | 342 × 18 px  | Ampliar área acionável sem sobrepor elementos               |

Referências para implementação:

- iOS: 44 × 44 pt.
- Android: 48 × 48 dp.

### 9.2 Contraste

| Par de cores                                        | Razão calculada |
| --------------------------------------------------- | --------------- |
| Título e marca sobre fundo                          | 10,59:1         |
| Texto secundário sobre fundo                        | 8,57:1          |
| Texto dos campos sobre superfície                   | 8,19:1          |
| Verde de ação sobre fundo e texto inverso sobre CTA | 6,11:1          |
| Ícones verdes sobre superfície dos campos           | 5,84:1          |
| Texto "ou" sobre fundo                              | 5,77:1          |
| Borda de campo contra superfície/fundo              | 1,32:1 / 1,38:1 |
| Borda do Google contra fundo                        | 2,13:1          |

Os pares de texto avaliados passam 4,5:1 no estado mostrado.

As bordas ficam abaixo de 3:1. Se forem necessárias para identificar os limites dos controles, revisar o contraste não textual com Design.

Essa avaliação não contempla estados ainda não desenhados.

### 9.3 Recomendações adicionais

- Manter nomes acessíveis mesmo após o preenchimento.
- Respeitar a ordem visual no foco.
- Excluir folhas e ícones redundantes da leitura assistiva.
- Testar VoiceOver e TalkBack.
- Testar teclado físico e fonte ampliada.
- Anunciar erros em linguagem clara.
- Não depender exclusivamente de cores para indicar erros.

---

## 10. Assets

| Asset                  | IDs de origem    | Formato e medidas         | Uso                         |
| ---------------------- | ---------------- | ------------------------- | --------------------------- |
| Logo PlantCare         | 51:3             | Grupo de 180 × 103 px     | Marca centralizada          |
| Símbolo de duas folhas | 51:4, 51:5, 51:6 | Vetorial, 58 × 76 px      | Símbolo da marca            |
| Nome PlantCare         | 51:7             | Texto editável            | Nome da marca               |
| Seta de voltar         | 45:106 e 45:107  | Vetor em caixa 44 × 44 px | Retorno ao Login            |
| carbon:user            | 51:11 e 51:12    | Vetor 20 × 20 px          | Campo Nome                  |
| carbon:email           | 51:15 e 51:16    | Vetor 20 × 20 px          | Campo E-mail                |
| charm:padlock          | 51:19 e 51:25    | Vetores 20 × 20 px        | Senha e confirmação         |
| devicon:google         | 45:96 a 45:101   | Vetores, 16 × 16 px       | Botão Google                |
| Folhas superiores      | 45:104           | PNG, 1873 × 2499 px       | Decoração superior direita  |
| Folhas inferiores      | 45:105           | Mesmo PNG original        | Decoração inferior esquerda |

### 10.1 Detalhes das folhas

As duas camadas utilizam o mesmo preenchimento visível em modo FILL, com opacidade de 100% e sem filtros.

Identificador do PNG:

`c6f9f871cc6d5002a4e77b22244a42b6020fe67c`

Transformações:

- Folhas superiores: reflexão vertical.
- Folhas inferiores: reflexão horizontal.

Existe também um JPEG oculto de 1873 × 2499 px, com identificador:

`590bfdcd5a83326aec6251da626fd9b922b77679`

Esse JPEG não participa da renderização.

Para máxima fidelidade, reutilizar o PNG visível e preservar o enquadramento e as reflexões de cada canto, ou exportar as composições a partir das camadas originais.

Os nomes dos arquivos de origem não foram identificados.

Os demais ícones são vetores no Figma, sem nome de arquivo SVG de origem identificado.

---

## 11. Observações para implementação

### 11.1 Reutilização de componentes

Reutilizar componentes existentes do Login quando apropriado:

- Base de campo com ícone inicial.
- Botão preenchido.
- Botão Google contornado.
- Divisor.
- Composição da marca.

Preservar diferenças de posicionamento e a participação da borda no espaçamento interno dos campos.

### 11.2 Tema e fontes

Mapear as variáveis do Figma para os tokens semânticos já existentes no aplicativo.

Utilizar a família Inter nos pesos 400 e 600.

A correspondência exata com os nomes dos tokens do projeto Expo não é estabelecida pelo Figma.

### 11.3 Formulário e navegação

- Tipar os valores dos campos em TypeScript.
- Separar a apresentação da tela do serviço de cadastro.
- Prever estrutura para erros por campo e estado de envio.
- Não implementar o salto incondicional ao Login como se fosse cadastro bem-sucedido.
- Não implementar autenticação Google sem definição do fluxo.

### 11.4 Pendências de Produto

Precisam ser definidas antes da integração real:

- Política de senha.
- Obrigatoriedade dos campos.
- Validações.
- Mensagens de erro.
- Verificação de e-mail.
- Confirmação de sucesso.
- Tratamento de falhas de rede.
- Fluxo de autenticação Google.
- Comportamento da seta de retorno em produção.

### 11.5 Critérios de aceite

A implementação deverá ser comparada com o estado vazio do Figma em 390 × 844 px.

Verificar:

- Posicionamento e dimensões dos componentes.
- Cores e tipografia.
- Reflexões e enquadramento das duas folhas.
- Ícones dos campos, incluindo o envelope no campo Nome.
- Sequência de foco.
- Destinos de navegação confirmados.
- Rolagem em alturas reduzidas.
- Comportamento com teclado aberto.
- Ampliação de texto.

A tela deverá preservar a identidade visual do PlantCare e manter consistência com o Login, sem introduzir funcionalidades que não foram definidas.
