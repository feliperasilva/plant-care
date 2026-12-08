PlantCare

Documento de Requisitos Funcionais

Módulo do cliente e módulo da floricultura

Versão 1.1 • Dezembro de 2026

Documento elaborado a partir das telas e fluxos apresentados no
protótipo PlantCare. Requisitos não confirmados visualmente estão
identificados como sugestões ou pontos a validar.

# 1. Objetivo e escopo

Este documento reúne os requisitos funcionais identificados para o
PlantCare, contemplando a experiência do cliente e os recursos de
cadastro da floricultura apresentados no protótipo. O módulo do cliente
concentra o gerenciamento das plantas, seus cuidados e registros de
evolução, além da descoberta e consulta de floriculturas. O módulo da
floricultura documenta, nesta versão, o fluxo de criação da conta e o
cadastro inicial do estabelecimento.

## 1.1. Convenções

Obrigatório: campo indicado com asterisco (\*) nas telas ou necessário
para concluir o fluxo conforme o protótipo.

Opcional: campo explicitamente indicado como opcional ou sem
obrigatoriedade indicada.

A validar: comportamento ou campo não completamente demonstrado nas
imagens; deve ser confirmado antes da implementação.

Prioridade alta: necessário para os fluxos principais do MVP; prioridade
média: recurso complementar ou cuja implementação depende de integração.

## 1.2. Identidade visual e tipografia

As telas apresentadas utilizam a família tipográfica Inter. A
implementação deve reutilizar os tokens existentes no arquivo de design,
evitando criar uma paleta paralela.

  Token / variável    Valor identificado
  ------------------- --------------------
  primary             #2D6A4F
  primary-dark        #1B4332
  accent              #52B788
  background-soft     #D8F3DC
  background          #FAFAF7
  green-200           #B7E4C7
  green-500           #40916C
  green-700           #245740
  green-900           #123326
  text-primary        Neutral/gray-900
  text-secondary      Neutral/gray-700
  text-muted          Neutral/gray-600
  surface             Neutral/gray-50
  surface-secondary   Neutral/gray-100
  border              Neutral/gray-300
  action-primary      Green/green-600

Tipografia: Inter. Escala apresentada: 10, 12, 14, 16, 18, 20, 24, 28 e
32 px. Pesos: 400, 500, 600 e 700. Line-height: tight 1,2; normal 1,5;
relaxed 1,7.

# 2. Visão geral dos módulos

  -----------------------------------------------------------------------
  Módulo                  Escopo documentado      Prioridade
  ----------------------- ----------------------- -----------------------
  Cliente                 Home, plantas,          Alta
                          cadastro/edição,        
                          detalhes, cuidados,     
                          registros, perfil e     
                          preferências.           

  Descoberta              Listagem e pesquisa de  Alta
                          floriculturas, perfil   
                          público e ação de       
                          seguir.                 

  Floricultura            Cadastro do             Alta
                          estabelecimento e       
                          cadastro do             
                          responsável/acesso em   
                          duas etapas.            
  -----------------------------------------------------------------------

# 3. Módulo do cliente

Objetivo: permitir que a pessoa cadastre e acompanhe suas plantas,
consulte orientações de cuidado, registre sua evolução e descubra
floriculturas.

## 3.1. Home

A tela inicial reúne um resumo do jardim e atalhos para as principais
áreas do aplicativo.

Exibir saudação personalizada com o nome do usuário.

Exibir visão geral do jardim, incluindo quantidade de plantas
cadastradas e tarefas previstas para o dia.

Apresentar a seção "Cuidados de hoje", com plantas e tarefas pendentes;
cada item deve permitir acesso à planta correspondente.

Apresentar uma seção de floriculturas em destaque, com acesso à listagem
completa/descoberta.

Exibir recomendação de produto para o jardim, com imagem, nome,
floricultura, descrição, preço e ação para conhecer o produto (conteúdo
demonstrativo no protótipo).

Exibir resumo do clima atual e acesso à previsão.

Disponibilizar ação principal para adicionar planta.

