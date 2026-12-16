import type {
  CareMatchLevel,
  CareRecommendationSource,
  PlantCareRecommendation,
  PlantCareRecommendationRequest,
} from '../contracts/plant-care-advisor.port';

type CareProfileTemplate = Omit<
  PlantCareRecommendation,
  'source' | 'matchLevel'
>;

const SPECIES_CATALOG: Record<string, CareProfileTemplate> = {
  'monstera deliciosa': {
    watering: {
      intervalDays: 7,
      summary:
        'Regue quando os primeiros 3 a 5 cm do solo estiverem secos, geralmente 1 vez por semana.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante; evite sol direto forte nas folhas.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary:
        'Adube mensalmente na primavera e verão com fertilizante equilibrado para folhagens.',
    },
    pruning: {
      summary:
        'Remova folhas amareladas ou danificadas na base para estimular novos brotos.',
    },
    rainSensitive: false,
    warnings: [
      'Tóxica para cães e gatos se ingerida.',
      'Evite pratinho com água acumulada para não apodrecer as raízes.',
    ],
    summary:
      'Costela-de-Adão: prefere luz indireta brilhante, rega a cada ~7 dias quando o solo secar na superfície e boa drenagem.',
  },
  'zamioculcas zamiifolia': {
    watering: {
      intervalDays: 14,
      summary:
        'Regue apenas quando o substrato estiver completamente seco, em média a cada 14 dias.',
    },
    light: {
      level: 'LOW_LIGHT',
      summary:
        'Tolera meia-sombra e ambientes internos com pouca luz, mas cresce melhor com luz indireta.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube a cada 2 meses na primavera e verão com dose suave.',
    },
    pruning: {
      summary: 'Corte apenas hastes secas ou amareladas rente ao substrato.',
    },
    rainSensitive: true,
    warnings: [
      'Muito sensível ao excesso de água e chuva constante (risco de podridão dos rizomas).',
      'Tóxica para pets e humanos se ingerida.',
    ],
    summary:
      'Zamioculca: planta rústica de baixa manutenção; regue a cada ~14 dias com solo seco e evite encharcamento.',
  },
  'epipremnum aureum': {
    watering: {
      intervalDays: 6,
      summary:
        'Regue quando os 2 a 3 cm superiores do solo secarem, cerca de 1 a 2 vezes por semana.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary:
        'Luz indireta moderada a brilhante; tolera sombra parcial, mas perde variegação no escuro.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube a cada 30 dias durante os meses mais quentes.',
    },
    pruning: {
      summary:
        'Pode pontas muito longas para estimular ramificação e manter o formato cheio.',
    },
    rainSensitive: false,
    warnings: ['Tóxica para cães e gatos se mastigada.'],
    summary:
      'Jiboia: prefere luz indireta, rega a cada ~6 dias e solo leve bem drenado.',
  },
  'spathiphyllum wallisii': {
    watering: {
      intervalDays: 4,
      summary:
        'Mantenha o solo levemente úmido, regando a cada 3 a 5 dias sem encharcar.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary:
        'Luz indireta difusa ou meia-sombra; sol direto queima as folhas.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary:
        'Fertilize mensalmente com adubo para plantas floríferas na primavera e verão.',
    },
    pruning: {
      summary:
        'Retire flores murchas e folhas secas na base para estimular novas florações.',
    },
    rainSensitive: false,
    warnings: ['Tóxica para animais domésticos se ingerida.'],
    summary:
      'Lírio-da-paz: gosta de solo levemente úmido (rega a cada ~4 dias), boa umidade e luz indireta.',
  },
  'dracaena trifasciata': {
    watering: {
      intervalDays: 14,
      summary:
        'Regue pouco, apenas quando o solo estiver totalmente seco (~14 dias).',
    },
    light: {
      level: 'PARTIAL_SHADE',
      summary:
        'Adapta-se desde meia-sombra até sol filtrado; evite mudanças bruscas.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube a cada 2 meses na primavera/verão com adubo diluído.',
    },
    pruning: {
      summary: 'Remova apenas folhas secas ou danificadas na base.',
    },
    rainSensitive: true,
    warnings: [
      'Sensível a chuvas frequentes se o vaso não tiver excelente drenagem.',
      'Levemente tóxica para pets.',
    ],
    summary:
      'Espada-de-São-Jorge: muito resistente; regue a cada ~14 dias com solo seco e proteja de encharcamento.',
  },
  'sansevieria trifasciata': {
    watering: {
      intervalDays: 14,
      summary:
        'Regue pouco, apenas quando o solo estiver totalmente seco (~14 dias).',
    },
    light: {
      level: 'PARTIAL_SHADE',
      summary: 'Adapta-se desde meia-sombra até sol filtrado.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube a cada 2 meses na primavera/verão.',
    },
    pruning: {
      summary: 'Remova apenas folhas secas ou danificadas na base.',
    },
    rainSensitive: true,
    warnings: [
      'Sensível a encharcamento e chuva excessiva.',
      'Levemente tóxica para pets.',
    ],
    summary:
      'Espada-de-São-Jorge: muito resistente; regue a cada ~14 dias com solo seco e proteja de encharcamento.',
  },
  'ficus lyrata': {
    watering: {
      intervalDays: 7,
      summary:
        'Regue quando os primeiros 4 cm do substrato secarem (~7 dias), mantendo drenagem eficiente.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary:
        'Necessita de bastante luz indireta brilhante (próxima a janelas bem iluminadas).',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary:
        'Pode a ponta superior na primavera se quiser controlar a altura e estimular copas.',
    },
    rainSensitive: true,
    warnings: [
      'Não gosta de correntes de ar frio nem de mudanças constantes de lugar.',
      'Seiva leitosa pode irritar pele e é tóxica para pets.',
    ],
    summary:
      'Ficus Lyrata: precisa de muita luz indireta brilhante, rega semanal quando o topo secar e estabilidade de local.',
  },
  'ficus elastica': {
    watering: {
      intervalDays: 8,
      summary:
        'Regue quando os 3 a 4 cm superiores do solo estiverem secos (~8 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta intensa; tolera sol suave da manhã.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube a cada 30 dias na fase de crescimento.',
    },
    pruning: {
      summary:
        'Limpe as folhas com pano úmido e remova folhas inferiores secas.',
    },
    rainSensitive: false,
    warnings: ['Seiva tóxica para cães e gatos.'],
    summary:
      'Ficus Elástica (Árvore-da-borracha): luz indireta forte, rega a cada ~8 dias e limpeza periódica das folhas.',
  },
  'aloe vera': {
    watering: {
      intervalDays: 14,
      summary:
        'Regue profundamente e só volte a regar quando o solo secar por completo (~14 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Prefere sol pleno ou local muito iluminado (mínimo 4–6h de sol).',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 60,
      summary:
        'Use fertilizante específico para cactos e suculentas a cada 2 meses na primavera/verão.',
    },
    pruning: {
      summary: 'Retire folhas externas secas ou danificadas na base.',
    },
    rainSensitive: true,
    warnings: [
      'Proteja de chuvas contínuas para evitar apodrecimento do miolo.',
      'Use substrato arenoso com furos de drenagem.',
    ],
    summary:
      'Babosa (Aloe vera): sol pleno, substrato bem drenado e rega espaçada (~14 dias); sensível a chuva excessiva.',
  },
  'phalaenopsis amabilis': {
    watering: {
      intervalDays: 7,
      summary:
        'Regue por imersão rápida ou escorrendo água nas raízes quando o substrato secar (~7 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz filtrada/indireta brilhante; nunca deixe no sol direto forte.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 15,
      summary: 'Adube quinzenalmente com fertilizante próprio para orquídeas.',
    },
    pruning: {
      summary:
        'Após a queda das flores, corte a haste seca acima do terceiro nó ou na base se secar inteira.',
    },
    rainSensitive: true,
    warnings: [
      'Nunca deixe água acumulada no miolo das folhas (risco de podridão).',
      'Cultive em casca de pinus/carvão, nunca em terra comum.',
    ],
    summary:
      'Orquídea Phalaenopsis: substrato aerado, luz indireta, rega a cada ~7 dias sem molhar o miolo.',
  },
  'ocimum basilicum': {
    watering: {
      intervalDays: 2,
      summary:
        'Mantenha o solo levemente úmido com regas frequentes (a cada 1 a 2 dias no calor).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Precisa de sol direto por pelo menos 4 a 6 horas diárias.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 20,
      summary: 'Adube a cada 20 dias com húmus de minhoca ou adubo orgânico.',
    },
    pruning: {
      summary:
        'Pode as pontas e remova botões florais para prolongar a vida e estimular folhas novas.',
    },
    rainSensitive: false,
    warnings: ['Evite molhar as folhas à noite para prevenir fungos.'],
    summary:
      'Manjericão: muito sol direto, regas frequentes (~2 dias) e podas regulares das pontas e flores.',
  },
  'rosmarinus officinalis': {
    watering: {
      intervalDays: 5,
      summary:
        'Regue apenas quando o solo estiver seco na superfície (~4 a 6 dias); prefere solo mais seco.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno intenso (6+ horas por dia) e boa ventilação.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 45,
      summary: 'Adubação leve a cada 45 dias; não exige solo muito rico.',
    },
    pruning: {
      summary: 'Faça podas leves após a floração para manter o arbusto compacto.',
    },
    rainSensitive: true,
    warnings: [
      'Muito sensível a excesso de umidade e chuva contínua nas raízes.',
    ],
    summary:
      'Alecrim: sol pleno, solo arenoso bem drenado e rega moderada (~5 dias); evite encharcamento.',
  },
  'salvia rosmarinus': {
    watering: {
      intervalDays: 5,
      summary:
        'Regue apenas quando o solo estiver seco na superfície (~4 a 6 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno intenso (6+ horas por dia) e boa ventilação.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 45,
      summary: 'Adubação leve a cada 45 dias.',
    },
    pruning: {
      summary: 'Podas leves após a floração mantêm a planta vigorosa.',
    },
    rainSensitive: true,
    warnings: ['Sensível a encharcamento e chuva contínua.'],
    summary:
      'Alecrim: sol pleno, solo bem drenado e rega moderada (~5 dias); evite encharcamento.',
  },
  'lavandula angustifolia': {
    watering: {
      intervalDays: 6,
      summary:
        'Regue quando o solo secar (~5 a 7 dias), diretamente na base sem molhar as flores.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno (6+ horas diárias) e local bem arejado.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adubação leve bimestral; prefere solos pobres e drenados.',
    },
    pruning: {
      summary: 'Corte as hastes florais secas após a floração.',
    },
    rainSensitive: true,
    warnings: [
      'Alta umidade e chuvas prolongadas favorecem fungos nas raízes.',
    ],
    summary:
      'Lavanda: sol pleno, ventilação, rega moderada (~6 dias) e proteção contra encharcamento.',
  },
  'chlorophytum comosum': {
    watering: {
      intervalDays: 5,
      summary:
        'Regue quando o topo do solo secar (~4 a 6 dias); tolera breves períodos secos.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante ou meia-sombra.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Apare pontas secas e separe mudinhas dos estolões se desejar.',
    },
    rainSensitive: false,
    warnings: ['Segura para pets (não tóxica).'],
    summary:
      'Clorofito: fácil de cuidar, segura para pets; luz indireta e rega a cada ~5 dias.',
  },
  'nephrolepis exaltata': {
    watering: {
      intervalDays: 3,
      summary:
        'Mantenha o substrato constantemente úmido (não encharcado), regando a cada 2 a 4 dias.',
    },
    light: {
      level: 'PARTIAL_SHADE',
      summary: 'Meia-sombra ou luz indireta suave; evite sol direto e vento.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente com fertilizante suave para folhagens.',
    },
    pruning: {
      summary: 'Corte frondes secas ou amareladas rente à base.',
    },
    rainSensitive: false,
    warnings: [
      'Folhas ressecam rapidamente em ar muito seco ou próximo a ar-condicionado.',
    ],
    summary:
      'Samambaia-americana: ama umidade, meia-sombra e regas frequentes (~3 dias).',
  },
  'anthurium andraeanum': {
    watering: {
      intervalDays: 5,
      summary: 'Regue quando o topo do substrato secar (~4 a 6 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante; sol direto queima folhas e flores.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube a cada 30 dias com NPK para floração.',
    },
    pruning: {
      summary: 'Remova flores velhas e folhas amareladas na base.',
    },
    rainSensitive: false,
    warnings: ['Tóxica para cães, gatos e humanos se ingerida.'],
    summary:
      'Antúrio: substrato leve e aerado, luz indireta e rega a cada ~5 dias.',
  },
  'crassula ovata': {
    watering: {
      intervalDays: 14,
      summary: 'Regue somente quando o solo estiver totalmente seco (~14 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno ou muita claridade direta.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 60,
      summary: 'Fertilizante para suculentas a cada 2 meses na primavera/verão.',
    },
    pruning: {
      summary: 'Pode ramos alongados na primavera para manter copa firme.',
    },
    rainSensitive: true,
    warnings: [
      'Muito sensível a excesso de chuva e solo encharcado.',
      'Levemente tóxica para pets.',
    ],
    summary:
      'Planta-jade: suculenta de muita luz, rega espaçada (~14 dias) e proteção contra chuva forte.',
  },
  'kalanchoe blossfeldiana': {
    watering: {
      intervalDays: 10,
      summary: 'Regue quando o substrato secar (~8 a 10 dias), sem encharcar.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Muita claridade ou sol suave da manhã para estimular floração.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente durante a floração.',
    },
    pruning: {
      summary: 'Corte hastes de flores secas para estimular nova brotação.',
    },
    rainSensitive: true,
    warnings: ['Sensível a chuvas frequentes.', 'Tóxica para cães e gatos.'],
    summary:
      'Calandiva (Kalanchoe): bastante luz, rega a cada ~10 dias e proteção contra excesso de chuva.',
  },
  'pilea peperomioides': {
    watering: {
      intervalDays: 7,
      summary: 'Regue quando os primeiros 3 cm do solo secarem (~7 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary:
        'Luz indireta brilhante; gire o vaso semanalmente para crescer reta.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adubo líquido diluído a cada 30 dias na primavera/verão.',
    },
    pruning: {
      summary: 'Retire folhas inferiores velhas quando amarelarem.',
    },
    rainSensitive: true,
    warnings: ['Segura para pets; evite encharcar o vaso.'],
    summary:
      'Planta-chinesa-do-dinheiro: luz indireta brilhante, rega semanal e boa drenagem.',
  },
  'tradescantia zebrina': {
    watering: {
      intervalDays: 5,
      summary: 'Regue quando a superfície do solo secar (~4 a 6 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary:
        'Muita luz indireta para manter a cor roxa vibrante das folhas.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Belisque as pontas para evitar ramos ralos na base.',
    },
    rainSensitive: false,
    warnings: ['Seiva pode causar leve irritação em animais e pele sensível.'],
    summary:
      'Lambari-roxo: luz indireta intensa para manter a cor e rega a cada ~5 dias.',
  },
  'hibiscus rosa-sinensis': {
    watering: {
      intervalDays: 3,
      summary: 'Regue com regularidade (~2 a 4 dias) mantendo solo úmido.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno (mínimo 5–6 horas diárias) para florir bem.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 20,
      summary: 'Adubo rico em potássio/fósforo a cada 20 dias na floração.',
    },
    pruning: {
      summary: 'Faça poda de formação no final do inverno.',
    },
    rainSensitive: false,
    warnings: ['Observe pulgões e cochonilhas em brotos novos.'],
    summary:
      'Hibisco: sol pleno, rega frequente (~3 dias) e adubação regular para floração contínua.',
  },
  'solanum lycopersicum': {
    watering: {
      intervalDays: 2,
      summary:
        'Regue na base a cada 1 a 2 dias mantendo umidade constante sem molhar as folhas.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno (6 a 8 horas diárias).',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 15,
      summary: 'Adube quinzenalmente com composto orgânico ou adubo rico em cálcio/potássio.',
    },
    pruning: {
      summary: 'Remova brotos laterais ("ladrões") e folhas inferiores encostadas no solo.',
    },
    rainSensitive: true,
    warnings: [
      'Chuvas intensas favorecem fungos nas folhas e rachadura nos frutos.',
    ],
    summary:
      'Tomateiro: sol pleno, rega regular na base (~2 dias) e proteção contra excesso de chuva nas folhas.',
  },
};

