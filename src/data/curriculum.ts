import {
  MATERIAL1_QUESTIONS,
  MATERIAL2_QUESTIONS,
  type AnswerOption,
  type Material1Question,
  type Material2Question,
} from './generatedQuestions';

export type MaterialKey = 'm1' | 'm2' | 'm3' | 'm4';
export type DifficultyBand = 'facil' | 'media' | 'dificil';
export type ErrorReason = 'desatencao' | 'interpretacao' | 'lacuna_teorica' | 'tempo';
export type MockExamMode = 'rapido' | 'meio' | 'completo';

export interface PdfAssetInfo {
  key: MaterialKey;
  shortTitle: string;
  fullTitle: string;
  author: string;
  url: string;
  totalPages: number;
  roleInMethod: string;
}

const PUBLIC_BASE =
  ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './').replace(
    /\/?$/,
    '/',
  );

function resolvePublicAsset(relativePath: string): string {
  return `${PUBLIC_BASE}${relativePath.replace(/^\/+/, '')}`;
}

export const PDF_ASSETS: Record<MaterialKey, PdfAssetInfo> = {
  m1: {
    key: 'm1',
    shortTitle: 'Material 1 · Habilidades & TRI',
    fullTitle: 'Dominando a Matemática do ENEM por Habilidades',
    author: 'Maria Eduarda Brandão',
    url: resolvePublicAsset('assets/aistudio/MATEMATICA__1__4c90b21b.pdf'),
    totalPages: 53,
    roleInMethod: 'Entender as 30 Habilidades (C1–C7) e treinar 95 questões com nota TRI oficial.',
  },
  m2: {
    key: 'm2',
    shortTitle: 'Material 2 · 611 Questões por Assunto',
    fullTitle: 'Módulo de Matemática — ENEM por Assunto (2009–2019)',
    author: 'Prof. Jorge Júnior',
    url: resolvePublicAsset('assets/aistudio/Mo_dulo_Matema_tica_-_2019_18a56f3a.pdf'),
    totalPages: 161,
    roleInMethod: 'Consolidar cada tema em volume com 611 questões reais e gabarito oficial.',
  },
  m3: {
    key: 'm3',
    shortTitle: 'Material 3 · Base Pré-Cálculo (Exercícios)',
    fullTitle: 'Dominando o Cálculo — Apostila de Exercícios',
    author: 'Tem Ciência · Prof. Daniel Nunes',
    url: resolvePublicAsset('assets/aistudio/Todos_os_exerc_cios_copy_c1730cb4.pdf'),
    totalPages: 126,
    roleInMethod: 'Fortalecer lacunas de álgebra, funções, trigonometria e geometria analítica (e Cálculo opcional).',
  },
  m4: {
    key: 'm4',
    shortTitle: 'Material 4 · Resoluções Manuscritas (Vol. 01)',
    fullTitle: 'Dominando o Cálculo — Livro das Respostas (Vol. 01 · Pré-Cálculo)',
    author: 'Tem Ciência · Prof. Daniel Nunes',
    url: resolvePublicAsset('assets/aistudio/01_-_Livro_respostas_copy_acc48eef.pdf'),
    totalPages: 330,
    roleInMethod: 'Conferir resoluções manuscritas passo a passo da Parte I no Modo Livro Proibido.',
  },
};

export interface CompetenciaInfo {
  id: number;
  code: string;
  title: string;
  objective: string;
  habilidadeIds: number[];
}

export const COMPETENCIAS: CompetenciaInfo[] = [
  {
    id: 1,
    code: 'C1',
    title: 'Números e Operações no Dia a Dia',
    objective: 'Construir significados para os números naturais, inteiros, racionais e reais em situações práticas.',
    habilidadeIds: [1, 2, 3, 4, 5],
  },
  {
    id: 2,
    code: 'C2',
    title: 'Geometria e Representação do Espaço',
    objective: 'Utilizar o conhecimento geométrico para realizar a leitura e a representação da realidade.',
    habilidadeIds: [6, 7, 8, 9],
  },
  {
    id: 3,
    code: 'C3',
    title: 'Grandezas e Medidas',
    objective: 'Construir noções de grandezas e medidas para a compreensão da realidade e solução de problemas.',
    habilidadeIds: [10, 11, 12, 13, 14],
  },
  {
    id: 4,
    code: 'C4',
    title: 'Variação de Grandezas',
    objective: 'Construir noções de variação de grandezas para a compreensão da realidade e solução de problemas.',
    habilidadeIds: [15, 16, 17, 18],
  },
  {
    id: 5,
    code: 'C5',
    title: 'Modelagem Algébrica e Relações',
    objective: 'Modelar e resolver problemas envolvendo variáveis socioeconômicas ou técnico-científicas.',
    habilidadeIds: [19, 20, 21, 22, 23],
  },
  {
    id: 6,
    code: 'C6',
    title: 'Interpretação de Gráficos e Tabelas',
    objective: 'Interpretar informações de natureza científica e social obtidas da leitura de gráficos e tabelas.',
    habilidadeIds: [24, 25, 26],
  },
  {
    id: 7,
    code: 'C7',
    title: 'Estatística e Probabilidade',
    objective: 'Compreender o caráter aleatório e não-determinístico dos fenômenos naturais e sociais.',
    habilidadeIds: [27, 28, 29, 30],
  },
];