Disponibilizar acesso às notificações e navegação inferior: Início,
Minhas plantas, Explorar, Clima e Perfil.

## 3.2. Minhas plantas

Exibir a quantidade de plantas cadastradas.

Listar plantas em cartões com foto, nome popular, espécie (quando
disponível), próxima tarefa/horário e situação de cuidado.

Disponibilizar busca por nome da planta.

Disponibilizar filtros: Todas, Precisam de cuidados e Saudáveis.

Permitir abrir os detalhes de uma planta selecionada.

Disponibilizar ação para adicionar uma nova planta.

## 3.3. Adicionar planta

  -----------------------------------------------------------------------
  Campo / ação            Obrigatoriedade         Observação
  ----------------------- ----------------------- -----------------------
  Foto da planta          Opcional                Adicionar foto pela
                                                  câmera ou selecionar
                                                  imagem da galeria; a
                                                  tela indica
                                                  identificação por IA
                                                  como opcional.

  Nome da planta          Obrigatório             Campo de texto; exemplo
                                                  exibido:
                                                  Costela-de-adão.

  Onde sua planta fica?   Opcional                Descrição livre da
                                                  localização dentro do
                                                  ambiente, por exemplo,
                                                  sala de estar ou perto
                                                  da janela.

  Ambiente                Seleção obrigatória     Opções: Interno,
                                                  Externo ou Ambos.

  Observações             Opcional                Campo de texto livre.

  Cadastrar planta        Ação                    Concluir o cadastro.
  -----------------------------------------------------------------------

## 3.4. Detalhes da planta

Exibir foto, nome, espécie (quando disponível), indicador de
atenção/saúde, localização e data de cadastro.

Exibir próximos cuidados com tipo de tarefa, data/horário e situação,
como pendente ou agendada.

Disponibilizar ação para registrar um cuidado realizado.

Disponibilizar ação para definir lembrete.

Exibir orientações de cuidado, incluindo iluminação, rega, umidade,
temperatura e solo, quando houver dados disponíveis.

Disponibilizar acesso às orientações completas.

Exibir informações climáticas relacionadas à planta, como temperatura,
condição do tempo e possibilidade de chuva, quando houver integração
disponível.

Exibir diário de evolução com fotos, datas e descrições.

Disponibilizar ação para adicionar registro de evolução.

Exibir histórico de cuidados realizados, com tipo, data e horário.

Disponibilizar menu de ações adicionais; opções exatas ainda devem ser
confirmadas.

## 3.5. Editar planta

A edição deve reutilizar os campos do cadastro, preenchidos previamente
com os dados existentes.

  -----------------------------------------------------------------------
  Campo                   Obrigatoriedade         Regra
  ----------------------- ----------------------- -----------------------
  Foto da planta          Opcional                Permitir manter ou
                                                  substituir a imagem.

  Nome da planta          Obrigatório             Permitir alterar o
                                                  nome.

  Localização             Opcional                Permitir alterar ou
                                                  remover a descrição do
                                                  local.

  Ambiente                Obrigatório             Permitir selecionar
                                                  Interno, Externo ou
                                                  Ambos.

  Observações             Opcional                Permitir alterar ou
                                                  remover o texto.
  -----------------------------------------------------------------------

A identificação por IA deve apresentar o nome popular, o nome científico
quando disponível e informações/orientações de cuidado retornadas pelo
serviço. O usuário poderá corrigir manualmente o nome da planta caso a
identificação esteja incorreta.

## 3.6. Adicionar registro de evolução

  -----------------------------------------------------------------------
  Campo                   Obrigatoriedade         Regra
  ----------------------- ----------------------- -----------------------
  Descrição               Obrigatório             Texto livre descrevendo
                                                  uma mudança, observação
                                                  ou acontecimento
                                                  relacionado à planta.

  Data do registro        Obrigatório             Data à qual o registro
                                                  se refere; definir se
                                                  inicia preenchida com a
                                                  data atual.

  Foto                    Opcional                Permitir anexar uma
                                                  imagem para documentar
                                                  a evolução.
  -----------------------------------------------------------------------