const GENUS_CATALOG: Record<string, CareProfileTemplate> = {
  monstera: SPECIES_CATALOG['monstera deliciosa'],
  philodendron: {
    watering: {
      intervalDays: 6,
      summary: 'Regue quando os primeiros 3 cm do substrato estiverem secos (~6 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta moderada a brilhante; evite sol direto forte.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Retire folhas secas ou amareladas na base.',
    },
    rainSensitive: false,
    warnings: ['Geralmente tóxico para cães e gatos se ingerido.'],
    summary:
      'Filodendro: prefere luz indireta, rega a cada ~6 dias e substrato leve e drenável.',
  },
  ficus: SPECIES_CATALOG['ficus elastica'],
  dracaena: SPECIES_CATALOG['dracaena trifasciata'],
  sansevieria: SPECIES_CATALOG['sansevieria trifasciata'],
  echeveria: {
    watering: {
      intervalDays: 12,
      summary: 'Regue apenas quando o solo estiver seco, evitando molhar a roseta (~12 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol direto suave (manhã/fim de tarde) ou claridade intensa.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube a cada 2 meses com fertilizante para suculentas.',
    },
    pruning: {
      summary: 'Remova folhas secas da base da roseta para evitar pragas.',
    },
    rainSensitive: true,
    warnings: [
      'Muito sensível a chuvas prolongadas e acúmulo de água no centro da roseta.',
    ],
    summary:
      'Echeveria (suculenta): bastante luz, substrato arenoso, rega espaçada (~12 dias) e proteção contra chuva.',
  },
  aloe: SPECIES_CATALOG['aloe vera'],
  phalaenopsis: SPECIES_CATALOG['phalaenopsis amabilis'],
  nephrolepis: SPECIES_CATALOG['nephrolepis exaltata'],
  calathea: {
    watering: {
      intervalDays: 4,
      summary: 'Mantenha o solo levemente úmido sem encharcar (~4 dias); prefira água filtrada.',
    },
    light: {
      level: 'PARTIAL_SHADE',
      summary: 'Meia-sombra ou luz indireta suave; sol direto enrola e queima as folhas.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente com dose suave na primavera e verão.',
    },
    pruning: {
      summary: 'Corte folhas secas ou com pontas muito queimadas na base.',
    },
    rainSensitive: false,
    warnings: [
      'Sensível a ar seco e água com excesso de cloro.',
      'Segura para pets.',
    ],
    summary:
      'Calatéia/Maranta: gosta de meia-sombra, alta umidade e solo levemente úmido (~4 dias).',
  },
  goeppertia: {
    watering: {
      intervalDays: 4,
      summary: 'Mantenha o solo levemente úmido sem encharcar (~4 dias).',
    },
    light: {
      level: 'PARTIAL_SHADE',
      summary: 'Meia-sombra ou luz indireta suave.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Remova folhas secas na base.',
    },
    rainSensitive: false,
    warnings: ['Segura para pets; prefere ambientes úmidos sem vento frio.'],
    summary:
      'Goeppertia (Maranta): meia-sombra, umidade elevada e rega a cada ~4 dias.',
  },
  peperomia: {
    watering: {
      intervalDays: 8,
      summary: 'Regue quando o solo estiver quase todo seco (~7 a 9 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta média a brilhante.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 45,
      summary: 'Adube a cada 45 dias com fertilizante diluído.',
    },
    pruning: {
      summary: 'Corte ramos muito alongados ou folhas danificadas.',
    },
    rainSensitive: true,
    warnings: ['Raízes delicadas apodrecem rápido com excesso de água.'],
    summary:
      'Peperômia: segura para pets; luz indireta e rega moderada (~8 dias) com boa drenagem.',
  },
  begonia: {
    watering: {
      intervalDays: 5,
      summary: 'Regue na base quando o topo do solo secar (~5 dias), sem molhar as folhas.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante ou sol bem suave da manhã.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Retire flores e folhas murchas para evitar fungos.',
    },
    rainSensitive: true,
    warnings: ['Sensível a chuva direta e encharcamento.', 'Tóxica para pets.'],
    summary:
      'Begônia: luz indireta, rega na base a cada ~5 dias e proteção contra chuva forte.',
  },
  citrus: {
    watering: {
      intervalDays: 4,
      summary: 'Regue profundamente quando os primeiros centímetros secarem (~3 a 5 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno (mínimo 6 horas por dia).',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente com fertilizante específico para frutíferas/cítricos.',
    },
    pruning: {
      summary: 'Remova ramos secos, doentes e brotos abaixo do enxerto.',
    },
    rainSensitive: false,
    warnings: ['Garanta vaso ou solo com drenagem profunda.'],
    summary:
      'Cítrico: sol pleno, solo bem drenado, rega a cada ~4 dias e adubação rica em micronutrientes.',
  },
  rosa: {
    watering: {
      intervalDays: 3,
      summary: 'Regue na base a cada 2 a 4 dias sem molhar folhas e flores.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno (6+ horas por dia).',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 20,
      summary: 'Adube a cada 20 dias na estação de floração.',
    },
    pruning: {
      summary: 'Retire flores secas e faça poda anual no inverno.',
    },
    rainSensitive: false,
    warnings: ['Folhas molhadas em excesso favorecem oídio e pinta-preta.'],
    summary:
      'Roseira: sol pleno, rega na base (~3 dias) e poda regular de flores secas.',
  },
  ocimum: SPECIES_CATALOG['ocimum basilicum'],
};