export interface HabilidadeInfo {
  id: number;
  code: string;
  competencia: number;
  title: string;
  meaning: string;
  example: string;
  examTip: string;
  guidePdfPage: number;
  questionsPdfPage: number;
  primaryModuleId: string;
}

export const HABILIDADES: HabilidadeInfo[] = [
  {
    id: 1, code: 'H1', competencia: 1,
    title: 'Reconhecer o que os números representam',
    meaning: 'Saber como os números são usados em diferentes situações do dia a dia.',
    example: 'Ler gráficos, preços, códigos de produtos, temperatura e sistemas de numeração.',
    examTip: 'Preste atenção ao contexto — ele muda completamente o significado do número.',
    guidePdfPage: 7, questionsPdfPage: 14, primaryModuleId: 'conjuntos-numericos',
  },
  {
    id: 2, code: 'H2', competencia: 1,
    title: 'Identificar padrões e formas de contar',
    meaning: 'Perceber repetições em sequências e resolver problemas de contagem.',
    example: 'Descobrir o próximo número de uma sequência ou contar combinações possíveis.',
    examTip: 'Questões de lógica, ciclos, progressões e análise combinatória entram aqui.',
    guidePdfPage: 7, questionsPdfPage: 15, primaryModuleId: 'analise-combinatoria',
  },
  {
    id: 3, code: 'H3', competencia: 1,
    title: 'Resolver problemas com números',
    meaning: 'Fazer contas usando as quatro operações, porcentagem, frações ou proporções.',
    example: 'Calcular descontos, médias, juros ou regra de três.',
    examTip: 'Leia o enunciado com cuidado — a resposta depende da interpretação do texto.',
    guidePdfPage: 7, questionsPdfPage: 16, primaryModuleId: 'conjuntos-numericos',
  },
  {
    id: 4, code: 'H4', competencia: 1,
    title: 'Verificar se o resultado faz sentido',
    meaning: 'Checar se o número encontrado é coerente com a situação do problema.',
    example: 'Perceber que um troco negativo ou uma média de 150% não faz sentido.',
    examTip: 'Sempre pergunte: "Esse resultado é possível na prática?"',
    guidePdfPage: 7, questionsPdfPage: 17, primaryModuleId: 'porcentagem-juros',
  },
  {
    id: 5, code: 'H5', competencia: 1,
    title: 'Usar números para tomar decisões',
    meaning: 'Analisar dados e cálculos para escolher a melhor opção.',
    example: 'Comparar planos de internet, orçamentos ou analisar gráficos de inflação.',
    examTip: 'O ENEM pede análise crítica e comparação direta com base em dados reais.',
    guidePdfPage: 7, questionsPdfPage: 18, primaryModuleId: 'porcentagem-juros',
  },
  {
    id: 6, code: 'H6', competencia: 2,
    title: 'Interpretar localização e movimentação no espaço',
    meaning: 'Entender onde algo está e como se move em espaços 2D e 3D.',
    example: 'Ler mapas, plantas baixas, vistas ortogonais ou trajetos.',
    examTip: 'Atenção às palavras "vista superior", "planta" e "projeção ortogonal".',
    guidePdfPage: 8, questionsPdfPage: 19, primaryModuleId: 'nocoes-geometria',
  },
  {
    id: 7, code: 'H7', competencia: 2,
    title: 'Identificar características de figuras planas e espaciais',
    meaning: 'Reconhecer formas e suas partes: vértices, arestas, faces e planificações.',
    example: 'Distinguir triângulo, cubo, pirâmide, prismas, cilindros e suas planificações.',
    examTip: 'Memorize propriedades e fórmulas de área e volume — caem todos os anos.',
    guidePdfPage: 8, questionsPdfPage: 20, primaryModuleId: 'nocoes-geometria',
  },
  {
    id: 8, code: 'H8', competencia: 2,
    title: 'Resolver problemas com geometria',
    meaning: 'Usar fórmulas e propriedades geométricas em situações do dia a dia.',
    example: 'Calcular áreas, perímetros, volumes ou distâncias em terrenos e embalagens.',
    examTip: 'Se o enunciado falar em "pintar", "cercar" ou "encher", associe a área, perímetro ou volume.',
    guidePdfPage: 8, questionsPdfPage: 21, primaryModuleId: 'geometria-plana',
  },
  {
    id: 9, code: 'H9', competencia: 2,
    title: 'Usar geometria para justificar respostas',
    meaning: 'Explicar e validar decisões usando propriedades geométricas.',
    example: 'Justificar qual embalagem ou formato gasta menos material ou aproveita melhor o espaço.',
    examTip: 'Não basta calcular — entenda o que a forma geométrica implica na situação.',
    guidePdfPage: 8, questionsPdfPage: 22, primaryModuleId: 'geometria-espacial',
  },
  {
    id: 10, code: 'H10', competencia: 3,
    title: 'Identificar relações entre grandezas e unidades de medida',
    meaning: 'Saber o que cada unidade mede e como transformar uma na outra.',
    example: 'Converter km em m, L em m³, mL em cm³, horas em minutos.',
    examTip: 'Memorize equivalências essenciais (1 m³ = 1000 L, 1 dm³ = 1 L, 1 ha = 10.000 m²).',
    guidePdfPage: 9, questionsPdfPage: 25, primaryModuleId: 'unidades-escalas',
  },
  {
    id: 11, code: 'H11', competencia: 3,
    title: 'Utilizar escalas em representações',
    meaning: 'Ler mapas, plantas ou maquetes que usam escala linear, de área ou de volume.',
    example: 'Interpretar um mapa com escala 1:100.000 ou maquete arquitetônica.',
    examTip: 'Cuidado com áreas (escala ao quadrado) e volumes (escala ao cubo)!',
    guidePdfPage: 9, questionsPdfPage: 26, primaryModuleId: 'unidades-escalas',
  },
  {
    id: 12, code: 'H12', competencia: 3,
    title: 'Resolver problemas com medidas',
    meaning: 'Calcular área, volume, tempo, massa, capacidade ou densidade.',
    example: 'Descobrir quanto de tinta é preciso para pintar uma parede ou encher um tanque.',
    examTip: 'Identifique primeiro a unidade pedida nas alternativas antes de multiplicar.',
    guidePdfPage: 9, questionsPdfPage: 27, primaryModuleId: 'geometria-espacial',
  },
  {
    id: 13, code: 'H13', competencia: 3,
    title: 'Avaliar resultados de medições',
    meaning: 'Ver se o resultado obtido faz sentido na situação física do problema.',
    example: 'Perceber que 500 km para o comprimento de uma rua é um erro de conversão.',
    examTip: 'Estime a ordem de grandeza antes de finalizar a conta — evita respostas absurdas.',
    guidePdfPage: 9, questionsPdfPage: 28, primaryModuleId: 'unidades-escalas',
  },
  {
    id: 14, code: 'H14', competencia: 3,
    title: 'Avaliar propostas com base em medidas',
    meaning: 'Verificar se uma solução prática é viável usando medidas e proporções.',
    example: 'Ver se um reservatório suporta a quantidade de água prevista para o período.',
    examTip: 'Leia cada restrição do enunciado — muitas vezes o erro está em um detalhe de unidade.',
    guidePdfPage: 9, questionsPdfPage: 29, primaryModuleId: 'geometria-plana',
  },
  {
    id: 15, code: 'H15', competencia: 4,
    title: 'Identificar relação de dependência entre grandezas',
    meaning: 'Reconhecer quando uma grandeza depende da outra para mudar.',
    example: 'O preço de uma corrida de táxi depende da distância percorrida.',
    examTip: 'Observe se as grandezas aumentam juntas ou em sentidos opostos.',
    guidePdfPage: 10, questionsPdfPage: 30, primaryModuleId: 'razao-proporcao',
  },
  {
    id: 16, code: 'H16', competencia: 4,
    title: 'Resolver problemas com variação direta ou inversa',
    meaning: 'Usar proporções quando duas grandezas crescem juntas (direta) ou em sentidos opostos (inversa).',
    example: 'Direta: mais horas trabalhadas, maior produção. Inversa: mais máquinas, menos tempo.',
    examTip: 'Antes de armar a regra de três, teste com lógica se a grandeza é direta ou inversa.',
    guidePdfPage: 10, questionsPdfPage: 31, primaryModuleId: 'razao-proporcao',
  },
  {
    id: 17, code: 'H17', competencia: 4,
    title: 'Analisar informações sobre variação de grandezas',
    meaning: 'Ler gráficos e tabelas que mostram como algo varia ao longo do tempo.',
    example: 'Analisar taxa de variação em um gráfico de consumo de energia durante o mês.',
    examTip: 'Olhe a inclinação e a tendência: crescimento constante, acelerado, queda ou estabilidade.',
    guidePdfPage: 10, questionsPdfPage: 32, primaryModuleId: 'razao-proporcao',
  },
  {
    id: 18, code: 'H18', competencia: 4,
    title: 'Avaliar propostas que envolvem variação de grandezas',
    meaning: 'Julgar se uma proposta faz sentido com base em como as grandezas variam.',
    example: 'Comparar cenários de custo-benefício ou variações percentuais sucessivas.',
    examTip: 'Nem todo aumento é proporcional — teste com valores simples quando estiver em dúvida.',
    guidePdfPage: 10, questionsPdfPage: 33, primaryModuleId: 'porcentagem-juros',
  },
  {
    id: 19, code: 'H19', competencia: 5,
    title: 'Identificar expressões algébricas entre grandezas',
    meaning: 'Reconhecer quando uma fórmula ou lei de função representa uma situação real.',
    example: 'Identificar C = 2πr, funções afim, quadráticas, exponenciais ou logarítmicas.',
    examTip: 'Traduza o enunciado para variáveis e teste um ponto conhecido (ex.: x = 0) nas opções.',
    guidePdfPage: 11, questionsPdfPage: 34, primaryModuleId: 'funcao-1-grau',
  },
  {
    id: 20, code: 'H20', competencia: 5,
    title: 'Ler gráficos cartesianos de funções',
    meaning: 'Entender o que um gráfico no plano cartesiano revela sobre a relação entre variáveis.',
    example: 'Ver um gráfico distância × tempo, parábolas de lucro máximo ou curvas trigonométricas.',
    examTip: 'Reta = variação constante; parábola = vértice de máximo/mínimo; exponencial = crescimento multiplicativo.',
    guidePdfPage: 11, questionsPdfPage: 35, primaryModuleId: 'funcao-2-grau',
  },
  {
    id: 21, code: 'H21', competencia: 5,
    title: 'Resolver problemas usando álgebra',
    meaning: 'Usar equações, sistemas, funções e logaritmos para encontrar valores desconhecidos.',
    example: 'Calcular o ponto de equilíbrio entre custo e receita ou resolver uma equação exponencial.',
    examTip: 'Monte a equação com calma, defina o que significa x e verifique o que a pergunta pede.',
    guidePdfPage: 11, questionsPdfPage: 36, primaryModuleId: 'exponencial-logaritmo',
  },
  {
    id: 22, code: 'H22', competencia: 5,
    title: 'Usar álgebra e geometria para justificar uma resposta',
    meaning: 'Aplicar propriedades algébricas e de geometria analítica para fundamentar uma conclusão.',
    example: 'Analisar posições relativas de retas, circunferências ou interseções de curvas.',
    examTip: 'Justifique com relações exatas (coeficiente angular, distância entre pontos), não só visualmente.',
    guidePdfPage: 11, questionsPdfPage: 37, primaryModuleId: 'assuntos-diversos',
  },
  {
    id: 23, code: 'H23', competencia: 5,
    title: 'Avaliar soluções usando álgebra',
    meaning: 'Verificar se uma proposta de otimização ou modelagem algébrica faz sentido.',
    example: 'Checar se uma meta de lucro é atingível dado o modelo quadrático ou linear de custos.',
    examTip: 'Confira vértice, domínio válido e restrições inteiras da situação real.',
    guidePdfPage: 11, questionsPdfPage: 38, primaryModuleId: 'funcao-2-grau',
  },
  {
    id: 24, code: 'H24', competencia: 6,
    title: 'Usar dados de gráficos ou tabelas para tirar conclusões',
    meaning: 'Ler os dados e extrair conclusões diretas ou implícitas.',
    example: 'Identificar períodos de maior crescimento ou menor variação em séries históricas.',
    examTip: 'Leia título, unidades dos eixos e legendas antes de olhar qualquer número.',
    guidePdfPage: 12, questionsPdfPage: 39, primaryModuleId: 'estatistica',
  },
  {
    id: 25, code: 'H25', competencia: 6,
    title: 'Resolver problemas com dados de gráficos ou tabelas',
    meaning: 'Fazer cálculos diretos a partir dos valores apresentados em gráficos ou tabelas.',
    example: 'Calcular crescimento percentual ou média ponderada a partir de uma tabela.',
    examTip: 'Anote no rascunho somente as linhas/colunas pedidas para não confundir valores vizinhos.',
    guidePdfPage: 12, questionsPdfPage: 40, primaryModuleId: 'estatistica',
  },
  {
    id: 26, code: 'H26', competencia: 6,
    title: 'Usar dados de gráficos ou tabelas para defender uma ideia',
    meaning: 'Usar números da tabela ou gráfico como prova para escolher uma afirmação válida.',
    example: 'Determinar qual categoria atingiu a meta ou apresentou a maior taxa de melhora.',
    examTip: 'Atenção a diferenças entre valor absoluto e crescimento relativo (%).',
    guidePdfPage: 12, questionsPdfPage: 41, primaryModuleId: 'estatistica',
  },
  {
    id: 27, code: 'H27', competencia: 7,
    title: 'Calcular medidas de tendência central ou dispersão',
    meaning: 'Calcular média aritmética, ponderada, mediana, moda, variância e desvio padrão.',
    example: 'Encontrar a mediana de uma distribuição de salários ou comparar a regularidade via desvio padrão.',
    examTip: 'Para a mediana, SEMPRE ordene os dados primeiro! Menor desvio padrão = maior regularidade.',
    guidePdfPage: 13, questionsPdfPage: 42, primaryModuleId: 'estatistica',
  },
  {
    id: 28, code: 'H28', competencia: 7,
    title: 'Resolver problemas com estatística e probabilidade',
    meaning: 'Calcular probabilidades simples, condicionais, complementares e eventos independentes.',
    example: 'Determinar a chance de sortear um item específico ou ganhar em um jogo de dados.',
    examTip: 'Escreva claramente: Casos Favoráveis ÷ Casos Possíveis. Atenção ao "dado que" (condicional).',
    guidePdfPage: 13, questionsPdfPage: 43, primaryModuleId: 'probabilidade',
  },
  {
    id: 29, code: 'H29', competencia: 7,
    title: 'Usar estatística e probabilidade para justificar ideias',
    meaning: 'Comparar probabilidades ou indicadores estatísticos para tomar uma decisão fundamentada.',
    example: 'Escolher a urna, estratégia ou rota com maior probabilidade de sucesso.',
    examTip: 'Compare frações usando o mesmo denominador ou passe para porcentagem aproximada.',
    guidePdfPage: 13, questionsPdfPage: 44, primaryModuleId: 'probabilidade',
  },
  {
    id: 30, code: 'H30', competencia: 7,
    title: 'Avaliar propostas usando estatística e probabilidade',
    meaning: 'Julgar se uma conclusão ou campanha faz sentido com base em dados probabilísticos.',
    example: 'Avaliar se uma mudança de regra realmente aumenta a chance de aprovação ou reduz riscos.',
    examTip: 'Cuidado com amostras pequenas ou médias distorcidas por valores extremos.',
    guidePdfPage: 13, questionsPdfPage: 45, primaryModuleId: 'probabilidade',
  },
];