O registro deve ficar associado à planta selecionada e aparecer no
diário de evolução em ordem cronológica. Na primeira versão, o registro
será composto por descrição livre, data e uma foto opcional, sem
categorias predefinidas.

## 3.7. Histórico de registros e cuidados

Diário de evolução: apresentar fotos, datas e descrições dos registros
adicionados pelo usuário.

Histórico de cuidados: apresentar ações como rega, adubação e poda, com
data e horário.

Manter os dois históricos separados, pois representam informações
diferentes.

Recomendação para o MVP: permitir editar e excluir registros. A exclusão
deve solicitar confirmação antes de remover definitivamente o registro e
sua foto associada.

## 3.8. Perfil do usuário

  -----------------------------------------------------------------------
  Seção                               Informações/ações identificadas
  ----------------------------------- -----------------------------------
  Dados do usuário                    Foto, nome, e-mail e ação Editar
                                      perfil.

  Floriculturas que sigo              Área para listar as lojas seguidas
                                      pelo usuário.

  Minha conta                         Dados pessoais, alterar senha e
                                      privacidade e segurança.

  Preferências                        Notificações com controle
                                      liga/desliga; localização; unidade
                                      de temperatura (°C no exemplo).

  Suporte                             Central de ajuda, Sobre o PlantCare
                                      e Política de privacidade.

  Sessão                              Sair da conta.
  -----------------------------------------------------------------------

Recomendação para o MVP: permitir editar nome, foto de perfil e e-mail;
alteração de senha com senha atual, nova senha e confirmação;
preferências de notificações e unidade de temperatura; acesso à política
de privacidade e solicitação de exclusão da conta.

# 4. Módulo de descoberta de floriculturas

Objetivo: permitir que o cliente encontre floriculturas disponíveis,
consulte informações públicas e acompanhe lojas de interesse.

## 4.1. Descoberta/listagem

Exibir título e texto de orientação para encontrar lojas e descobrir
produtos.

Disponibilizar campo de busca por nome da floricultura.

Exibir seção de lojas disponíveis e quantidade de resultados.

Apresentar cada resultado com nome, localização e ação para abrir o
perfil público.

A tela de referência apresenta uma loja demonstrativa; a listagem deverá
comportar múltiplos resultados.

## 4.2. Pesquisa e resultados

Permitir pesquisar floriculturas pelo nome.

Atualizar a listagem conforme o termo pesquisado.

Exibir nome, cidade/estado e acesso ao perfil em cada resultado.

Filtros por categoria, distância, avaliação ou horário não aparecem nas
telas fornecidas; não fazem parte dos requisitos confirmados.

## 4.3. Perfil público da floricultura

Exibir imagem de capa, nome da loja e descrição curta.

Exibir localização e horário de funcionamento.

Disponibilizar ação para contato via WhatsApp.

Disponibilizar botão Seguir/Deixar de seguir.

Exibir catálogo de produtos, quando houver produtos cadastrados, com
imagem, nome, categoria e preço conforme disponibilidade.

Quando não houver produtos, exibir estado vazio informando que o
catálogo ainda não foi cadastrado.

Exibir seção Sobre a floricultura com descrição institucional.

Exibir endereço, horário de funcionamento e informações de
entrega/retirada quando fornecidas.

Disponibilizar ação Ver região no mapa.

## 4.4. Floriculturas seguidas

Exibir no perfil do usuário a seção "Floriculturas que sigo".

Listar as floriculturas seguidas pelo usuário.

Permitir acessar o perfil público de cada loja.

Permitir deixar de seguir uma floricultura.

O estado vazio deve orientar o usuário de que as lojas seguidas
aparecerão nessa área.

# 5. Módulo da floricultura

Objetivo: documentar o fluxo de cadastro inicial de uma floricultura no
PlantCare. As telas recebidas apresentam um cadastro em duas etapas. O
painel de gestão da loja não está incluído neste escopo de telas.

