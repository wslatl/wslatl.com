import type { ContentTranslation } from '@/i18n/content/types'

/** Spanish translations of the text in data/. */
export const es: ContentTranslation = {
  services: {
    vps: {
      title: 'Hosting VPS',
      description:
        'Recursos aislados, acceso root completo y libertad para ejecutar lo que necesites. Un buen punto medio entre el compartido y el dedicado.',
      features: ['Acceso root y sudo completo', 'El sistema operativo que elijas', 'Planes en SATA SSD o NVMe'],
    },
    game: {
      title: 'Hosting de servidores de juego',
      description:
        'Servidores de juego en un panel Pterodactyl, con precio por RAM y no por juego. Si algo se rompe, alguien de nuestro equipo lo arregla.',
      features: ['Panel Pterodactyl incluido', 'Protección DDoS integrada', 'Compatible con mods y plugins'],
    },
    dedicated: {
      title: 'Servidores dedicados',
      description:
        'Tu propio hardware y tus propios recursos. Nadie comparte tu CPU ni tu RAM. Acceso root completo, gestionado o sin gestionar, y estamos disponibles si surge algo.',
      features: ['Sin recursos compartidos', 'Almacenamiento NVMe SSD', 'Acceso remoto por IPMI y KVM', 'Opciones de ancho de banda sin medir'],
    },
    web: {
      title: 'Hosting web',
      description:
        'Webs y aplicaciones web en cPanel, gestionadas por nosotros, con una persona real a la que escribir si algo se tuerce.',
      features: ['Certificados SSL gratuitos', 'cPanel con instalación de aplicaciones en un clic', 'Hosting de correo incluido', 'Copias de seguridad mensuales incluidas'],
    },
  },
  commitments: {
    uptime: { label: 'Objetivo de disponibilidad en VPS y hosting web' },
    reply: { label: 'Primera respuesta habitual en Discord en horas activas', value: 'Menos de 1 h' },
    live: { label: 'La mayoría de servidores se activan el mismo día en que te aprueban', value: 'El mismo día' },
    notice: { label: 'Aviso por escrito antes de cualquier subida de precio', value: '30 días' },
  },
  leadFeature: {
    title: 'Hablas con una persona de verdad. Siempre.',
    description:
      'Sin muros de bots ni respuestas de guion. Abre un ticket en tu portal de facturación, escríbenos por Discord o mándanos un mensaje directo, y te atiende alguien que sabe lo que hace y a quien le importa tu servidor.',
  },
  features: {
    hardware: {
      title: 'Hardware que aguanta',
      description:
        'Premium funciona con un AMD Ryzen 9 3900X y discos NVMe en RAID 1, en Los Ángeles. Budget, con un Intel Core i7-6700K y SSD SATA en RAID 1, en Nueva York: una CPU más antigua y más cargada, y por eso cuesta menos.',
    },
    uptime: {
      title: 'En línea cuando importa',
      description:
        'Los planes de servidores de juego incluyen mitigación de DDoS siempre activa sin coste extra. El hosting VPS, web y de juegos tiene un objetivo de disponibilidad mensual, con créditos del SLA si no lo cumplimos.',
    },
    'application-only': {
      title: 'Exigentes, y por un buen motivo',
      description:
        'Aceptamos clientes por solicitud. No es para hacernos los exclusivos. Es como nos aseguramos de poder atender de verdad a cada cliente que aceptamos.',
    },
  },
  faqs: {
    'getting-started': {
      question: '¿Cómo empiezo?',
      answer:
        'Entra en wslatl.com/register y solicita acceso. Un administrador revisa todas las solicitudes y las aprueba antes de que puedas acceder a ningún servicio. Una vez aprobada, puedes pedir un servidor de juego, un VPS o hosting web en el portal de facturación y pagar en línea. Para un servidor dedicado, escríbenos por Discord o abre un ticket de facturación y lo configuramos contigo.',
    },
    'what-makes-you-different': {
      question: '¿Qué diferencia a WSLATL de las grandes empresas de hosting?',
      answer:
        'Somos pequeños a propósito. Somos una empresa privada, solo por solicitud, con base en Missouri. Hemos trabajado dentro de empresas de hosting y hemos visto cómo se ignora a los clientes. En WSLATL, cada cliente tiene acceso directo a nuestro equipo siempre, sin excepción. Nada de colas paradas durante días ni de respuestas copiadas y pegadas.',
    },
    'supported-games': {
      question: '¿Qué juegos admiten los servidores de juego?',
      answer:
        'Usamos Pterodactyl y admitimos una gran variedad de juegos: Minecraft (Java y Bedrock), Rust, CS2, ARK, Valheim, Terraria, FiveM y muchos más. Si tu juego no está en la lista, solo tienes que preguntar. Casi siempre podemos admitirlo.',
    },
    'game-server-cost': {
      question: '¿Cuánto cuesta el hosting de servidores de juego?',
      answer:
        'Los servidores de juego Budget empiezan en {gamePrice} al mes por {gameRam} GB de RAM, y los Premium en {gamePremiumPrice}. Los VPS Budget empiezan en {vpsPrice}, y los VPS Premium en {vpsPremiumPrice}. Premium funciona con un AMD Ryzen 9 3900X con NVMe. Los Budget tienen las mismas especificaciones en un Intel Core i7-6700K más antiguo y más cargado, con SATA SSD, así que pueden ir más lentos en las horas de más uso. La página de precios tiene el desglose completo.',
    },
    'response-time': {
      question: '¿Cuánto se tarda de verdad en recibir respuesta?',
      answer:
        'Menos de una hora en Discord durante las horas activas, y a menudo antes. No tenemos un equipo de soporte enorme. Tenemos uno dedicado. Siempre hablarás con alguien que conoce tu servidor y tu configuración concretos, no con alguien leyendo un guion.',
    },
    'managed-hosting': {
      question: '¿Hay opción de hosting gestionado?',
      answer:
        'Sí. Ofrecemos opciones totalmente gestionadas en las que nos encargamos de las actualizaciones, la monitorización y el mantenimiento. También ofrecemos opciones sin gestionar para quien quiera el control total. En nuestra primera conversación vemos qué te funciona mejor.',
    },
    'changes-later': {
      question: '¿Puedo subir, bajar o cambiar cosas más adelante?',
      answer:
        'Sí. En un servidor de juego, un VPS o un plan de hosting web, el titular de la cuenta puede cambiar de plan o de ciclo de facturación desde la página del servicio en el portal de facturación, ya sea al momento con prorrateo o en la próxima renovación. Para más RAM, vCores o disco en un servidor de juego o un VPS, puede usar “Request an upgrade” en esa misma página, que abre un ticket y no cobra nada hasta que nuestro equipo lo aprueba. Los servidores dedicados y las migraciones los gestiona nuestro equipo: abre un ticket o escríbenos por Discord.',
    },
    'vps-vs-shared': {
      question: '¿Es mejor el hosting VPS que el compartido?',
      answer:
        'Para casi cualquiera que tenga un proyecto serio, sí. Un VPS te da tu propia parte de CPU y RAM, acceso root completo y el sistema operativo que elijas. Los planes Premium funcionan con un AMD Ryzen 9 3900X; los Budget, con una CPU más antigua y más cargada, así que pueden ir más lentos en horas punta. El hosting compartido es más barato, pero todas las webs del servidor tiran de los mismos recursos.',
    },
    'ddos-protection': {
      question: '¿Se incluye protección DDoS?',
      answer:
        'Sí. La protección DDoS viene incluida en todos los planes de servidor de juego sin coste extra. Está siempre activa, no es algo que tengas que habilitar ni pagar aparte más adelante.',
    },
    'wslatl-net': {
      question: '¿wslatl.net es realmente de WSLATL?',
      answer:
        'Sí. wslatl.com y wslatl.net son nuestros, y nuestra web es wslatl.com. Cuando respondes a uno de nuestros correos de tickets, tu respuesta puede ir a una dirección que termina en wslatl.net, y somos nosotros. Si un correo te parece raro, no hagas clic en nada. Abre un ticket en el portal de facturación o pregúntanos por Discord y lo revisamos contigo.',
    },
  },
  team: {
    'Liam Henry': {
      role: 'Fundador y CEO',
      bio: 'Años en el sector del hosting. Creó WSLATL para dar a los clientes la atención directa que merecen.',
    },
    'Tyler Woollis': {
      role: 'Cofundador y copropietario',
      bio: 'Mantiene la infraestructura firme. Si algo se rompe, él ya lo sabe.',
    },
  },
  reviews: {
    title: 'Lee lo que dicen nuestros clientes',
    body:
      'Todas las opiniones de nuestro perfil público de Trustpilot son reales. No pagamos por ellas, no filtramos las malas y no escondemos las que escuecen.',
    ask: '¿Nos has contratado? Una opinión sincera ayuda a la siguiente persona a decidir si encajamos con ella.',
    cta: 'Ver nuestras opiniones en Trustpilot',
    learnMore: 'Cómo funciona Trustpilot',
  },
  sla: {
    vps: { label: 'Hosting VPS' },
    web: { label: 'Hosting web' },
    game: { label: 'Hosting de servidores de juego' },
    dedicated: {
      label: 'Servidores dedicados',
      target: 'En la medida de lo posible; sujeto a la disponibilidad del hardware y del centro de datos',
    },
  },
  pricing: {
    lines: {
      vps: {
        label: 'VPS',
        intro:
          'Recursos aislados y acceso root completo, con el sistema operativo que elijas. Los planes Premium funcionan con un AMD Ryzen 9 3900X y NVMe en Los Ángeles, y los Budget con un Intel Core i7-6700K y SATA SSD en Nueva York.',
        included: [
          'Acceso root y sudo completo',
          'El sistema operativo que elijas',
          'Cambios de plan y de ciclo de facturación en el portal de facturación, o con una persona',
          'Una persona de verdad con quien hablar si algo se rompe',
        ],
      },
      game: {
        label: 'Servidores de juego',
        intro:
          'Estos planes no están atados a un solo juego. Elige la RAM que necesitas y ejecuta lo que quieras. Nos encargamos de la mayoría de títulos que ofrecen servidor dedicado, incluidos Minecraft, Rust, CS2, ARK, Valheim, FiveM y Palworld. ¿No ves el tuyo? Solo pregunta. Casi siempre podemos ejecutarlo.',
        included: [
          'Panel de control Pterodactyl',
          'Protección DDoS integrada',
          'Compatibilidad total con mods y plugins',
          'Puesta en marcha el mismo día, casi siempre',
          'Una persona de verdad con quien hablar si algo se rompe',
        ],
      },
    },
    groups: {
      'premium-vps': {
        label: 'VPS Premium',
        description: 'AMD Ryzen 9 3900X con memoria DDR4 y discos NVMe en RAID 1, en Los Ángeles.',
      },
      'budget-vps': {
        label: 'VPS Budget',
        description:
          'Intel Core i7-6700K con memoria DDR4 y discos SATA SSD en RAID 1, en Nueva York. Las mismas especificaciones que Premium en una CPU más antigua y más cargada, así que tu servidor puede ir más lento en las horas de más uso.',
      },
      'premium-game': {
        label: 'Servidores de juego Premium',
        description: 'AMD Ryzen 9 3900X con memoria DDR4 y discos NVMe en RAID 1, en Los Ángeles.',
      },
      'budget-game': {
        label: 'Servidores de juego Budget',
        description:
          'Intel Core i7-6700K con memoria DDR4 y discos SATA SSD en RAID 1, en Nueva York. Las mismas especificaciones que Premium en una CPU más antigua y más cargada, así que tu servidor puede ir más lento en las horas de más uso.',
      },
    },
    comparisons: {
      'sparked-minecraft': {
        text: 'Servidores de Minecraft Premium por entre un 13% y un 19% menos que los planes Enterprise Minecraft de Sparked Host con la misma RAM (4, 6, 8, 12 y 16 GB).',
        note: 'Precios de lista de Sparked, consultados el 10 de octubre de 2026. No incluyen cupones como FALL26 y FALLLEAVES2026, y con ellos Sparked puede costar menos durante hasta tres meses. Nuestros servidores de juego Premium funcionan con un AMD Ryzen 9 3900X con DDR4 y NVMe; Sparked Enterprise usa un Ryzen 9 7900 (o equivalente) con DDR5. Sparked incluye 3 vCPU y 100 GB de disco en todos los tamaños, más que nuestros planes de 4 GB y 6 GB. Los planes Budget Minecraft de Sparked cuestan menos que nuestros planes Budget y Premium.',
      },
      'apex-minecraft': {
        text: 'Planes Premium por entre un 37% y un 42% menos que los planes de Minecraft Ryzen Series de Apex Hosting con la misma RAM (4, 6 y 8 GB).',
        note: 'Precios de lista recurrentes de Apex, consultados el 10 de octubre de 2026. Apex indica un Ryzen 9 7950X con DDR5 en la mayoría de sus ubicaciones de EE. UU. y Europa; nuestros planes Premium funcionan con un AMD Ryzen 9 3900X con DDR4.',
      },
      'bloom-minecraft': {
        text: 'Planes Premium por entre un 25% y un 27% menos que Bloom.host Essentials con 4 GB y 6 GB.',
        note: 'Los planes Essentials de Bloom en Los Ángeles indican el mismo modelo de CPU que los nuestros, un AMD Ryzen 9 3900X, e incluyen más disco: 60 GB y 100 GB de NVMe, frente a nuestros 50 GB y 75 GB. Precios de lista de Bloom, consultados el 10 de octubre de 2026.',
      },
      'sparked-fivem': {
        text: 'Planes Premium por entre un 5% y un 12% menos que Sparked Host FiveM con la misma RAM (de 4 a 16 GB).',
        note: 'Precios de lista consultados el 10 de octubre de 2026; no incluyen cupones. Sparked FiveM usa un Ryzen 9 7950X (o equivalente) con DDR5, y nuestros planes Premium un AMD Ryzen 9 3900X con DDR4. Sparked incluye más disco en todos los tamaños, y más vCPU con 4, 6 y 8 GB.',
      },
      'digitalocean-vps': {
        text: 'VPS Premium por entre un 45% y un 63% menos que los Basic Regular Droplets de DigitalOcean con la misma RAM y el mismo número de vCPU: 2 GB $6.50 (DigitalOcean $12), 4 GB $11 ($24), 8 GB $18.50 ($48), 16 GB $35 ($96).',
        note: 'Precios de lista de DigitalOcean, consultados el 10 de octubre de 2026. DigitalOcean no indica el modelo de CPU de estos Droplets; los nuestros funcionan con un AMD Ryzen 9 3900X con NVMe. DigitalOcean incluye más disco: 50, 80, 160 y 320 GiB, frente a nuestros 30, 60, 120 y 240 GB.',
      },
      'vultr-vps': {
        text: 'Entre un 35% y un 53% menos que Vultr Cloud Compute Regular Performance con la misma RAM y el mismo número de vCPU (2, 4 y 8 GB).',
        note: 'Precios de lista de Vultr, consultados el 10 de octubre de 2026. Vultr indica que Regular Performance funciona con CPU Intel de la generación anterior y SSD normal; los nuestros funcionan con un AMD Ryzen 9 3900X con NVMe. Vultr incluye más disco: 55, 80 y 160 GB, frente a nuestros 30, 60 y 120 GB.',
      },
      'hosturly-budget-vps': {
        text: 'VPS Budget por entre un 16% y un 29% menos que el Budget VPS de Hosturly con la misma RAM, y el doble de vCPU y de disco (4 GB y 8 GB).',
        note: 'Hardware distinto: nuestro Intel Core i7-6700K con SATA SSD en RAID 1 en Nueva York, frente al AMD EPYC 7402P con NVMe de Hosturly en Chicago. Precios de lista de Hosturly, consultados el 10 de octubre de 2026.',
      },
    },
  },
  games: {
    minecraft: {
      tagline: 'Java, Bedrock, Paper, Spigot, Forge, Fabric: todo.',
      description:
        'El juego con el que todo el mundo empieza, y el que antes se le queda grande a un hosting compartido. Vanilla, Paper para rendimiento, Forge o Fabric para modpacks pesados, o una configuración compatible con Bedrock para jugadores de consola y móvil. Lo decide el egg, no el plan.',
      popularFor: ['survival con Paper y plugins', 'modpacks ATM9 y RLCraft', 'servidores con juego cruzado con Bedrock', 'servidores de construcción en creativo'],
      setups: ['1-5 en vanilla', '5-15 con Paper/Spigot y plugins', '10-20 con pocos mods', 'Modpacks pesados (RLCraft, ATM9)'],
      faqs: [
        { q: '¿Puedo montar un servidor con mods como RLCraft o ATM9?', a: 'Sí. Minecraft con mods consume mucha memoria, así que paquetes pesados como estos suelen pedir de 12 a 16 GB de RAM. Van mejor en Premium, que tiene un AMD Ryzen 9 3900X y almacenamiento NVMe.' },
        { q: '¿Se pueden conectar jugadores de Bedrock a un servidor de Java?', a: 'Sí, con un egg compatible con Geyser/Floodgate, de forma que los jugadores de Java y los de Bedrock o consola comparten un mismo mundo.' },
      ],
    },
    rust: {
      tagline: 'Construcción de bases y PvP en un servidor que aguanta un ciclo de wipe entero.',
      description:
        'Rust no perdona al hardware durante un wipe nuevo, cuando toda la población entra a la vez. El almacenamiento NVMe mantiene rápidas la generación del mapa y la carga de entidades, y admitimos Oxide/uMod para herramientas de administración, kits y plugins de economía.',
      popularFor: ['servidores con plugins Oxide/uMod', 'wipes con mods 2x/5x/10x', 'personalización de monumentos y mapas'],
      setups: ['Límite de 25, con mods', 'Límite de 50, vanilla o con pocos mods', 'Límite de 100+, con plugins de Oxide'],
      faqs: [
        { q: '¿Aguantará mi servidor un wipe a plena población?', a: 'La generación del mapa y el pico de conexiones del día del wipe dependen del almacenamiento y de la CPU, así que para un servidor lleno elige Premium, con almacenamiento NVMe y un AMD Ryzen 9 3900X. Elige la RAM según el límite de jugadores y deja algo de margen para el día del wipe.' },
        { q: '¿Se admite Oxide/uMod?', a: 'Sí, se instala igual que en cualquier servidor de Rust; la máquina es tuya para configurarla.' },
      ],
    },
    'ark-survival-ascended': {
      tagline: 'ARK en Unreal Engine 5, con el margen de RAM que de verdad necesita.',
      description:
        'ASA es bastante más pesado que el ARK original, sobre todo con mods o con varios mapas en clúster. Recomendamos empezar con 8GB para un solo mapa e ir subiendo desde ahí antes de añadir mods.',
      popularFor: ['configuraciones en clúster con varios mapas', 'servidores con mods y ritmos acelerados', 'servidores PvE de tribus'],
      setups: ['Un mapa, tribu pequeña', 'Un mapa, servidor lleno', 'Mapas en clúster o con mods'],
      faqs: [
        { q: '¿Puedo unir varios mapas en un clúster?', a: 'Sí, cada mapa funciona como su propio servicio y los enlazas en un clúster igual que si lo alojaras tú mismo; solo calcula la RAM por mapa, no por clúster.' },
      ],
    },
    'ark-survival-evolved': {
      tagline: 'El original, y todavía al que apuntan la mayoría de packs de mods.',
      description:
        'Sigue siendo la versión para la que están hechas la mayoría de las grandes colecciones de mods (S+, Automated Ark, Classic Flyers). Consume menos RAM que Ascended, así que es la opción más llevadera para un clúster con mods y poco presupuesto.',
      popularFor: ['servidores con mods S+ y Automated Ark', 'clústeres clásicos de Island y Ragnarok'],
      setups: ['Un mapa, tribu pequeña', 'Un mapa, con mods', 'Mapas en clúster'],
      faqs: [
        { q: '¿Se pueden usar mods del Steam Workshop?', a: 'Sí, los mods se instalan con su ID del Steam Workshop igual que en un servidor propio.' },
      ],
    },
    valheim: {
      tagline: 'Supervivencia vikinga en cooperativo que pide poco, incluso con el servidor lleno.',
      description:
        'Uno de los juegos de supervivencia más fáciles de alojar. Un grupo pequeño va cómodo en el plan de entrada, y ni una sesión entera de jefe con todo el mundo cargado en un mismo bioma suele necesitar más que un plan intermedio.',
      popularFor: ['mundos con mods de BepInEx', 'cooperativo con un grupo pequeño de amigos'],
      setups: ['2-5 jugadores', '5-10 jugadores, con mods (BepInEx)'],
      faqs: [
        { q: '¿Se admite BepInEx/Valheim Plus?', a: 'Sí, BepInEx y cualquier plugin se instalan igual que en un servidor dedicado propio.' },
      ],
    },
    palworld: {
      tagline: 'Supervivencia con criaturas coleccionables, uno de los títulos recientes que más pide por jugador.',
      description:
        'El servidor dedicado de Palworld consume más memoria por jugador que los juegos de supervivencia más antiguos, y el tamaño de la partida guardada crece rápido con una base muy activa. Si esperas mucha construcción, recomendamos tirar hacia la parte alta de la gama.',
      popularFor: ['servidores cooperativos de construcción de bases', 'servidores PvP de gremios'],
      setups: ['1-8 jugadores', '16-32 jugadores'],
      faqs: [
        { q: '¿Cada cuánto se actualiza Palworld, y eso rompe mi servidor?', a: 'Las actualizaciones son frecuentes; mantenemos al día el egg del servidor, así que con un reinicio se toma la última versión sin que tengas que tocar archivos a mano.' },
      ],
    },
    '7-days-to-die': {
      tagline: 'Supervivencia zombi con construcción de bases y noches de horda.',
      description: 'Un juego de supervivencia con voxels en el que la amenaza real es la noche de horda programada, no los zombis que deambulan. La generación del mundo exige CPU y almacenamiento en el primer arranque, así que el NVMe recorta bastante esa espera.',
      popularFor: ['servidores PvE de noches de horda', 'packs de mods que rehacen el juego'],
      setups: ['4-8 jugadores', '8-16 jugadores, con mods'],
      faqs: [{ q: '¿Tarda mucho la generación del mundo?', a: 'La generación del primer arranque es el momento más exigente de este juego; el almacenamiento NVMe de los planes Premium la acorta de forma notable frente al almacenamiento SATA.' }],
    },
    'project-zomboid': {
      tagline: 'Supervivencia zombi isométrica, dura a propósito.',
      description: 'Un juego de supervivencia lento y castigador en el que la muerte es permanente y el mapa es enorme. Los mods (y hay miles) añaden carga real, así que calcula RAM de sobra si tu grupo lleva una lista de mods pesada.',
      popularFor: ['servidores de supervivencia con muchos mods', 'comunidades de rol'],
      setups: ['1-4 jugadores, en vanilla', '8-16 jugadores, con mods'],
      faqs: [{ q: '¿Puedo usar una lista grande de mods del Workshop?', a: 'Sí. Los mods del Workshop son compatibles; solo ajusta la RAM a tu lista de mods en lugar de a la recomendación de vanilla.' }],
    },
    'conan-exiles': {
      tagline: 'Supervivencia brutal en mundo abierto en la Era Hiboria.',
      description: 'Construcción de bases, clanes y un mapa abierto grande que pide recursos de verdad para ir bien en cuanto el servidor se llena de estructuras construidas por los jugadores.',
      popularFor: ['servidores PvP de clanes', 'PvE centrado en la construcción'],
      setups: ['10-20 jugadores', '30-40 jugadores'],
      faqs: [],
    },
    'the-forest': {
      tagline: 'Terror y supervivencia en cooperativo en una isla plagada de caníbales.',
      description: 'Un juego de terror y supervivencia cooperativa muy tenso. Un servidor dedicado mantiene el mundo persistente esté o no conectado el anfitrión, que es justo lo que busca un grupo que juega a horas distintas.',
      popularFor: ['grupos pequeños de supervivencia en cooperativo'],
      setups: ['2-4 jugadores'],
      faqs: [],
    },
    'sons-of-the-forest': {
      tagline: 'La secuela de The Forest, más grande y más vistosa.',
      description: 'El componente de servidor dedicado llegó después del lanzamiento en acceso anticipado y ha madurado desde entonces; un mundo persistente es el motivo principal por el que los grupos dejan de alojar la partida entre ellos.',
      popularFor: ['mundos persistentes de supervivencia en cooperativo'],
      setups: ['2-6 jugadores'],
      faqs: [],
    },
    enshrouded: {
      tagline: 'Acción y supervivencia con voxels y construcción de bases de verdad.',
      description: 'Un juego de supervivencia con voxels más reciente, que mezcla combate de acción con una construcción de bases profunda. Los datos de terreno de voxels del servidor se acumulan rápido si hay un constructor activo en el grupo.',
      popularFor: ['construcción de bases en cooperativo', 'grupos centrados en los jefes'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    'v-rising': {
      tagline: 'Supervivencia vampírica con construcción de castillos y PvP.',
      description: 'Supervivencia vampírica de estilo gótico con PvP en tiempo real y asedios a castillos. El rendimiento se mantiene fluido con especificaciones modestas hasta que el servidor se llena de castillos elaborados.',
      popularFor: ['servidores PvP de asedios a castillos', 'servidores PvE de clanes'],
      setups: ['10-20 jugadores', '40 jugadores'],
      faqs: [],
    },
    terraria: {
      tagline: 'Aventura sandbox en 2D, absurdamente ligera de alojar.',
      description: 'Uno de los juegos más ligeros de toda esta lista. TShock y otros frameworks de mods añaden herramientas de administración sin añadir carga apreciable.',
      popularFor: ['servidores de comunidad gestionados con TShock'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    starbound: {
      tagline: 'El primo espiritual de Terraria, en el espacio.',
      description: 'Un sandbox de ciencia ficción de la misma familia que Terraria. Ligero de ejecutar incluso con un grupo modesto y un puñado de mods.',
      popularFor: ['servidores de exploración con mods'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    craftopia: {
      tagline: 'Supervivencia y creación en mundo abierto, del equipo de Palworld.',
      description: 'Creación y construcción en mundo abierto a buen ritmo y con una larga lista de funciones. Va cómodo en un plan intermedio para un grupo pequeño.',
      popularFor: ['grupos pequeños de creación en cooperativo'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    'core-keeper': {
      tagline: 'Minería y exploración sandbox bajo tierra.',
      description: 'Un sandbox tranquilo de minería subterránea que sigue siendo ligero aunque un grupo entero explore rincones distintos del mundo a la vez.',
      popularFor: ['servidores de exploración en cooperativo'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    necesse: {
      tagline: 'Supervivencia sandbox con vista cenital y defensa de base de verdad.',
      description: 'Un juego de supervivencia sandbox de menor escala, con construcción de asentamientos y oleadas al estilo tower defense. Necesita poco hardware.',
      popularFor: ['cooperativo de construcción de asentamientos'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    icarus: {
      tagline: 'Supervivencia por sesiones en un mundo alienígena hostil.',
      description: 'Supervivencia por sesiones en la que cada descenso es su propia instancia. Un servidor dedicado mantiene la sesión en marcha para el grupo sin que el PC de una sola persona cargue con todo.',
      popularFor: ['grupos cooperativos que juegan por sesiones'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    grounded: {
      tagline: 'Supervivencia en el jardín a escala de insecto.',
      description: 'El juego de supervivencia en miniatura de Obsidian, ambientado en un jardín trasero. Un servidor dedicado mantiene vivo el mundo para una familia o un grupo de amigos entre una sesión y otra.',
      popularFor: ['cooperativo en familia y en grupos pequeños'],
      setups: ['2-4 jugadores'],
      faqs: [],
    },
    scum: {
      tagline: 'Supervivencia hardcore en mundo abierto con una simulación de personaje muy detallada.',
      description: 'Uno de los juegos de supervivencia más exigentes de esta lista: la simulación detallada del metabolismo y de los vehículos añade carga real en el servidor cuando sube el número de jugadores.',
      popularFor: ['servidores grandes de PvP en mundo abierto'],
      setups: ['10-20 jugadores', '40-64 jugadores'],
      faqs: [],
    },
    astroneer: {
      tagline: 'Exploración espacial y construcción de bases en cooperativo, sin estrés.',
      description: 'Un juego de exploración y construcción en cooperativo sin agobios, repartido por varios planetas. Va cómodo para un grupo pequeño con recursos modestos.',
      popularFor: ['construcción en cooperativo sin prisas'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    stationeers: {
      tagline: 'Supervivencia de sistemas profundos construyendo una estación espacial.',
      description: 'Un juego de construcción muy simulado que va de mantener en marcha la atmósfera, la energía y la logística de una estación espacial. Aquí la CPU importa más que en casi todos los títulos de esta lista.',
      popularFor: ['cooperativo centrado en la ingeniería'],
      setups: ['2-6 jugadores'],
      faqs: [],
    },
    empyrion: {
      tagline: 'Supervivencia, construcción y exploración en el espacio.',
      description: 'Un juego de supervivencia y construcción espacial con naves y bases construidas por los jugadores en varios planetas. El tamaño del mundo crece con las horas de juego, así que calcula el almacenamiento con eso en mente.',
      popularFor: ['servidores multijugador de construcción de naves'],
      setups: ['2-8 jugadores'],
      faqs: [],
    },
    'vintage-story': {
      tagline: 'Supervivencia profunda y realista, con metalurgia y agricultura de verdad.',
      description: 'Un sandbox de supervivencia más pausado y más simulado dentro del género tipo Minecraft, pensado para quien quiere profundidad real en la creación de objetos. Ligero de alojar.',
      popularFor: ['comunidades de supervivencia realista'],
      setups: ['2-10 jugadores'],
      faqs: [],
    },
    barotrauma: {
      tagline: 'Supervivencia de una tripulación de submarino, mitad simulador, mitad terror.',
      description: 'Una simulación en 2D de tripulación de submarino con gestión real de sistemas (reactores, vías de agua, criaturas hostiles). Un servidor dedicado mantiene las partidas en marcha sin que la conexión del anfitrión sea un único punto de fallo.',
      popularFor: ['sesiones cooperativas en tripulación'],
      setups: ['4-8 jugadores'],
      faqs: [],
    },
    eco: {
      tagline: 'Supervivencia colaborativa construida alrededor de una economía compartida.',
      description: 'Un juego de supervivencia y construcción de civilizaciones cuyo sentido entero es una economía y un ecosistema compartidos. Va mejor con más RAM a medida que crecen tu mundo y tu número de jugadores.',
      popularFor: ['servidores de civilización y economía'],
      setups: ['10-20 jugadores'],
      faqs: [],
    },
    'don-t-starve-together': {
      tagline: 'Supervivencia en cooperativo con el estilo gótico de Klei.',
      description: "La versión multijugador de Don't Starve. Muy ligero de alojar, incluso con la sala llena, y los mods apenas añaden carga.",
      popularFor: ['mundos cooperativos con mods'],
      setups: ['2-6 jugadores'],
      faqs: [],
    },
    factorio: {
      tagline: 'Automatización y construcción de fábricas, famoso por depender de la CPU.',
      description: 'Un juego de automatización de fábricas cuyas bases avanzadas son conocidas por exigir mucha CPU según se multiplican cintas y máquinas, así que aquí la velocidad por núcleo importa más que en la mayoría de juegos. Los planes Premium funcionan con un AMD Ryzen 9 3900X.',
      popularFor: ['servidores de automatización de larga duración'],
      setups: ['2-8 jugadores, principio de partida', 'fábricas grandes de partida avanzada'],
      faqs: [{ q: '¿Por qué Factorio necesita núcleos rápidos más que RAM?', a: 'La simulación de Factorio es de un solo hilo y depende de la CPU según crece tu fábrica, así que la velocidad por núcleo mantiene estables los UPS durante más tiempo que simplemente añadir RAM. Para una fábrica grande, elige Premium (AMD Ryzen 9 3900X) en vez de los planes Budget, que funcionan con una CPU más antigua y más cargada.' }],
    },
    unturned: {
      tagline: 'Supervivencia zombi de bloques y gratuita, con una enorme escena de mods.',
      description: 'Un sandbox gratuito de supervivencia zombi con estética de bloques y una escena de mods activa en el Workshop, a través de los frameworks de plugins Rocket y Unturned 3.x.',
      popularFor: ['servidores de rol con mods de Rocket'],
      setups: ['10-24 jugadores', '32+ jugadores, con mods'],
      faqs: [],
    },
    cs2: {
      tagline: 'CS2 competitivo y casual, con sitio para plugins de la comunidad.',
      description:
        'Consume pocos recursos por jugador, así que la pregunta real es la estabilidad del tick bajo carga. Nuestros planes NVMe mantienen estable la tasa de tick en un servidor lleno de 10-32 jugadores, y los conjuntos de plugins de CounterStrikeSharp / MetaMod son totalmente compatibles.',
      popularFor: ['servidores de práctica competitiva 5v5', 'deathmatch/surf/retake de comunidad', 'conjuntos de plugins de CounterStrikeSharp'],
      setups: ['10-16 jugadores, competitivo sin extras', '24-32 jugadores, comunidad y plugins'],
      faqs: [
        { q: '¿Puedo usar plugins de CounterStrikeSharp o MetaMod?', a: 'Sí, se instalan igual que en cualquier servidor dedicado de CS2; nada del panel lo impide.' },
      ],
    },
    'team-fortress-2': {
      tagline: 'Sigue muy vivo, sobre todo con los plugins de SourceMod de la comunidad.',
      description: 'Un shooter veterano del motor Source con un ecosistema enorme de plugins de SourceMod/MetaMod que va desde mapas de saltos hasta modos de juego personalizados completos.',
      popularFor: ['servidores de comunidad con SourceMod', 'mapas de saltos y de surf'],
      setups: ['24 jugadores', '32 jugadores, con muchos plugins'],
      faqs: [],
    },
    'left-4-dead-2': {
      tagline: 'Disparos a zombis en cooperativo con una enorme biblioteca de campañas personalizadas.',
      description: 'Supervivencia zombi en cooperativo sobre el motor Source, con miles de campañas y mods de la comunidad disponibles en el Workshop.',
      popularFor: ['servidores de campañas personalizadas', 'servidores de comunidad en modo versus'],
      setups: ['4-8 jugadores'],
      faqs: [],
    },
    'garrys-mod': {
      tagline: 'DarkRP, TTT, sandbox: lo que tu comunidad juegue de verdad.',
      description: 'Más que un juego, es una plataforma. DarkRP y TTT son los dos modos más pesados y más dependientes de complementos que vemos, y ambos agradecen RAM extra en cuanto la colección del Workshop de un servidor pasa de unos cientos de elementos.',
      popularFor: ['servidores de rol DarkRP', 'TTT y Murder', 'servidores sandbox de construcción'],
      setups: ['Sandbox, grupo pequeño', 'DarkRP/TTT, 20-40 jugadores'],
      faqs: [{ q: '¿Puedo usar una colección grande del Workshop para DarkRP?', a: 'Sí. Las colecciones del Workshop son compatibles, y son justo el motivo por el que los servidores de DarkRP agradecen más RAM de la que pide el juego base.' }],
    },
    squad: {
      tagline: 'Guerra táctica a gran escala con armas combinadas.',
      description: 'Squad es uno de los shooters tácticos más pesados de alojar a plena capacidad de 100 jugadores: la simulación de vehículos y de mapas grandes añade carga real de CPU.',
      popularFor: ['servidores grandes de armas combinadas'],
      setups: ['Servidores de 50 jugadores', 'Servidores de 100 jugadores'],
      faqs: [],
    },
    'insurgency-sandstorm': {
      tagline: 'Combate táctico por escuadras, medido y castigador.',
      description: 'Un shooter táctico basado en puntos de control, con una huella de servidor más pequeña y manejable que la de la mayoría de shooters militares a gran escala.',
      popularFor: ['servidores cooperativos de checkpoint', 'versus competitivo'],
      setups: ['8-16 jugadores'],
      faqs: [],
    },
    'killing-floor-2': {
      tagline: 'Caos cooperativo de disparos contra hordas.',
      description: 'Disparos en cooperativo por oleadas contra zombis (Zeds). Pide pocos recursos incluso con una sala llena de 6 jugadores y mutadores activados.',
      popularFor: ['servidores de modo horda con mods'],
      setups: ['6 jugadores'],
      faqs: [],
    },
    'arma-3': {
      tagline: 'Simulación militar en mundo abierto con guiones de misión muy profundos.',
      description: 'Un simulador militar muy modificable cuyo coste real está en la complejidad de la misión y el número de mods, no en la cantidad de jugadores: una misión Zeus con guion y 40 jugadores puede pesar más que un TvT sencillo de 80.',
      popularFor: ['comunidades de milsim', 'misiones Zeus y King of the Hill'],
      setups: ['20-40 jugadores, pocos mods', 'Misiones con muchos mods o guiones'],
      faqs: [],
    },
    'arma-reforger': {
      tagline: 'Simulador militar en el motor Enfusion, el banco de pruebas del Arma moderno.',
      description: 'La entrega más reciente y más ligera de la línea Arma, construida sobre el motor Enfusion que con el tiempo moverá Arma 4. En desarrollo activo y con un soporte de mods en crecimiento.',
      popularFor: ['servidores de conflicto y de operaciones de combate'],
      setups: ['32-64 jugadores'],
      faqs: [],
    },
    'no-more-room-in-hell': {
      tagline: 'Terror y supervivencia en cooperativo, gratis y en el motor Source.',
      description: 'Un shooter gratuito de terror y supervivencia zombi en cooperativo, tenso y construido sobre Source. Ligero en recursos de servidor.',
      popularFor: ['escenarios de terror en cooperativo'],
      setups: ['8 jugadores'],
      faqs: [],
    },
    mordhau: {
      tagline: 'Combate medieval cuerpo a cuerpo a gran escala.',
      description: 'Combate cuerpo a cuerpo a gran escala con esgrima basada en físicas. La carga del servidor sube sobre todo con el número de jugadores y el tamaño del mapa.',
      popularFor: ['servidores grandes de batallas cuerpo a cuerpo'],
      setups: ['32-64 jugadores'],
      faqs: [],
    },
    fivem: {
      tagline: 'Servidores de rol de GTA V, desde un grupo pequeño hasta una ciudad entera.',
      description:
        'Las comunidades de rol viven o mueren por el número de recursos y el rendimiento de la base de datos, no solo por las plazas de jugador. Una ciudad completa con ESX/QBCore, economía real, trabajos personalizados y persistencia en MySQL necesita bastante más de lo que sugiere el mínimo del framework.',
      popularFor: ['ciudades de rol con ESX y QBCore', 'scripts personalizados de trabajos y economía', 'comunidades con lista blanca'],
      setups: ['Grupo pequeño, framework base', 'Ciudad ESX/QBCore, 32-64 plazas', 'Ciudad grande, 100+ plazas, scripts pesados'],
      faqs: [
        { q: '¿Se puede usar ESX o QBCore desde el principio?', a: 'El framework base se instala igual que en cualquier máquina de FiveM; no te atamos a uno ni a otro.' },
        { q: '¿Puedo conectar una base de datos MySQL externa para la economía?', a: 'Sí, una ciudad de rol suele llevar su propia instancia de MySQL/MariaDB para la persistencia, y se conecta con normalidad.' },
      ],
    },
    beammp: {
      tagline: 'Sesiones multijugador de BeamNG.drive.',
      description: 'BeamMP lleva el multijugador persistente a la simulación de vehículos de cuerpo blando de BeamNG.drive. Ligero en el lado del servidor, porque las físicas se calculan en el cliente.',
      popularFor: ['servidores de comunidad para conducir y estrellarse'],
      setups: ['4-16 jugadores'],
      faqs: [],
    },
    satisfactory: {
      tagline: 'Construcción de fábricas a una escala que acaba pidiendo un servidor de verdad.',
      description:
        'El modo de servidor dedicado saca la simulación por completo del PC de un jugador, que es lo que cuenta cuando una fábrica se extiende por el mapa, justo el punto en el que un anfitrión local empieza a dar tirones. Aquí el margen de CPU importa tanto como la RAM.',
      popularFor: ['megafábricas cooperativas persistentes'],
      setups: ['1-4 jugadores, principio de partida', 'Fábricas grandes de partida avanzada'],
      faqs: [
        { q: '¿El mundo sigue funcionando cuando todos se desconectan?', a: 'Sí, ese es el sentido del modo de servidor dedicado: la fábrica sigue simulándose y ningún PC concreto tiene que cargar con la sesión.' },
      ],
    },
    'space-engineers': {
      tagline: 'Construcción de naves y estaciones en el espacio, movida por físicas.',
      description: 'Un simulador de construcción espacial con voxels en el que el coste real del servidor es la simulación física de naves grandes, no solo el número de jugadores. La CPU importa más que en casi cualquier otro sandbox.',
      popularFor: ['servidores de construcción en supervivencia y en creativo'],
      setups: ['4-8 jugadores', 'mundos multijugador grandes'],
      faqs: [],
    },
    dayz: {
      tagline: 'Supervivencia y PvP hardcore en mundo abierto en el mapa de Chernarus (y en mods).',
      description: 'Un shooter de supervivencia en mundo abierto que no perdona, con una escena de mods enorme (CF, Namalsk y decenas de mods que rehacen el juego) en la que cada uno añade memoria de verdad sobre el juego base.',
      popularFor: ['servidores de comunidad con mods', 'servidores hardcore casi vanilla'],
      setups: ['Vanilla, 40-60 jugadores', 'Con muchos mods (CF, mapas personalizados)'],
      faqs: [{ q: '¿Puedo usar mapas personalizados como Namalsk o Deer Isle?', a: 'Sí, los mods de mapas personalizados funcionan igual que en un servidor de DayZ propio. Solo calcula la RAM para tu lista de mods, no para la base de vanilla.' }],
    },
    atlas: {
      tagline: 'Supervivencia MMO pirata a escala descomunal.',
      description: 'Un MMO de supervivencia pirata inmenso, construido sobre el motor de ARK y repartido por una enorme cuadrícula oceánica. Uno de los títulos más exigentes de aquí cuando se usa la cuadrícula completa.',
      popularFor: ['servidores piratas gestionados por compañías'],
      setups: ['Una celda de la cuadrícula', 'Cuadrícula completa de varias celdas'],
      faqs: [],
    },
  },
  gameCategories: {
    'Survival & Sandbox': 'Supervivencia y sandbox',
    'Shooters & Tactical': 'Shooters y tácticos',
    'Roleplay & Platforms': 'Rol y plataformas',
    'Building & Simulation': 'Construcción y simulación',
    'Zombie & PvP': 'Zombis y PvP',
  },
  ramLabels: {
    '16GB+ per map': '16GB+ por mapa',
    '8GB+ per map': '8GB+ por mapa',
    '16GB+ total': '16GB+ en total',
    '4-8GB, CPU speed matters more': '4-8GB, la velocidad de la CPU importa más',
  },
  legal: {
    privacy: {
      label: 'Política de privacidad',
      title: 'Política de privacidad',
      metaDescription: 'Qué datos personales recopila WSLATL LLC para cuentas, facturación, soporte y este sitio web, cómo se usan y comparten, y a dónde se transfieren.',
      intro:
        'Recopilamos solo lo que necesitamos para prestarte tus servicios. No vendemos tus datos, nunca. Esto es exactamente lo que hacemos con la información que compartes con nosotros.',
    },
    terms: {
      label: 'Condiciones del servicio',
      title: 'Condiciones del servicio',
      metaDescription: 'Las condiciones del hosting de WSLATL LLC: alta de cuenta, ciclos de facturación, impagos y suspensión, reembolsos, cambios de precio y créditos del SLA.',
      intro:
        'Estas condiciones rigen tu uso de todos los servicios prestados por WSLATL LLC. Léelas con atención antes de usar nuestros servicios. Al usar cualquier servicio de WSLATL, aceptas estas condiciones.',
    },
    acceptableUse: {
      label: 'Uso aceptable',
      title: 'Política de uso aceptable',
      metaDescription: 'Qué se puede y qué no se puede alojar en WSLATL: edad mínima, contenido prohibido, ataques de red, spam, minería de criptomonedas y normas de servidores de juego.',
      intro:
        'Nuestra infraestructura se comparte entre clientes. Uno que actúe mal afecta a todos. Esta política define qué es y qué no es aceptable en los servidores de WSLATL. Léela. Cúmplela. La hacemos cumplir.',
    },
    refund: {
      label: 'Política de reembolsos',
      title: 'Política de reembolsos',
      metaDescription:
        'Cómo gestiona WSLATL LLC las solicitudes de reembolso, incluidos los plazos de 48 horas y de 14 días, los motivos admitidos y lo que no es reembolsable.',
      intro:
        'Mantenemos sencilla nuestra política de reembolsos. Un plazo de 48 horas por cualquier motivo. Un plazo de 14 días para problemas reales. Sigue leyendo para ver exactamente qué entra y qué no.',
    },
    sla: {
      label: 'Acuerdo de Nivel de Servicio',
      title: 'Acuerdo de Nivel de Servicio',
      metaDescription:
        'Objetivos de disponibilidad de WSLATL LLC por tipo de servicio, aviso de mantenimiento programado y cómo reclamar un crédito de servicio.',
      intro:
        'Nuestros objetivos de disponibilidad por tipo de servicio, cómo gestionamos el mantenimiento y el crédito de servicio que puedes reclamar cuando no cumplimos un objetivo. Esto repite la Sección 5 de nuestras Condiciones del servicio.',
    },
    dmca: {
      label: 'Política DMCA',
      title: 'Política DMCA',
      metaDescription:
        'Cómo presentar ante WSLATL LLC una notificación de retirada por derechos de autor o una contranotificación, y nuestra política sobre infractores reincidentes conforme a 17 U.S.C. 512.',
      intro:
        'Cómo denunciar una infracción de derechos de autor en la infraestructura de WSLATL, cómo un cliente impugna una retirada y qué pasa con las cuentas que infringen de forma reiterada.',
    },
    abuse: {
      label: 'Política de abuso',
      title: 'Política de abuso',
      metaDescription:
        'Cómo denunciar un abuso de la infraestructura de WSLATL LLC (spam, ataques de red, phishing, malware, contenido ilegal) y cómo tratamos las denuncias.',
      intro:
        'Cómo denunciar un abuso de la infraestructura de WSLATL, qué hacemos con una denuncia una vez la tenemos y cómo actuamos con los servicios que son el origen del abuso.',
    },
    accountCredit: {
      label: 'Crédito de cuenta',
      title: 'Condiciones del crédito de cuenta',
      metaDescription:
        'Cómo funciona el crédito de cuenta en WSLATL LLC: comprarlo, aplicarlo a facturas, regalarlo a otra cuenta y para qué se puede y no se puede usar.',
      intro:
        'El crédito de cuenta es saldo prepagado que gastas en servicios de WSLATL. No caduca y no se puede canjear por dinero. Esto es exactamente cómo funciona.',
    },
    supporterTerms: {
      label: 'Condiciones de los Supporter Packs',
      title: 'Condiciones de los Supporter Packs',
      metaDescription:
        'Qué incluye un Supporter Pack de WSLATL, quién puede comprarlo, cómo funciona el crédito prepagado de hosting y cuándo puedes obtener un reembolso.',
      intro:
        'Los Supporter Packs son crédito prepagado de hosting con algunas ventajas en Discord. Esto es lo que recibes, cómo funciona el crédito y cuándo puedes obtener un reembolso.',
    },
    subprocessors: {
      label: 'Subencargados',
      title: 'Subencargados',
      metaDescription:
        'Los terceros que tratan datos personales por cuenta de WSLATL LLC, qué recibe cada uno y cómo se gestionan las transferencias internacionales.',
      intro:
        'Todos los terceros que tocan datos personales por nuestra cuenta, qué reciben y por qué. Con nombre y apellidos, no solo por categorías.',
    },
    backups: {
      label: 'Copias de seguridad',
      title: 'Política de copias de seguridad',
      metaDescription:
        'De qué hace copia de seguridad WSLATL LLC, por qué las copias se hacen en la medida de lo posible, por qué deberías guardar tus propias copias y cómo pedir una restauración.',
      intro:
        'De qué hacemos copia de seguridad, qué es y qué no es una copia de seguridad, y por qué aun así deberías guardar las tuyas. Además, cómo pedir una restauración.',
    },
  },
}
