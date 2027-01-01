// This site's settings for the shared kit in platform/. platform/config.mjs
// describes every setting. No updater settings: the release that brings the
// kit is installed by the updater the server already has, which reads none.
import { definePlatformConfig } from './platform/config.mjs'

export default definePlatformConfig({
  name: 'WSLATL',
  url: 'https://wslatl.com',
  repo: 'wslatl/wslatl.com',
  admin: {
    // WSLATL Access, where staff have accounts of their own, once ACCESS_URL
    // is set in .env. Until then, the kit's one shared password.
    auth: 'access',
    // The overview (the Updates page) under Site, and the careers pages in a
    // group of their own.
    nav: [
      {
        group: { en: 'Site', es: 'Sitio', fr: 'Site', de: 'Website', pt: 'Site' },
        items: [
          {
            href: '/admin',
            label: { en: 'Overview', es: 'Resumen', fr: "Vue d'ensemble", de: 'Übersicht', pt: 'Visão geral' },
            icon: 'layout-dashboard',
            exact: true,
          },
        ],
      },
      {
        group: { en: 'Careers', es: 'Empleo', fr: 'Carrières', de: 'Karriere', pt: 'Carreiras' },
        items: [
          {
            href: '/admin/careers',
            label: { en: 'Applications', es: 'Solicitudes', fr: 'Candidatures', de: 'Bewerbungen', pt: 'Candidaturas' },
            icon: 'users',
            // Lit on its own address only, so it is not lit beside Open roles.
            exact: true,
          },
          {
            href: '/admin/careers/roles',
            label: { en: 'Open roles', es: 'Puestos abiertos', fr: 'Postes ouverts', de: 'Offene Stellen', pt: 'Vagas abertas' },
            icon: 'list',
          },
        ],
      },
    ],
  },
  // What npm run i18n:check reads: the site's words, messages/<locale>.json
  // (its default), and the legal documents, each language's in
  // content/legal/<locale>/ under the English one's name.
  i18n: { pages: ['content/legal'] },
})
