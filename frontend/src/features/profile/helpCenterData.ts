export interface HelpFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export const HELP_CENTER_FAQS: readonly HelpFaqItem[] = [
  {
    id: 'register-plant',
    category: 'Minhas plantas',
    question: 'Como cadastrar uma nova planta?',
    answer:
      'Acesse a aba "Minhas plantas" ou toque no botão de adicionar planta na tela inicial. Informe o nome, o intervalo de rega em dias e, se desejar, adicione uma foto ou marque se ela é sensível à chuva.',
  },
  {
    id: 'watering-reminders',
    category: 'Lembretes e rega',
    question: 'Como funcionam os lembretes de rega?',
    answer:
      'Com base na data da última rega e no intervalo configurado, o PlantCare calcula automaticamente a próxima rega e envia notificações locais quando a planta precisa de atenção. Você pode ativar ou pausar os lembretes nas preferências do perfil.',
  },
  {
    id: 'rain-alerts',
    category: 'Clima e alertas',
    question: 'Como o alerta de chuva protege minhas plantas?',
    answer:
      'Quando uma planta está marcada como sensível à chuva, o app compara a previsão do tempo da sua região com essa configuração e exibe um aviso preventivo sempre que houver risco de precipitação.',
  },
  {
    id: 'location-weather',
    category: 'Clima e alertas',
    question: 'E se eu não permitir o acesso ao GPS?',
    answer:
      'Você pode continuar usando o app normalmente para gerenciar suas plantas e lembretes. No entanto, sem a permissão de localização, não será possível exibir a previsão do tempo para a sua região.',
  },
  {
    id: 'photo-identification',
    category: 'Minhas plantas',
    question: 'A identificação por foto é obrigatória?',
    answer:
      'Não. O envio de foto ajuda a reconhecer suas plantas e sugerir a espécie automaticamente, mas você pode cadastrar e editar suas plantas manualmente a qualquer momento.',
  },
  {
    id: 'account-privacy',
    category: 'Conta e privacidade',
    question: 'Como alterar minha senha ou excluir minha conta?',
    answer:
      'Na tela de Perfil, acesse "Alterar senha" na seção Segurança para atualizar suas credenciais. Para encerrar sua conta e remover seus dados, abra "Privacidade e dados" e selecione a opção de exclusão.',
  },
];