export interface PreCalcTopicPair {
  id: string;
  section: string;
  title: string;
  m3StartPage: number;
  m3EndPage: number;
  m4StartPage: number;
  m4EndPage: number;
  linkedModuleIds: string[];
  summary: string;
}

// Material 3 Parte I (PDF page = book page + 2) paired with Material 4 Vol. 01 (PDF page = book page + 6)
export const PRECALC_TOPICS: PreCalcTopicPair[] = [
  {
    id: 'pc-conjuntos',
    section: '1. Conjuntos',
    title: 'Operações, Diagramas e Cardinalidade',
    m3StartPage: 5, m3EndPage: 8,
    m4StartPage: 7, m4EndPage: 25,
    linkedModuleIds: ['conjuntos-numericos', 'probabilidade'],
    summary: 'União, interseção, diferença, complementar e problemas de contagem com conjuntos.',
  },
  {
    id: 'pc-numeros-basicos',
    section: '2. Números',
    title: 'Propriedades Básicas, Frações e Potenciação',
    m3StartPage: 9, m3EndPage: 12,
    m4StartPage: 26, m4EndPage: 55,
    linkedModuleIds: ['conjuntos-numericos', 'razao-proporcao', 'porcentagem-juros', 'unidades-escalas'],
    summary: 'Manipulação algébrica limpa, radiciação, fatoração e propriedades fundamentais dos reais.',
  },
  {
    id: 'pc-binomio-papg',
    section: '2. Números',
    title: 'Somatório, Binômio, Produtos Notáveis, PA e PG',
    m3StartPage: 14, m3EndPage: 17,
    m4StartPage: 66, m4EndPage: 94,
    linkedModuleIds: ['sequencias-progressoes', 'analise-combinatoria'],
    summary: 'Fórmulas de soma, progressões aritméticas e geométricas, binômio de Newton e fatoração.',
  },
  {
    id: 'pc-intervalos-mod',
    section: '2. Números',
    title: 'Intervalos, Desigualdades e Valor Absoluto',
    m3StartPage: 18, m3EndPage: 20,
    m4StartPage: 95, m4EndPage: 113,
    linkedModuleIds: ['conjuntos-numericos', 'funcao-1-grau', 'funcao-2-grau'],
    summary: 'Inequações do 1º e 2º grau, estudo de sinal e módulo.',
  },
  {
    id: 'pc-funcoes-prop',
    section: '3. Funções',
    title: 'Propriedades Básicas, Gráficos e Simetria',
    m3StartPage: 24, m3EndPage: 28,
    m4StartPage: 128, m4EndPage: 164,
    linkedModuleIds: ['funcao-1-grau', 'funcao-2-grau', 'estatistica'],
    summary: 'Domínio, imagem, injetividade, função inversa, translações e leitura de gráficos.',
  },
  {
    id: 'pc-potencias-poli',
    section: '3. Funções',
    title: 'Potências, Polinômios e Funções Racionais',
    m3StartPage: 29, m3EndPage: 34,
    m4StartPage: 165, m4EndPage: 213,
    linkedModuleIds: ['funcao-1-grau', 'funcao-2-grau'],
    summary: 'Funções afim, quadrática, raízes, vértices e decomposição de polinômios.',
  },
  {
    id: 'pc-exp-log',
    section: '3. Funções',
    title: 'Função Exponencial e Logaritmo',
    m3StartPage: 35, m3EndPage: 39,
    m4StartPage: 214, m4EndPage: 243,
    linkedModuleIds: ['exponencial-logaritmo', 'porcentagem-juros'],
    summary: 'Equações exponenciais, propriedades operatórias de logaritmos e escalas logarítmicas.',
  },
  {
    id: 'pc-trigonometria',
    section: '4. Trigonometria',
    title: 'Ângulos, Geometria Básica, Círculo e Funções Trigonométricas',
    m3StartPage: 40, m3EndPage: 44,
    m4StartPage: 244, m4EndPage: 282,
    linkedModuleIds: ['geometria-plana', 'geometria-espacial', 'nocoes-geometria', 'assuntos-diversos'],
    summary: 'Relações métricas no triângulo, seno/cosseno no ciclo trigonométrico e gráficos periódicos.',
  },
  {
    id: 'pc-geo-analitica',
    section: '5. Geometria Analítica',
    title: 'Plano Cartesiano, Retas e Cônicas',
    m3StartPage: 46, m3EndPage: 50,
    m4StartPage: 296, m4EndPage: 330,
    linkedModuleIds: ['assuntos-diversos', 'geometria-plana'],
    summary: 'Distância entre pontos, equação da reta, circunferência e cônicas no plano.',
  },
];

