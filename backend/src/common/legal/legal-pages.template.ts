const PAGE_STYLES = `
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    line-height: 1.6;
    color: #1b4332;
    background: #fafaf7;
    margin: 0;
    padding: 32px 16px;
  }
  main {
    max-width: 760px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #d4d8d1;
    border-radius: 14px;
    padding: 32px 28px;
  }
  h1 {
    margin-top: 0;
    font-size: 1.75rem;
    color: #1b4332;
  }
  h2 {
    margin-top: 24px;
    font-size: 1.15rem;
    color: #2d6a4f;
  }
  p, li {
    color: #414c44;
    font-size: 0.98rem;
  }
  .updated {
    font-size: 0.85rem;
    color: #59665c;
    margin-bottom: 24px;
  }
`;

function wrapLegalHtml(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — PlantCare</title>
  <style>${PAGE_STYLES}</style>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`;
}

export function renderPrivacyPolicyHtml(): string {
  return wrapLegalHtml(
    'Política de Privacidade',
    `
    <h1>Política de Privacidade — PlantCare</h1>
    <p class="updated">Última atualização: 17 de dezembro de 2026</p>

    <p>
      O <strong>PlantCare</strong> respeita a sua privacidade e explica de forma transparente
      como seus dados são coletados, utilizados e protegidos no aplicativo mobile e na versão web.
    </p>

    <h2>1. Dados coletados</h2>
    <ul>
      <li><strong>Dados de conta:</strong> nome, endereço de e-mail e foto de perfil fornecidos no cadastro ou via autenticação com o Google (Google Sign-In).</li>
      <li><strong>Dados de cultivo:</strong> plantas cadastradas, nomes, espécies, fotos, anotações, histórico de regas/cuidados, agendamentos e registros do diário de evolução.</li>
      <li><strong>Localização (opcional):</strong> coordenadas geográficas ou cidade informada manualmente, usadas apenas quando autorizadas para exibir a previsão do tempo local. Não realizamos rastreamento em segundo plano.</li>
    </ul>

    <h2>2. Permissões do dispositivo</h2>
    <ul>
      <li><strong>Câmera e Galeria:</strong> utilizadas apenas quando você opta por tirar ou selecionar fotos de plantas ou do seu perfil.</li>
      <li><strong>Notificações:</strong> utilizadas para enviar lembretes de cuidados configurados por você.</li>
    </ul>

    <h2>3. Serviços externos</h2>
    <ul>
      <li><strong>Google OAuth:</strong> utilizado exclusivamente para autenticar sua conta quando você escolhe "Continuar com o Google".</li>
      <li><strong>Pl@ntNet API:</strong> recebe apenas a foto da planta enviada voluntariamente no fluxo de identificação de espécies.</li>
      <li><strong>Open-Meteo:</strong> recebe apenas coordenadas aproximadas ou nome da cidade para consulta de previsão do tempo.</li>
      <li><strong>Gemini API:</strong> recebe apenas o nome botânico ou popular da planta para gerar recomendações de cuidados, sem envio de fotos ou dados pessoais.</li>
    </ul>

    <h2>4. Armazenamento e exclusão de dados</h2>
    <p>
      Seus dados são utilizados apenas para o funcionamento do PlantCare e nunca são vendidos a terceiros.
      Você pode solicitar a exclusão da sua conta e dos seus dados diretamente pelas configurações do aplicativo
      ou entrando em contato pelo e-mail de suporte informado na tela do aplicativo.
    </p>
    `,
  );
}

export function renderTermsOfServiceHtml(): string {
  return wrapLegalHtml(
    'Termos de Serviço',
    `
    <h1>Termos de Serviço — PlantCare</h1>
    <p class="updated">Última atualização: 17 de dezembro de 2026</p>

    <p>
      Ao utilizar o <strong>PlantCare</strong>, você concorda com estes Termos de Serviço.
    </p>

    <h2>1. Uso do aplicativo</h2>
    <p>
      O PlantCare oferece ferramentas para organizar sua coleção de plantas, agendar cuidados,
      acompanhar a evolução do cultivo e consultar previsões climáticas e recomendações orientativas.
    </p>

    <h2>2. Recomendações e previsões</h2>
    <p>
      As identificações de espécies, recomendações de cuidados e alertas de chuva têm caráter
      exclusivamente informativo e orientativo, não substituindo orientação agronômica ou botânica especializada.
    </p>

    <h2>3. Responsabilidades da conta</h2>
    <p>
      Você é responsável por manter a confidencialidade das suas credenciais de acesso e pelo conteúdo
      das imagens e informações registradas em sua conta.
    </p>

    <h2>4. Encerramento</h2>
    <p>
      Você pode encerrar sua conta a qualquer momento pelas opções do aplicativo.
    </p>
    `,
  );
}