## 5.1. Cadastro --- Etapa 1: Dados da floricultura

A primeira etapa coleta informações comerciais e o endereço do
estabelecimento.

  -----------------------------------------------------------------------
  Campo                   Obrigatoriedade         Formato/observação
  ----------------------- ----------------------- -----------------------
  Nome da floricultura    Obrigatório             Texto; exemplo:
                                                  Floricultura Verde
                                                  Vida.

  CNPJ                    Obrigatório             Formato mascarado:
                                                  00.000.000/0000-00.

  Telefone ou WhatsApp    Obrigatório             Telefone com DDD.
  comercial                                       

  E-mail comercial        Obrigatório             Endereço de e-mail.

  CEP                     Obrigatório             Formato 00000-000.

  Estado                  Obrigatório             Seleção em lista.

  Cidade                  Obrigatório             Texto/seleção a
                                                  definir.

  Bairro                  Obrigatório             Texto.

  Rua ou avenida          Obrigatório             Texto.

  Número                  Obrigatório             Texto ou numérico.

  Complemento             Opcional                Exemplo: loja 2, sala
                                                  ou bloco.
  -----------------------------------------------------------------------

Exibir indicador de progresso com as etapas 1 --- Dados da floricultura
e 2 --- Responsável e acesso.

Disponibilizar ação Voltar para o início.

Disponibilizar ação Voltar e ação Continuar.

Validar os campos obrigatórios antes de avançar.

Preservar os dados preenchidos caso o usuário retorne à etapa anterior.

## 5.2. Cadastro --- Etapa 2: Responsável e acesso

  -----------------------------------------------------------------------
  Campo                   Obrigatoriedade         Formato/observação
  ----------------------- ----------------------- -----------------------
  Nome completo do        Obrigatório             Nome da pessoa
  responsável                                     responsável pelo
                                                  gerenciamento da conta.

  Telefone de contato     Obrigatório             Telefone com DDD.

  E-mail de acesso        Obrigatório             E-mail utilizado para
                                                  acesso à conta.

  Senha                   Obrigatório             A tela orienta mínimo
                                                  de 8 caracteres, com
                                                  letras e números.

  Confirmar senha         Obrigatório             Deve ser igual à senha
                                                  informada.
  -----------------------------------------------------------------------

Exibir progresso indicando a conclusão da etapa 1 e a etapa 2 ativa.

Permitir visualizar/ocultar os campos de senha.

Validar os campos obrigatórios e a correspondência entre senha e
confirmação.

Exibir aviso do piloto: o cadastro pode continuar sem selecionar
assinatura; contratação e cobrança recorrente serão tratadas
separadamente no piloto.

Disponibilizar ações Voltar e Continuar.

## 5.3. Regras gerais do cadastro da floricultura

RF-FL-001 --- Cadastro em etapas. O sistema deve conduzir o usuário
pelas duas etapas na ordem apresentada: dados da floricultura e
responsável/acesso. \[Prioridade: Alta\]

RF-FL-002 --- Validação de obrigatoriedade. O sistema deve impedir o
avanço quando houver campos obrigatórios vazios ou inválidos.
\[Prioridade: Alta\]

RF-FL-003 --- Validação de CNPJ. O sistema deve validar o formato do
CNPJ informado; a validação cadastral externa depende de integração e
não está demonstrada nas telas. \[Prioridade: Alta\]

RF-FL-004 --- Validação de e-mail. O sistema deve validar o formato dos
e-mails comercial e de acesso. \[Prioridade: Alta\]

RF-FL-005 --- Validação de senha. O sistema deve exigir ao menos 8
caracteres, incluindo letras e números, e confirmar a igualdade entre
senha e confirmação. \[Prioridade: Alta\]

RF-FL-006 --- Conclusão do cadastro. Ao concluir a segunda etapa, o
sistema deve registrar os dados e encaminhar o usuário para o próximo
fluxo definido para a floricultura. A tela de destino ainda não foi
fornecida. \[Prioridade: Alta\]

## 5.4. Fora do escopo confirmado