export interface UnifiedModule {
  id: string;
  phase: 1 | 2 | 3 | 4;
  phaseName: string;
  order: number;
  title: string;
  enemWeight: 'Altíssima' | 'Alta' | 'Média' | 'Diferencial';
  triPriorityNote: string;
  m2StartPage: number;
  m2EndPage: number;
  m2QuestionCount: number;
  habilidadeIds: number[];
  preCalcTopicIds: string[];
}

export const UNIFIED_MODULES: UnifiedModule[] = [
  // FASE 1 — Base de Alta Recorrência & TRI (garante a base dos 800+)
  {
    id: 'razao-proporcao',
    phase: 1, phaseName: 'Fase 1 · Base de Alta Recorrência e TRI', order: 1,
    title: 'Razão e Proporção',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Núcleo absoluto da coerência TRI: dominar regra de três direta/inversa protege toda a sua nota.',
    m2StartPage: 14, m2EndPage: 27, m2QuestionCount: 54,
    habilidadeIds: [15, 16, 17],
    preCalcTopicIds: ['pc-numeros-basicos'],
  },
  {
    id: 'porcentagem-juros',
    phase: 1, phaseName: 'Fase 1 · Base de Alta Recorrência e TRI', order: 2,
    title: 'Porcentagem e Juros',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Aparece todo ano em descontos, variações sucessivas e matemática financeira.',
    m2StartPage: 27, m2EndPage: 37, m2QuestionCount: 49,
    habilidadeIds: [4, 5, 18],
    preCalcTopicIds: ['pc-numeros-basicos', 'pc-exp-log'],
  },
  {
    id: 'estatistica',
    phase: 1, phaseName: 'Fase 1 · Base de Alta Recorrência e TRI', order: 3,
    title: 'Estatística, Gráficos e Tabelas',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Média, mediana, moda e leitura de gráficos concentram muitas questões fáceis e médias de alto retorno.',
    m2StartPage: 130, m2EndPage: 142, m2QuestionCount: 45,
    habilidadeIds: [24, 25, 26, 27],
    preCalcTopicIds: ['pc-funcoes-prop'],
  },
  {
    id: 'unidades-escalas',
    phase: 1, phaseName: 'Fase 1 · Base de Alta Recorrência e TRI', order: 4,
    title: 'Unidades de Medida e Escalas',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Conversões (m³ ↔ L) e escala linear/quadrática/cúbica decidem questões rápidas na prova.',
    m2StartPage: 80, m2EndPage: 89, m2QuestionCount: 46,
    habilidadeIds: [10, 11, 13],
    preCalcTopicIds: ['pc-numeros-basicos'],
  },

  // FASE 2 — Geometria Plana, Espacial e Visão Espacial
  {
    id: 'nocoes-geometria',
    phase: 2, phaseName: 'Fase 2 · Geometria e Espaço', order: 5,
    title: 'Noções Fundamentais de Geometria',
    enemWeight: 'Alta',
    triPriorityNote: 'Projeção ortogonal, planificações, vistas e simetrias — alta incidência com pouca conta.',
    m2StartPage: 67, m2EndPage: 80, m2QuestionCount: 38,
    habilidadeIds: [6, 7],
    preCalcTopicIds: ['pc-trigonometria'],
  },
  {
    id: 'geometria-plana',
    phase: 2, phaseName: 'Fase 2 · Geometria e Espaço', order: 6,
    title: 'Geometria Plana e Áreas',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Áreas de polígonos, círculos, semelhança de triângulos e Pitágoras.',
    m2StartPage: 44, m2EndPage: 57, m2QuestionCount: 47,
    habilidadeIds: [8, 14],
    preCalcTopicIds: ['pc-trigonometria', 'pc-geo-analitica'],
  },
  {
    id: 'geometria-espacial',
    phase: 2, phaseName: 'Fase 2 · Geometria e Espaço', order: 7,
    title: 'Geometria Espacial e Volumes',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Prismas, cilindros, cones, pirâmides, esferas e razão entre volumes.',
    m2StartPage: 58, m2EndPage: 67, m2QuestionCount: 40,
    habilidadeIds: [9, 12],
    preCalcTopicIds: ['pc-trigonometria'],
  },

  // FASE 3 — Álgebra, Sequências e Funções
  {
    id: 'conjuntos-numericos',
    phase: 3, phaseName: 'Fase 3 · Números, Sequências e Funções', order: 8,
    title: 'Conjuntos Numéricos e Aritmética',
    enemWeight: 'Alta',
    triPriorityNote: 'Sistemas de numeração, MMC/MDC, divisibilidade, notação científica e intervalos.',
    m2StartPage: 5, m2EndPage: 14, m2QuestionCount: 44,
    habilidadeIds: [1, 3],
    preCalcTopicIds: ['pc-conjuntos', 'pc-numeros-basicos', 'pc-intervalos-mod'],
  },
  {
    id: 'sequencias-progressoes',
    phase: 3, phaseName: 'Fase 3 · Números, Sequências e Funções', order: 9,
    title: 'Sequências e Progressões (PA e PG)',
    enemWeight: 'Média',
    triPriorityNote: 'Padrões recorrentes, termo geral e soma de PA/PG.',
    m2StartPage: 38, m2EndPage: 44, m2QuestionCount: 31,
    habilidadeIds: [2],
    preCalcTopicIds: ['pc-binomio-papg'],
  },
  {
    id: 'funcao-1-grau',
    phase: 3, phaseName: 'Fase 3 · Números, Sequências e Funções', order: 10,
    title: 'Função do 1º Grau',
    enemWeight: 'Alta',
    triPriorityNote: 'Modelagem linear (taxa fixa + variável), leitura de retas e sistemas lineares.',
    m2StartPage: 89, m2EndPage: 99, m2QuestionCount: 36,
    habilidadeIds: [19],
    preCalcTopicIds: ['pc-funcoes-prop', 'pc-potencias-poli', 'pc-intervalos-mod'],
  },
  {
    id: 'funcao-2-grau',
    phase: 3, phaseName: 'Fase 3 · Números, Sequências e Funções', order: 11,
    title: 'Função do 2º Grau',
    enemWeight: 'Alta',
    triPriorityNote: 'Vértice (máximo e mínimo), raízes e modelagem de receita/área máxima.',
    m2StartPage: 99, m2EndPage: 105, m2QuestionCount: 28,
    habilidadeIds: [20, 23],
    preCalcTopicIds: ['pc-funcoes-prop', 'pc-potencias-poli', 'pc-intervalos-mod'],
  },
  {
    id: 'exponencial-logaritmo',
    phase: 3, phaseName: 'Fase 3 · Números, Sequências e Funções', order: 12,
    title: 'Função Exponencial e Logarítmica',
    enemWeight: 'Média',
    triPriorityNote: 'Crescimento populacional, meia-vida, pH, escala Richter e propriedades de log.',
    m2StartPage: 106, m2EndPage: 114, m2QuestionCount: 33,
    habilidadeIds: [21],
    preCalcTopicIds: ['pc-exp-log'],
  },

  // FASE 4 — Diferenciais de Elite (900+ / 45 de 45)
  {
    id: 'analise-combinatoria',
    phase: 4, phaseName: 'Fase 4 · Diferenciais para Gabaritar (900+)', order: 13,
    title: 'Análise Combinatória',
    enemWeight: 'Diferencial',
    triPriorityNote: 'Princípio multiplicativo, permutação, arranjo e combinação — diferencial dos 900+.',
    m2StartPage: 114, m2EndPage: 121, m2QuestionCount: 32,
    habilidadeIds: [2],
    preCalcTopicIds: ['pc-binomio-papg'],
  },
  {
    id: 'probabilidade',
    phase: 4, phaseName: 'Fase 4 · Diferenciais para Gabaritar (900+)', order: 14,
    title: 'Probabilidade',
    enemWeight: 'Altíssima',
    triPriorityNote: 'Probabilidade condicional, eventos independentes e complementar — cai em peso todo ano.',
    m2StartPage: 121, m2EndPage: 130, m2QuestionCount: 40,
    habilidadeIds: [28, 29, 30],
    preCalcTopicIds: ['pc-conjuntos'],
  },
  {
    id: 'assuntos-diversos',
    phase: 4, phaseName: 'Fase 4 · Diferenciais para Gabaritar (900+)', order: 15,
    title: 'Trigonometria, Matrizes e Geometria Analítica',
    enemWeight: 'Diferencial',
    triPriorityNote: 'Funções seno/cosseno, matrizes, circunferência e retas para fechar as últimas questões da prova.',
    m2StartPage: 142, m2EndPage: 159, m2QuestionCount: 48,
    habilidadeIds: [22],
    preCalcTopicIds: ['pc-trigonometria', 'pc-geo-analitica'],
  },
];