const FAMILY_CATALOG: Record<string, CareProfileTemplate> = {
  cactaceae: {
    watering: {
      intervalDays: 18,
      summary:
        'Regue raramente, somente quando o substrato estiver completamente seco (~15 a 21 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno ou local extremamente iluminado.',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube bimestralmente na primavera/verão com fórmula para cactos.',
    },
    pruning: {
      summary: 'Geralmente não requer poda; remova apenas partes secas ou doentes.',
    },
    rainSensitive: true,
    warnings: [
      'Muito sensível a chuva frequente e solo úmido.',
      'Use substrato mineral/arenoso com ótima drenagem.',
    ],
    summary:
      'Família dos Cactos (Cactaceae): sol pleno, substrato bem drenado, rega bem espaçada (~18 dias) e proteção contra chuva.',
  },
  crassulaceae: {
    watering: {
      intervalDays: 12,
      summary: 'Regue quando o solo secar completamente (~10 a 14 dias).',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno suave ou muita luz natural direta.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 60,
      summary: 'Adube a cada 2 meses na primavera/verão com adubo para suculentas.',
    },
    pruning: {
      summary: 'Retire folhas secas da base e pode ramos estiolados.',
    },
    rainSensitive: true,
    warnings: ['Proteja de chuvas contínuas para evitar apodrecimento.'],
    summary:
      'Família das Suculentas (Crassulaceae): muita luz, rega espaçada (~12 dias) e proteção contra excesso de chuva.',
  },
  orchidaceae: {
    watering: {
      intervalDays: 7,
      summary: 'Regue quando o substrato estiver seco (~7 dias), evitando acumular água nas folhas.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz filtrada/indireta brilhante; evite sol forte direto.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 15,
      summary: 'Adube a cada 15 dias com fertilizante próprio para orquídeas.',
    },
    pruning: {
      summary: 'Corte hastes secas após o fim da floração.',
    },
    rainSensitive: true,
    warnings: ['Use substrato específico (casca de pinus/musgo) com excelente aeração.'],
    summary:
      'Família das Orquídeas (Orchidaceae): luz filtrada, substrato aerado e rega semanal sem encharcar.',
  },
  araceae: {
    watering: {
      intervalDays: 6,
      summary: 'Regue quando os primeiros 3 cm do substrato secarem (~5 a 7 dias).',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante ou meia-sombra.',
    },
    recommendedEnvironment: 'INDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adube mensalmente na primavera e verão.',
    },
    pruning: {
      summary: 'Remova folhas amareladas ou secas na base.',
    },
    rainSensitive: false,
    warnings: ['Muitas espécies desta família são tóxicas para pets se ingeridas.'],
    summary:
      'Família Araceae: folhagem tropical de luz indireta, solo drenável e rega a cada ~6 dias.',
  },
  polypodiaceae: SPECIES_CATALOG['nephrolepis exaltata'],
  nephrolepidaceae: SPECIES_CATALOG['nephrolepis exaltata'],
  arecaceae: {
    watering: {
      intervalDays: 6,
      summary: 'Regue quando a superfície do solo secar (~5 a 7 dias), mantendo boa drenagem.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante ou sol filtrado.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 45,
      summary: 'Adube a cada 45 dias na primavera e verão.',
    },
    pruning: {
      summary: 'Corte apenas folhas totalmente secas na base.',
    },
    rainSensitive: false,
    warnings: ['Evite ar-condicionado direto que resseca as pontas das folhas.'],
    summary:
      'Família das Palmeiras (Arecaceae): luz indireta intensa ou sol suave e rega a cada ~6 dias.',
  },
  lamiaceae: {
    watering: {
      intervalDays: 4,
      summary: 'Regue quando o topo do solo secar (~3 a 5 dias), adaptando ao calor.',
    },
    light: {
      level: 'FULL_SUN',
      summary: 'Sol pleno ou local muito iluminado (4 a 6 horas de sol).',
    },
    recommendedEnvironment: 'OUTDOOR',
    fertilizing: {
      intervalDays: 30,
      summary: 'Adubação orgânica leve mensalmente.',
    },
    pruning: {
      summary: 'Pode as pontas regularmente para estimular novas folhas aromáticas.',
    },
    rainSensitive: false,
    warnings: ['Evite encharcamento prolongado do vaso.'],
    summary:
      'Família das Ervas Aromáticas (Lamiaceae): bastante sol, solo drenável e rega a cada ~4 dias.',
  },
  marantaceae: GENUS_CATALOG['calathea'],
  bromeliaceae: {
    watering: {
      intervalDays: 7,
      summary: 'Mantenha pequena reserva de água limpa no copo central (trocando semanalmente) e solo levemente úmido.',
    },
    light: {
      level: 'INDIRECT_BRIGHT',
      summary: 'Luz indireta brilhante ou sol filtrado.',
    },
    recommendedEnvironment: 'BOTH',
    fertilizing: {
      intervalDays: 45,
      summary: 'Adubo foliar bem diluído a cada 45 dias.',
    },
    pruning: {
      summary: 'Remova folhas secas externas quando necessário.',
    },
    rainSensitive: false,
    warnings: ['Renove a água do copo central semanalmente para evitar mosquitos.'],
    summary:
      'Família das Bromélias (Bromeliaceae): luz filtrada, substrato leve e água renovada semanalmente.',
  },
};

