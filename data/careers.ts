import type { Role } from '@/lib/careers/types'

/**
 * The roles a careers file starts with. After that they live in
 * site-data/careers.json and are edited in /admin (Careers, Open roles). A
 * role added here later reaches a server that already has the file once, the
 * next time the file is read (lib/careers/store.ts keeps a list of the seed
 * roles it has had), so one the owner removed never comes back.
 * Never say whether a role is paid: that is not decided. An id is never
 * changed or reused. billingRole is the billing panel's staff role for the
 * trial (lib/careers/types.ts), as billing advised.
 */
export function seedRoles(): Role[] {
  return [
    {
      id: 'community-support',
      open: true,
      billingRole: 'none',
      title: {
        en: 'Community support / Discord moderator',
        es: 'Soporte a la comunidad / moderador de Discord',
        fr: 'Support communauté / modérateur Discord',
        de: 'Community-Support / Discord-Moderation',
        pt: 'Suporte à comunidade / moderador do Discord',
      },
      summary: {
        en: 'Answer questions in our Discord, keep it friendly and on topic, and pass harder problems to the team.',
        es: 'Responde preguntas en nuestro Discord, mantén un ambiente amable y en tema, y pasa los problemas difíciles al equipo.',
        fr: "Répondre aux questions sur notre Discord, garder une ambiance sympa et dans le sujet, et transmettre les problèmes plus durs à l'équipe.",
        de: 'Fragen in unserem Discord beantworten, für einen freundlichen Ton sorgen und schwierigere Probleme ans Team weitergeben.',
        pt: 'Responder perguntas no nosso Discord, manter o clima amigável e no assunto, e passar os problemas mais difíceis para a equipe.',
      },
    },
    {
      id: 'support-agent',
      open: true,
      billingRole: 'support_trial',
      title: {
        en: 'Support agent (tickets)',
        es: 'Agente de soporte (tickets)',
        fr: 'Agent de support (tickets)',
        de: 'Support-Mitarbeiter (Tickets)',
        pt: 'Agente de suporte (tickets)',
      },
      summary: {
        en: 'Work through support tickets: help clients with their servers, billing questions and setup, in clear, kind replies.',
        es: 'Atiende los tickets de soporte: ayuda a los clientes con sus servidores, dudas de facturación y configuración, con respuestas claras y amables.',
        fr: 'Traiter les tickets de support : aider les clients avec leurs serveurs, la facturation et la configuration, avec des réponses claires et aimables.',
        de: 'Support-Tickets bearbeiten: Kunden bei ihren Servern, Abrechnungsfragen und der Einrichtung helfen, mit klaren, freundlichen Antworten.',
        pt: 'Atender os tickets de suporte: ajudar os clientes com servidores, dúvidas de cobrança e configuração, com respostas claras e gentis.',
      },
    },
    {
      id: 'provisioning-trainee',
      open: true,
      billingRole: 'provisioning_trainee',
      title: {
        en: 'Provisioning / DevOps trainee',
        es: 'Aprendiz de aprovisionamiento / DevOps',
        fr: 'Stagiaire provisionnement / DevOps',
        de: 'Provisioning / DevOps (Einstieg)',
        pt: 'Trainee de provisionamento / DevOps',
      },
      summary: {
        en: 'Learn how we run servers: Linux, Pterodactyl, our panels and backups. You start on a practice server.',
        es: 'Aprende cómo gestionamos los servidores: Linux, Pterodactyl, nuestros paneles y las copias de seguridad. Empiezas en un servidor de práctica.',
        fr: "Apprendre comment nous gérons les serveurs : Linux, Pterodactyl, nos panneaux et les sauvegardes. Vous commencez sur un serveur d'entraînement.",
        de: 'Lernen, wie wir Server betreiben: Linux, Pterodactyl, unsere Panels und Backups. Du startest auf einem Übungsserver.',
        pt: 'Aprenda como gerenciamos os servidores: Linux, Pterodactyl, nossos painéis e os backups. Você começa em um servidor de treino.',
      },
    },
    {
      id: 'sales-onboarding',
      open: true,
      billingRole: 'support_trial',
      title: {
        en: "Sales and onboarding",
        es: "Ventas y bienvenida",
        fr: "Ventes et accueil des clients",
        de: "Vertrieb und Onboarding",
        pt: "Vendas e integração",
      },
      summary: {
        en: "Answer questions from people thinking of hosting with us, and help new clients get set up and settled in.",
        es: "Responde las preguntas de quienes piensan alojar con nosotros y ayuda a los nuevos clientes a configurarse y empezar.",
        fr: "Répondre aux questions des personnes qui envisagent d'héberger chez nous, et aider les nouveaux clients à tout mettre en place.",
        de: "Fragen von Interessenten beantworten und neuen Kunden helfen, alles einzurichten und gut anzukommen.",
        pt: "Responder dúvidas de quem pensa em hospedar com a gente e ajudar novos clientes a configurar tudo e começar bem.",
      },
    },
    {
      id: 'marketing-social',
      open: true,
      billingRole: 'none',
      title: {
        en: "Marketing and social media",
        es: "Marketing y redes sociales",
        fr: "Marketing et réseaux sociaux",
        de: "Marketing und Social Media",
        pt: "Marketing e redes sociais",
      },
      summary: {
        en: "Draft posts, announcements and newsletters, and help more people hear about WSLATL.",
        es: "Redacta publicaciones, anuncios y boletines, y ayuda a que más gente conozca WSLATL.",
        fr: "Rédiger des publications, des annonces et des newsletters, et faire connaître WSLATL à plus de monde.",
        de: "Beiträge, Ankündigungen und Newsletter entwerfen und dafür sorgen, dass mehr Leute WSLATL kennen.",
        pt: "Escrever posts, anúncios e newsletters, e ajudar mais gente a conhecer a WSLATL.",
      },
    },
    {
      id: 'web-designer',
      open: true,
      billingRole: 'none',
      title: {
        en: "Website designer / developer",
        es: "Diseñador / desarrollador web",
        fr: "Designer / développeur web",
        de: "Webdesigner / Webentwickler",
        pt: "Designer / desenvolvedor de sites",
      },
      summary: {
        en: "Design and build websites for local businesses, from the first sketch to going live on our hosting.",
        es: "Diseña y crea sitios web para negocios locales, desde el primer boceto hasta publicarlos en nuestro hosting.",
        fr: "Concevoir et créer des sites web pour des entreprises locales, du premier croquis à la mise en ligne sur notre hébergement.",
        de: "Websites für lokale Unternehmen gestalten und bauen, vom ersten Entwurf bis zum Start auf unserem Hosting.",
        pt: "Criar e desenvolver sites para negócios locais, do primeiro esboço até a publicação na nossa hospedagem.",
      },
    },
    {
      id: 'guide-writer',
      open: true,
      billingRole: 'none',
      title: {
        en: "Guide writer",
        es: "Redactor de guías",
        fr: "Rédacteur de guides",
        de: "Autor für Anleitungen",
        pt: "Redator de guias",
      },
      summary: {
        en: "Write clear setup guides for our knowledge base, so clients can solve things on their own.",
        es: "Escribe guías de configuración claras para nuestra base de conocimiento, para que los clientes resuelvan las cosas por su cuenta.",
        fr: "Écrire des guides de configuration clairs pour notre base de connaissances, pour que les clients se débrouillent seuls.",
        de: "Klare Einrichtungsanleitungen für unsere Wissensdatenbank schreiben, damit Kunden Dinge selbst lösen können.",
        pt: "Escrever guias de configuração claros para nossa base de conhecimento, para que os clientes resolvam as coisas sozinhos.",
      },
    },
    // Closed until billing has a trial role for it: every billing role sees
    // every client's invoices, and billing_manager moves money.
    {
      id: 'billing-assistant',
      open: false,
      billingRole: 'none',
      title: {
        en: "Billing and accounts assistant",
        es: "Asistente de facturación y cuentas",
        fr: "Assistant facturation et comptes",
        de: "Assistenz Abrechnung und Konten",
        pt: "Assistente de cobrança e contas",
      },
      summary: {
        en: "Help clients with invoice questions and follow up on payments.",
        es: "Ayuda a los clientes con dudas sobre facturas y da seguimiento a los pagos.",
        fr: "Aider les clients avec leurs questions sur les factures et assurer le suivi des paiements.",
        de: "Kunden bei Fragen zu Rechnungen helfen und Zahlungen nachverfolgen.",
        pt: "Ajudar clientes com dúvidas sobre faturas e acompanhar pagamentos.",
      },
    },
  ]
}

/** The seed roles 1.6.12 shipped with: a file from then has had these, and no others. */
export const firstSeedIds: readonly string[] = ['community-support', 'support-agent', 'provisioning-trainee']