export interface CalculusModule {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  m3StartPage: number;
  m3EndPage: number;
  topics: { id: string; title: string; m3Page: number }[];
}

export const CALCULUS_MODULES: CalculusModule[] = [
  {
    id: 'calc-limites',
    order: 1,
    title: 'Limites e Continuidade',
    subtitle: 'Parte II · Apostila de Exercícios (pp. 51–60)',
    m3StartPage: 51,
    m3EndPage: 60,
    topics: [
      { id: 'calc-lim-seq', title: 'Limites de Sequências', m3Page: 51 },
      { id: 'calc-lim-fun', title: 'Cálculo de Limites e Indeterminações', m3Page: 53 },
      { id: 'calc-lim-eps', title: 'Definição Precisa (Épsilon-Delta)', m3Page: 57 },
      { id: 'calc-lim-cont', title: 'Continuidade e Teorema do Valor Intermediário', m3Page: 58 },
    ],
  },
  {
    id: 'calc-derivada',
    order: 2,
    title: 'Derivada e Aplicações',
    subtitle: 'Parte II · Apostila de Exercícios (pp. 61–85)',
    m3StartPage: 61,
    m3EndPage: 85,
    topics: [
      { id: 'calc-der-def', title: 'Definição, Taxas e Regras de Derivação', m3Page: 61 },
      { id: 'calc-der-cad', title: 'Regra da Cadeia e Derivação Implícita', m3Page: 67 },
      { id: 'calc-der-lhop', title: 'Teorema do Valor Médio e L’Hôpital', m3Page: 72 },
      { id: 'calc-der-otim', title: 'Esboço de Curvas e Problemas de Otimização', m3Page: 77 },
    ],
  },
  {
    id: 'calc-integral',
    order: 3,
    title: 'Integral e Teorema Fundamental do Cálculo',
    subtitle: 'Parte II · Apostila de Exercícios (pp. 86–113)',
    m3StartPage: 86,
    m3EndPage: 113,
    topics: [
      { id: 'calc-int-riem', title: 'Somas de Riemann e Teorema Fundamental', m3Page: 86 },
      { id: 'calc-int-tec', title: 'Substituição, Partes e Frações Parciais', m3Page: 92 },
      { id: 'calc-int-imp', title: 'Integrais Impróprias', m3Page: 103 },
      { id: 'calc-int-vol', title: 'Áreas, Volumes de Revolução e Comprimento de Arco', m3Page: 106 },
    ],
  },
  {
    id: 'calc-series',
    order: 4,
    title: 'Séries Infinitas e Taylor',
    subtitle: 'Parte II · Apostila de Exercícios (pp. 114–126)',
    m3StartPage: 114,
    m3EndPage: 126,
    topics: [
      { id: 'calc-ser-conv', title: 'Testes de Convergência (Razão, Raiz, Integral)', m3Page: 114 },
      { id: 'calc-ser-pot', title: 'Séries de Potências e Raio de Convergência', m3Page: 119 },
      { id: 'calc-ser-tay', title: 'Séries de Taylor e Maclaurin', m3Page: 122 },
    ],
  },
];

