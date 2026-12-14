export type CareTaskKind =
  | 'watering'
  | 'misting'
  | 'fertilizing'
  | 'pruning'
  | 'repotting'
  | 'other';

export type CareTaskDemo = {
  id: string;
  plantId?: string;
  plantName: string;
  taskLabel: string;
  kind: CareTaskKind;
  imageSource: number;
  imageUri?: string | null;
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
  imageSource: number;
};

export type WeatherDemo = {
  title: string;
  temperatureLabel: string;
  conditionLabel: string;
  forecastLabel: string;
};

export type HomeDemoData = {
  greetingName: string;
  plantsCount: string;
  tasksTodayCount: string;
  pendingTasksLabel: string;
  careTasks: CareTaskDemo[];
  florist: FloristDemo;
  sponsoredProduct: SponsoredProductDemo;
  weather: WeatherDemo;
};

export const homeDemoData: HomeDemoData = {
  greetingName: 'Ryon',
  plantsCount: '08',
  tasksTodayCount: '02',
  pendingTasksLabel: '2 pendentes',
  careTasks: [
    {
      id: 'monstera',
      plantName: 'Costela-de-adão',
      taskLabel: 'Regar o solo',
      kind: 'watering',
      imageSource: require('../../../../assets/images/home/care-monstera.png'),
    },
    {
      id: 'peace-lily',
      plantName: 'Lírio-da-paz',
      taskLabel: 'Borrifar as folhas',
      kind: 'misting',
      imageSource: require('../../../../assets/images/home/care-peace-lily.png'),
    },
  ],
  florist: {
    name: 'Casa do Broto',
    locationLabel: 'Campinas, SP',
    disclosureLabel: 'Loja demonstrativa',
  },
  sponsoredProduct: {
    productName: 'Fertilizante Orgânico Forth Jardim',
    partnerName: 'Floricultura Verde Vida',
    partnerBadgeLabel: 'VV',
    description:
      'Nutrição equilibrada para ajudar suas plantas a crescerem mais saudáveis e bonitas.',
    priceLabel: 'R$ 24,90',
    imageSource: require('../../../../assets/images/home/sponsored-fertilizer.png'),
  },
  weather: {
    title: 'Clima de hoje',
    temperatureLabel: '24°',
    conditionLabel: 'Parcialmente nublado',
    forecastLabel: 'Ver previsão',
  },
};
