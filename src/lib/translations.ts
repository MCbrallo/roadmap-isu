export type Locale = 'en' | 'es' | 'fr' | 'pt';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  es: 'ES',
  fr: 'FR',
  pt: 'PT',
};

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  pt: 'Português',
};

// Flat key-value translations for all UI strings
const translations: Record<Locale, Record<string, string>> = {
  en: {
    // TopNav
    'nav.platform': 'Communication Platform',
    'nav.space': 'Space Environment',
    'nav.methodology': 'Methodology',
    'nav.sources': 'Sources',
    'nav.profile': 'Profile',
    'nav.brand': 'Space Intelligence',
    'nav.signIn': 'Sign In',
    'nav.signOut': 'Sign Out',
    'nav.admin': 'Admin',

    // Welcome modal
    'welcome.label': 'Getting started',
    'welcome.title': 'Select any country on the map to begin',
    'welcome.desc': 'Click a country to access its full intelligence dossier (demographics, trust profiles, media environments, space capability, and communication risk analysis). Then build tailored communication strategies.',
    'welcome.step1.label': 'Select',
    'welcome.step1.desc': 'Click any country',
    'welcome.step2.label': 'Explore',
    'welcome.step2.desc': 'Review the dossier',
    'welcome.step3.label': 'Strategize',
    'welcome.step3.desc': 'Build a strategy report',
    'welcome.countries': 'Countries',
    'welcome.spaceProfiles': 'Space Profiles',
    'welcome.featured': 'Featured profiles',

    // Main page
    'page.header': 'Global Map',
    'page.subheader': 'Global Aerospace Capability & Communication Metrics',
    'page.loading': 'Loading Intelligence Dossier',
    'page.generating': 'Processing Scenario Matrix',
    'page.generatingSub': 'Evaluating 5-Pillar Evidence Bounds',

    // EvidencePanel
    'evidence.label': 'Intelligence Dossier',
    'evidence.specific': 'Specific Country Profile',
    'evidence.regional': 'Regional Inference Applied',
    'evidence.cta': 'Extract to Strategy Studio',
    'evidence.demographics': 'Demographics',
    'evidence.communities': 'Key Communities',
    'evidence.connectivity': 'Connectivity & Digital Access',
    'evidence.trust': 'Trust & Institutional Confidence',
    'evidence.spaceSupport': 'Space Sector Support & Culture',
    'evidence.capability': 'Space Capability',
    'evidence.culture': 'Cultural Communication Norms',
    'evidence.channels': 'Channel Matrix',
    'evidence.risks': 'Risk & Vulnerability Factors',
    'evidence.confidence': 'Confidence',
    'evidence.population': 'Population',
    'evidence.urbanization': 'Urban',
    'evidence.medianAge': 'Median Age',
    'evidence.literacy': 'Literacy',
    'evidence.internet': 'Internet',
    'evidence.mobile': 'Mobile',
    'evidence.pressFreedom': 'Press Freedom',
    'evidence.genderGap': 'Gender Gap Index',

    // ScenarioStudio
    'studio.title': 'Strategy Design Studio',
    'studio.subtitle': 'Configure your communication scenario',
    'studio.run': 'Run Simulation',
    'studio.cancel': 'Cancel',

    // Space Environment
    'space.title': 'Space Environment Monitor',
    'space.selectCountry': 'Select a country',
  },

  es: {
    // TopNav
    'nav.platform': 'Plataforma de Comunicación',
    'nav.space': 'Entorno Espacial',
    'nav.methodology': 'Metodología',
    'nav.sources': 'Fuentes',
    'nav.profile': 'Perfil',
    'nav.brand': 'Inteligencia Espacial',
    'nav.signIn': 'Iniciar Sesión',
    'nav.signOut': 'Cerrar Sesión',
    'nav.admin': 'Admin',

    // Welcome modal
    'welcome.label': 'Cómo empezar',
    'welcome.title': 'Selecciona cualquier país en el mapa para comenzar',
    'welcome.desc': 'Haz clic en un país para acceder a su dossier completo de inteligencia (demografía, perfiles de confianza, entornos mediáticos, capacidad espacial y análisis de riesgos de comunicación). Después, construye estrategias de comunicación personalizadas.',
    'welcome.step1.label': 'Seleccionar',
    'welcome.step1.desc': 'Haz clic en un país',
    'welcome.step2.label': 'Explorar',
    'welcome.step2.desc': 'Revisa el dossier',
    'welcome.step3.label': 'Estrategia',
    'welcome.step3.desc': 'Genera un informe',
    'welcome.countries': 'Países',
    'welcome.spaceProfiles': 'Perfiles Espaciales',
    'welcome.featured': 'Perfiles destacados',

    // Main page
    'page.header': 'Mapa Global',
    'page.subheader': 'Métricas de Capacidad Aeroespacial y Comunicación',
    'page.loading': 'Cargando Dossier de Inteligencia',
    'page.generating': 'Procesando Matriz de Escenarios',
    'page.generatingSub': 'Evaluando los 5 Pilares de Evidencia',

    // EvidencePanel
    'evidence.label': 'Dossier de Inteligencia',
    'evidence.specific': 'Perfil Específico de País',
    'evidence.regional': 'Inferencia Regional Aplicada',
    'evidence.cta': 'Extraer al Estudio de Estrategia',
    'evidence.demographics': 'Demografía',
    'evidence.communities': 'Comunidades Clave',
    'evidence.connectivity': 'Conectividad y Acceso Digital',
    'evidence.trust': 'Confianza Institucional',
    'evidence.spaceSupport': 'Apoyo al Sector Espacial y Cultura',
    'evidence.capability': 'Capacidad Espacial',
    'evidence.culture': 'Normas de Comunicación Cultural',
    'evidence.channels': 'Matriz de Canales',
    'evidence.risks': 'Factores de Riesgo y Vulnerabilidad',
    'evidence.confidence': 'Confianza',
    'evidence.population': 'Población',
    'evidence.urbanization': 'Urbana',
    'evidence.medianAge': 'Edad Mediana',
    'evidence.literacy': 'Alfabetización',
    'evidence.internet': 'Internet',
    'evidence.mobile': 'Móvil',
    'evidence.pressFreedom': 'Libertad de Prensa',
    'evidence.genderGap': 'Índice de Brecha de Género',

    // ScenarioStudio
    'studio.title': 'Estudio de Diseño de Estrategia',
    'studio.subtitle': 'Configura tu escenario de comunicación',
    'studio.run': 'Ejecutar Simulación',
    'studio.cancel': 'Cancelar',

    // Space Environment
    'space.title': 'Monitor del Entorno Espacial',
    'space.selectCountry': 'Selecciona un país',
  },

  fr: {
    // TopNav
    'nav.platform': 'Plateforme de Communication',
    'nav.space': 'Environnement Spatial',
    'nav.methodology': 'Méthodologie',
    'nav.sources': 'Sources',
    'nav.profile': 'Profil',
    'nav.brand': 'Intelligence Spatiale',
    'nav.signIn': 'Se Connecter',
    'nav.signOut': 'Se Déconnecter',
    'nav.admin': 'Admin',

    // Welcome modal
    'welcome.label': 'Pour commencer',
    'welcome.title': 'Sélectionnez un pays sur la carte pour commencer',
    'welcome.desc': 'Cliquez sur un pays pour accéder à son dossier complet de renseignement (démographie, profils de confiance, environnements médiatiques, capacité spatiale et analyse des risques de communication). Ensuite, élaborez des stratégies de communication sur mesure.',
    'welcome.step1.label': 'Sélectionner',
    'welcome.step1.desc': 'Cliquez sur un pays',
    'welcome.step2.label': 'Explorer',
    'welcome.step2.desc': 'Consultez le dossier',
    'welcome.step3.label': 'Stratégiser',
    'welcome.step3.desc': 'Créer un rapport',
    'welcome.countries': 'Pays',
    'welcome.spaceProfiles': 'Profils Spatiaux',
    'welcome.featured': 'Profils en vedette',

    // Main page
    'page.header': 'Carte Mondiale',
    'page.subheader': 'Métriques de Capacité Aérospatiale et Communication',
    'page.loading': 'Chargement du Dossier de Renseignement',
    'page.generating': 'Traitement de la Matrice de Scénarios',
    'page.generatingSub': 'Évaluation des 5 Piliers de Preuves',

    // EvidencePanel
    'evidence.label': 'Dossier de Renseignement',
    'evidence.specific': 'Profil Spécifique du Pays',
    'evidence.regional': 'Inférence Régionale Appliquée',
    'evidence.cta': 'Extraire vers le Studio de Stratégie',
    'evidence.demographics': 'Démographie',
    'evidence.communities': 'Communautés Clés',
    'evidence.connectivity': 'Connectivité et Accès Numérique',
    'evidence.trust': 'Confiance Institutionnelle',
    'evidence.spaceSupport': 'Soutien au Secteur Spatial et Culture',
    'evidence.capability': 'Capacité Spatiale',
    'evidence.culture': 'Normes de Communication Culturelle',
    'evidence.channels': 'Matrice des Canaux',
    'evidence.risks': 'Facteurs de Risque et Vulnérabilité',
    'evidence.confidence': 'Confiance',
    'evidence.population': 'Population',
    'evidence.urbanization': 'Urbaine',
    'evidence.medianAge': 'Âge Médian',
    'evidence.literacy': 'Alphabétisation',
    'evidence.internet': 'Internet',
    'evidence.mobile': 'Mobile',
    'evidence.pressFreedom': 'Liberté de la Presse',
    'evidence.genderGap': 'Indice d\'Écart de Genre',

    // ScenarioStudio
    'studio.title': 'Studio de Conception de Stratégie',
    'studio.subtitle': 'Configurez votre scénario de communication',
    'studio.run': 'Lancer la Simulation',
    'studio.cancel': 'Annuler',

    // Space Environment
    'space.title': 'Moniteur de l\'Environnement Spatial',
    'space.selectCountry': 'Sélectionnez un pays',
  },

  pt: {
    // TopNav
    'nav.platform': 'Plataforma de Comunicação',
    'nav.space': 'Ambiente Espacial',
    'nav.methodology': 'Metodologia',
    'nav.sources': 'Fontes',
    'nav.profile': 'Perfil',
    'nav.brand': 'Inteligência Espacial',
    'nav.signIn': 'Entrar',
    'nav.signOut': 'Sair',
    'nav.admin': 'Admin',

    // Welcome modal
    'welcome.label': 'Como começar',
    'welcome.title': 'Selecione qualquer país no mapa para começar',
    'welcome.desc': 'Clique em um país para acessar seu dossiê completo de inteligência (demografia, perfis de confiança, ambientes de mídia, capacidade espacial e análise de riscos de comunicação). Em seguida, construa estratégias de comunicação personalizadas.',
    'welcome.step1.label': 'Selecionar',
    'welcome.step1.desc': 'Clique em um país',
    'welcome.step2.label': 'Explorar',
    'welcome.step2.desc': 'Revise o dossiê',
    'welcome.step3.label': 'Estratégia',
    'welcome.step3.desc': 'Gerar um relatório',
    'welcome.countries': 'Países',
    'welcome.spaceProfiles': 'Perfis Espaciais',
    'welcome.featured': 'Perfis em destaque',

    // Main page
    'page.header': 'Mapa Global',
    'page.subheader': 'Métricas de Capacidade Aeroespacial e Comunicação',
    'page.loading': 'Carregando Dossiê de Inteligência',
    'page.generating': 'Processando Matriz de Cenários',
    'page.generatingSub': 'Avaliando os 5 Pilares de Evidência',

    // EvidencePanel
    'evidence.label': 'Dossiê de Inteligência',
    'evidence.specific': 'Perfil Específico do País',
    'evidence.regional': 'Inferência Regional Aplicada',
    'evidence.cta': 'Extrair para o Estúdio de Estratégia',
    'evidence.demographics': 'Demografia',
    'evidence.communities': 'Comunidades Chave',
    'evidence.connectivity': 'Conectividade e Acesso Digital',
    'evidence.trust': 'Confiança Institucional',
    'evidence.spaceSupport': 'Apoio ao Setor Espacial e Cultura',
    'evidence.capability': 'Capacidade Espacial',
    'evidence.culture': 'Normas de Comunicação Cultural',
    'evidence.channels': 'Matriz de Canais',
    'evidence.risks': 'Fatores de Risco e Vulnerabilidade',
    'evidence.confidence': 'Confiança',
    'evidence.population': 'População',
    'evidence.urbanization': 'Urbana',
    'evidence.medianAge': 'Idade Mediana',
    'evidence.literacy': 'Alfabetização',
    'evidence.internet': 'Internet',
    'evidence.mobile': 'Móvel',
    'evidence.pressFreedom': 'Liberdade de Imprensa',
    'evidence.genderGap': 'Índice de Disparidade de Gênero',

    // ScenarioStudio
    'studio.title': 'Estúdio de Design de Estratégia',
    'studio.subtitle': 'Configure seu cenário de comunicação',
    'studio.run': 'Executar Simulação',
    'studio.cancel': 'Cancelar',

    // Space Environment
    'space.title': 'Monitor do Ambiente Espacial',
    'space.selectCountry': 'Selecione um país',
  },
};

export function t(locale: Locale, key: string): string {
  return translations[locale]?.[key] ?? translations.en[key] ?? key;
}

export default translations;