As imagens atuais não especificam o painel da floricultura, gestão de
produtos, estoque, vendas, pedidos, clientes, relatórios, cobrança ou
configuração de assinatura. Esses recursos não devem ser tratados como
requisitos confirmados deste documento sem telas ou decisões adicionais.

# 6. Catálogo resumido de requisitos funcionais

Os requisitos abaixo consolidam os comportamentos identificados nas
telas. A numeração por módulo facilita rastreabilidade durante a
implementação.

## Cliente --- Home e navegação

RF-CLI-001 --- Exibir home personalizada. Apresentar saudação, resumo do
jardim, tarefas e atalhos. \[Prioridade: Alta\]

RF-CLI-002 --- Exibir cuidados do dia. Listar tarefas pendentes
relacionadas às plantas e permitir abrir seus detalhes. \[Prioridade:
Alta\]

RF-CLI-003 --- Exibir floriculturas em destaque. Apresentar lojas e
permitir navegar para a descoberta. \[Prioridade: Alta\]

RF-CLI-004 --- Exibir produto recomendado. Apresentar produto, preço,
loja e ação de visualização, se houver dados. \[Prioridade: Alta\]

RF-CLI-005 --- Exibir clima. Apresentar resumo climático e acesso à
previsão. \[Prioridade: Alta\]

RF-CLI-006 --- Navegação principal. Disponibilizar Início, Minhas
plantas, Explorar, Clima e Perfil. \[Prioridade: Alta\]

## Cliente --- Plantas

RF-CLI-007 --- Listar plantas. Exibir plantas cadastradas com dados
resumidos. \[Prioridade: Alta\]

RF-CLI-008 --- Pesquisar plantas. Filtrar a lista pelo nome.
\[Prioridade: Alta\]

RF-CLI-009 --- Filtrar plantas. Disponibilizar filtros Todas, Precisam
de cuidados e Saudáveis. \[Prioridade: Alta\]

RF-CLI-010 --- Cadastrar planta. Registrar foto opcional, nome,
localização opcional, ambiente e observações opcionais. \[Prioridade:
Alta\]

RF-CLI-011 --- Consultar detalhes. Exibir dados da planta, cuidados,
orientações, clima e históricos disponíveis. \[Prioridade: Alta\]

RF-CLI-012 --- Editar planta. Permitir alterar os campos do cadastro,
respeitando obrigatoriedade. \[Prioridade: Alta\]

RF-CLI-013 --- Registrar cuidado. Permitir registrar um cuidado
realizado a partir dos detalhes da planta. \[Prioridade: Alta\]

RF-CLI-014 --- Definir lembrete. Permitir iniciar a configuração de um
lembrete para cuidado. \[Prioridade: Alta\]

RF-CLI-015 --- Adicionar registro de evolução. Salvar descrição, data e
foto opcional vinculadas à planta. \[Prioridade: Alta\]

RF-CLI-016 --- Consultar diário de evolução. Listar registros com data,
descrição e foto, quando houver. \[Prioridade: Alta\]

RF-CLI-017 --- Consultar histórico de cuidados. Listar cuidados
realizados com data e horário. \[Prioridade: Alta\]

## Cliente --- Perfil

RF-CLI-018 --- Consultar perfil. Exibir dados básicos e opções de conta,
preferências e suporte. \[Prioridade: Alta\]

RF-CLI-019 --- Editar perfil. Disponibilizar acesso à edição dos dados
pessoais. \[Prioridade: Alta\]

RF-CLI-020 --- Gerenciar preferências. Permitir controlar notificações,
localização e unidade de temperatura. \[Prioridade: Alta\]

RF-CLI-021 --- Acessar suporte e informações. Disponibilizar central de
ajuda, sobre e política de privacidade. \[Prioridade: Alta\]

RF-CLI-022 --- Encerrar sessão. Disponibilizar ação para sair da conta.
\[Prioridade: Alta\]

## Descoberta de floriculturas

RF-DES-001 --- Listar floriculturas. Exibir lojas disponíveis com nome,
localização e acesso ao perfil. \[Prioridade: Alta\]