export interface UnifiedQuestion {
  id: string;
  source: 'm1' | 'm2';
  label: string;
  moduleId: string;
  habilidade: number; // 1..30 for m1, 0 for m2
  competencia: number; // 1..7 for m1, 0 for m2
  pdfPage: number;
  answer: AnswerOption;
  tri: number; // Official TRI for m1, estimated baseline TRI for m2
  hasOfficialTri: boolean;
  difficultyBand: DifficultyBand;
  year: number | null;
  number: number;
}

const HABILIDADE_TO_MODULE = new Map<number, string>(
  HABILIDADES.map((h) => [h.id, h.primaryModuleId]),
);

const MODULE_BASELINE_TRI: Record<string, number> = {
  'razao-proporcao': 610,
  'porcentagem-juros': 645,
  estatistica: 625,
  'unidades-escalas': 635,
  'nocoes-geometria': 630,
  'geometria-plana': 705,
  'geometria-espacial': 725,
  'conjuntos-numericos': 620,
  'sequencias-progressoes': 715,
  'funcao-1-grau': 665,
  'funcao-2-grau': 720,
  'exponencial-logaritmo': 795,
  'analise-combinatoria': 810,
  probabilidade: 760,
  'assuntos-diversos': 825,
};

export function classifyTriBand(tri: number): DifficultyBand {
  if (tri < 660) return 'facil';
  if (tri <= 775) return 'media';
  return 'dificil';
}

