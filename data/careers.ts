import type { Role } from '@/lib/careers/types'

/**
 * The roles a new careers file starts with. After that they live in
 * site-data/careers.json and are edited in /admin (Careers, Open roles), so
 * changing this list changes nothing on a server that already has the file.
 * Never say whether a role is paid: that is not decided.
 */
export function seedRoles(): Role[] {
  return [
    {
      id: 'community-support',
      open: true,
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
  ]
}