export function normalizeTaxonName(value?: string | null): string | null {
  if (!value) {
    return null;
  }
  const normalized = value.trim().toLowerCase().replace(/\s+/g, ' ');
  return normalized.length > 0 ? normalized : null;
}

function buildRecommendation(
  template: CareProfileTemplate,
  source: CareRecommendationSource,
  matchLevel: CareMatchLevel,
): PlantCareRecommendation {
  return {
    ...template,
    watering: { ...template.watering },
    light: { ...template.light },
    fertilizing: { ...template.fertilizing },
    pruning: { ...template.pruning },
    warnings: [...template.warnings],
    source,
    matchLevel,
  };
}

function extractGenusFromScientificName(
  scientificName?: string | null,
): string | null {
  const normalized = normalizeTaxonName(scientificName);
  if (!normalized) {
    return null;
  }
  const [firstWord] = normalized.split(' ');
  return firstWord || null;
}

function extractBinomialName(scientificName?: string | null): string | null {
  const normalized = normalizeTaxonName(scientificName);
  if (!normalized) {
    return null;
  }
  const parts = normalized.split(' ');
  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1]}`;
  }
  return normalized;
}

export function findSpeciesOrGenusCareProfile(
  request: PlantCareRecommendationRequest,
): PlantCareRecommendation | null {
  const normalizedSpecies = normalizeTaxonName(request.scientificName);
  if (normalizedSpecies && SPECIES_CATALOG[normalizedSpecies]) {
    return buildRecommendation(
      SPECIES_CATALOG[normalizedSpecies],
      'catalog',
      'SPECIES',
    );
  }

  const binomial = extractBinomialName(request.scientificName);
  if (binomial && SPECIES_CATALOG[binomial]) {
    return buildRecommendation(SPECIES_CATALOG[binomial], 'catalog', 'SPECIES');
  }

  const normalizedGenus =
    normalizeTaxonName(request.genus) ??
    extractGenusFromScientificName(request.scientificName);
  if (normalizedGenus && GENUS_CATALOG[normalizedGenus]) {
    return buildRecommendation(
      GENUS_CATALOG[normalizedGenus],
      'catalog',
      'GENUS',
    );
  }

  return null;
}

export function findFamilyCareProfile(
  request: PlantCareRecommendationRequest,
): PlantCareRecommendation | null {
  const normalizedFamily = normalizeTaxonName(request.family);
  if (normalizedFamily && FAMILY_CATALOG[normalizedFamily]) {
    return buildRecommendation(
      FAMILY_CATALOG[normalizedFamily],
      'taxonomy_fallback',
      'FAMILY',
    );
  }
  return null;
}

export function buildGenericCareRecommendation(): PlantCareRecommendation {
  return buildRecommendation(
    {
      watering: {
        intervalDays: 7,
        summary:
          'Verifique a umidade do solo com o dedo antes de regar; em geral, regue quando os primeiros 2 a 3 cm estiverem secos (~7 dias).',
      },
      light: {
        level: 'INDIRECT_BRIGHT',
        summary:
          'Comece em local com boa luz indireta e observe a resposta das folhas antes de expor ao sol direto.',
      },
      recommendedEnvironment: 'BOTH',
      fertilizing: {
        intervalDays: 30,
        summary:
          'Aplique fertilizante equilibrado (NPK 10-10-10) a cada 30 dias durante a primavera e o verão.',
      },
      pruning: {
        summary:
          'Remova folhas secas ou amareladas regularmente para manter a planta saudável.',
      },
      rainSensitive: false,
      warnings: [
        'Recomendação genérica: confirme se o vaso possui furos de drenagem e evite água acumulada.',
      ],
      summary:
        'Recomendação geral: luz indireta brilhante, rega ao secar os primeiros centímetros do solo (~7 dias) e boa drenagem.',
    },
    'generic',
    'GENERIC',
  );
}