function estimateM2Tri(q: Material2Question): number {
  const base = MODULE_BASELINE_TRI[q.chapterId] ?? 700;
  // Deterministic spread across easy/medium/hard within each chapter based on question index
  const spread = ((q.number * 37) % 150) - 70;
  return Math.round((base + spread) * 10) / 10;
}

export const ALL_ENEM_QUESTIONS: UnifiedQuestion[] = [
  ...MATERIAL1_QUESTIONS.map((q: Material1Question): UnifiedQuestion => ({
    id: q.id,
    source: 'm1',
    label: `${q.code} · H${String(q.habilidade).padStart(2, '0')}`,
    moduleId: HABILIDADE_TO_MODULE.get(q.habilidade) ?? 'conjuntos-numericos',
    habilidade: q.habilidade,
    competencia: q.competencia,
    pdfPage: q.pdfPage,
    answer: q.answer,
    tri: q.tri,
    hasOfficialTri: true,
    difficultyBand: classifyTriBand(q.tri),
    year: q.year,
    number: q.number,
  })),
  ...MATERIAL2_QUESTIONS.map((q: Material2Question): UnifiedQuestion => {
    const estTri = estimateM2Tri(q);
    return {
      id: q.id,
      source: 'm2',
      label: `Q${String(q.number).padStart(2, '0')}${q.year ? ` · ENEM ${q.year}` : ''}`,
      moduleId: q.chapterId,
      habilidade: 0,
      competencia: 0,
      pdfPage: q.pdfPage,
      answer: q.answer,
      tri: estTri,
      hasOfficialTri: false,
      difficultyBand: classifyTriBand(estTri),
      year: q.year,
      number: q.number,
    };
  }),
];

export const QUESTION_BY_ID = new Map<string, UnifiedQuestion>(
  ALL_ENEM_QUESTIONS.map((q) => [q.id, q]),
);

export const MODULE_BY_ID = new Map<string, UnifiedModule>(
  UNIFIED_MODULES.map((m) => [m.id, m]),
);

export const HABILIDADE_BY_ID = new Map<number, HabilidadeInfo>(
  HABILIDADES.map((h) => [h.id, h]),
);

export const PRECALC_BY_ID = new Map<string, PreCalcTopicPair>(
  PRECALC_TOPICS.map((t) => [t.id, t]),
);

export const ERROR_REASON_LABELS: Record<ErrorReason, string> = {
  desatencao: 'Desatenção / conta',
  interpretacao: 'Interpretação do enunciado',
  lacuna_teorica: 'Lacuna teórica / fórmula',
  tempo: 'Tempo / pressa na prova',
};

export const DIFFICULTY_LABELS: Record<DifficultyBand, string> = {
  facil: 'Fácil (Base TRI)',
  media: 'Média (Consolidação)',
  dificil: 'Difícil (900+)',
};