RF-DES-002 --- Pesquisar floriculturas. Permitir busca por nome.
\[Prioridade: Alta\]

RF-DES-003 --- Consultar perfil público. Exibir dados comerciais,
contato, endereço, horário e descrição. \[Prioridade: Alta\]

RF-DES-004 --- Consultar catálogo. Exibir produtos ou estado vazio
quando não houver produtos. \[Prioridade: Alta\]

RF-DES-005 --- Contatar floricultura. Disponibilizar ação de contato via
WhatsApp. \[Prioridade: Alta\]

RF-DES-006 --- Seguir floricultura. Permitir seguir e deixar de seguir
uma loja. \[Prioridade: Alta\]

RF-DES-007 --- Consultar lojas seguidas. Exibir lojas acompanhadas no
perfil do usuário. \[Prioridade: Alta\]

RF-DES-008 --- Consultar localização. Disponibilizar ação para
visualizar a região no mapa. \[Prioridade: Alta\]

## Floricultura --- Cadastro

RF-FL-001 --- Cadastro em etapas. Conduzir o cadastro em duas etapas.
\[Prioridade: Alta\]

RF-FL-002 --- Validar dados comerciais. Validar preenchimento e formato
dos campos da primeira etapa. \[Prioridade: Alta\]

RF-FL-003 --- Validar responsável e acesso. Validar dados pessoais,
telefone, e-mail e senha. \[Prioridade: Alta\]

RF-FL-004 --- Preservar dados entre etapas. Manter os dados ao navegar
entre as etapas. \[Prioridade: Alta\]

RF-FL-005 --- Concluir cadastro. Registrar as informações e encaminhar
para o fluxo seguinte, ainda a definir. \[Prioridade: Alta\]

# 7. Requisitos não funcionais e orientações de implementação

Responsividade: as telas devem adaptar-se a dispositivos móveis e
tablets, mantendo legibilidade, hierarquia e áreas de toque adequadas.

Consistência visual: utilizar Inter e os tokens de cor, tipografia e
semântica já existentes no projeto.

Acessibilidade: associar rótulos aos campos, indicar obrigatoriedade,
apresentar mensagens de validação compreensíveis e não depender apenas
de cor para comunicar estados.

Estados de interface: prever carregamento, sucesso, erro, lista vazia e
ausência de conexão para operações que dependam de dados externos.

Privacidade: proteger dados pessoais e credenciais; senhas não devem ser
exibidas em texto aberto por padrão.

Integridade: associar plantas, cuidados e registros ao usuário correto;
associar cadastro da floricultura aos dados do responsável.

Integrações: identificação por IA, clima, mapas, WhatsApp e dados de
produtos dependem de serviços externos e devem possuir comportamento
alternativo quando indisponíveis.

# 8. Pontos pendentes de definição

  -------------------------------------------------------------------------
  Ponto                   Definição / decisão       Status
                          recomendada               
  ----------------------- ------------------------- -----------------------
  Home --- clima          Buscar dados de clima em  Definido
                          uma API meteorológica.    
                          Usar a localização do     
                          usuário quando            
                          autorizada; se não houver 
                          permissão, permitir       
                          informar uma cidade       
                          manualmente. Exibir       
                          estado alternativo quando 
                          a API estiver             
                          indisponível.             

  Home --- tarefas do dia Exibir tarefas agendadas  Definido
                          para hoje e também        
                          tarefas atrasadas que     
                          ainda não foram           
                          concluídas. Identificar   
                          visualmente o que está    
                          atrasado.                 

  Home --- produtos       O critério de             Pendente
  recomendados            recomendação ainda será   
                          discutido pela equipe.    
                          Manter a seção como       
                          conteúdo demonstrativo ou 
                          ocultá-la no MVP até      
                          existir uma regra         
                          confiável.                

  Identificação por IA    Consumir uma API de       Parcialmente definido
                          identificação de plantas  
                          a partir da foto. Exibir  
                          nome popular, nome        
                          científico quando         
                          disponível e              
                          informações/orientações   
                          de cuidado retornadas.    
                          Permitir correção manual  
                          do nome pelo usuário.     
                          Registrar o serviço/API   
                          escolhido quando a equipe 
                          confirmar a opção.        

  Cuidados e lembretes    Campos recomendados: tipo Definido como proposta
                          de cuidado (rega,         para o MVP
                          adubação, poda ou outro), 
                          data, horário e           
                          observação opcional.      
                          Recorrência opcional: não 
                          repetir, diariamente,     
                          semanalmente ou intervalo 
                          personalizado em dias. Ao 
                          concluir, registrar tipo, 
                          data e horário no         
                          histórico; se recorrente, 
                          gerar a próxima           
                          ocorrência.               

  Notificações            Solicitar permissão no    Definido como proposta
                          contexto em que o usuário para o MVP
                          ativar um lembrete,       
                          explicando o benefício.   
                          Enviar uma notificação    
                          por ocorrência no horário 
                          configurado; respeitar a  
                          permissão do sistema e    
                          oferecer controle         
                          liga/desliga nas          
                          preferências.             

  Registros de evolução   Descrição obrigatória,    Definido
                          data obrigatória          
                          (preenchida inicialmente  
                          com a data atual e        
                          editável) e uma foto      
                          opcional. Aceitar JPG,    
                          PNG e WEBP; limite        
                          recomendado de 10 MB por  
                          imagem, com compressão    
                          antes do envio quando     
                          possível. Permitir editar 
                          e excluir, sempre pedindo 
                          confirmação para          
                          exclusão.                 

  Conta do cliente        Permitir editar nome,     Definido como proposta
                          foto de perfil e e-mail.  para o MVP
                          Alteração de senha com    
                          senha atual, nova senha e 
                          confirmação. Manter       
                          preferências de           
                          notificações e unidade de 
                          temperatura.              
                          Disponibilizar política   
                          de privacidade e          
                          solicitação de exclusão   
                          da conta.                 

  Descoberta de           Ordenar alfabeticamente   Definido como proposta
  floriculturas           pelo nome como padrão,    para o MVP
                          sem exigir localização.   
                          Implementar carregamento  
                          incremental               
                          (paginação/infinite       
                          scroll) quando houver     
                          muitos resultados. Não    
                          incluir filtros           
                          adicionais no MVP; manter 
                          busca por nome.           

  Cadastro da             Validar formato e dígitos Parcialmente definido
  floricultura            verificadores do CNPJ no  
                          cadastro; deixar consulta 
                          externa de situação       
                          cadastral para uma etapa  
                          posterior. Validar        
                          formato de e-mail e       
                          telefone. Recomenda-se    
                          confirmar o e-mail de     
                          acesso por link;          
                          confirmação por           
                          SMS/WhatsApp pode ficar   
                          fora do MVP. Após         
                          concluir, exibir          
                          confirmação e encaminhar  
                          para o painel quando ele  
                          estiver implementado.     

  Painel da floricultura  As telas e                Pendente
                          funcionalidades de gestão 
                          ainda não foram           
                          fornecidas. Especificar   
                          em documento separado     
                          quando o escopo do painel 
                          for retomado.             
  -------------------------------------------------------------------------

Observação: as definições classificadas como "proposta para o MVP" são
recomendações de escopo para facilitar a implementação inicial e podem
ser ajustadas pela equipe. A escolha final da API de clima e da API de
identificação por IA deve ser registrada na documentação técnica do
projeto.

# 9. Premissas e limites deste documento

O conteúdo foi elaborado com base nas imagens fornecidas do protótipo e
nas definições explicitadas durante a conversa. Quando uma
funcionalidade aparece apenas como botão, atalho ou rótulo, o documento
registra a ação sem presumir todos os campos da tela seguinte. Campos e
comportamentos marcados como pendentes devem ser confirmados antes de
serem considerados escopo fechado. O cadastro da floricultura está
documentado; o painel administrativo não está especificado.
