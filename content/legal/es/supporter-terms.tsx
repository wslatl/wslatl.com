import { Link } from '@/components/legal/doc-link'
import { LegalSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact } from '@/components/legal/blocks'
import { ShortLink } from '@/components/ui/short-link'

export default function SupporterTermsContent() {
  return (
    <>
      <LegalSection number="1" title="Qué es un Supporter Pack">
        <p>
          Un Supporter Pack es crédito prepagado para servicios de WSLATL, más algunas ventajas en
          nuestro Discord. Comprar uno es comprar hosting futuro y nada más. Los packs los vende
          WSLATL LLC, una sociedad de responsabilidad limitada de Missouri
          (&ldquo;WSLATL&rdquo;, &ldquo;nosotros&rdquo;, &ldquo;nuestro&rdquo; o
          &ldquo;nos&rdquo;), a través de nuestro portal de facturación en{' '}
          <ShortLink name="billing" />.
        </p>
        <p>Hay tres packs:</p>
        <ul>
          <li>
            <strong>Supporter, $25:</strong> $25 de crédito de cuenta y un rol Supporter en nuestro
            Discord
          </li>
          <li>
            <strong>Backer, $50:</strong> $55 de crédito de cuenta, un rol Backer en nuestro Discord
            y acceso anticipado a los planes nuevos
          </li>
          <li>
            <strong>Champion, $100:</strong> $115 de crédito de cuenta, todas las ventajas
            anteriores y un voto en las encuestas sobre funciones de nuestro Discord
          </li>
        </ul>
        <p>
          En estas condiciones, el <strong>crédito pagado</strong> es la parte del crédito que
          equivale al precio que pagaste. El <strong>crédito extra</strong> es lo que se añade por
          encima: $5 con Backer y $15 con Champion. El pack Supporter no tiene crédito extra.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Ni donación ni inversión">
        <Callout tone="caution" title="Estás comprando crédito de hosting">
          Un Supporter Pack no es una donación benéfica y no es deducible de impuestos. No es una
          inversión ni un valor negociable.
        </Callout>
        <p>Comprar un pack no te da:</p>
        <ul>
          <li>Ninguna participación en la propiedad de WSLATL LLC</li>
          <li>Ninguna parte de nuestros beneficios o ingresos</li>
          <li>Ningún derecho de voto en la empresa</li>
          <li>Ningún tipo de rendimiento económico</li>
          <li>Ningún derecho a dirigir el negocio</li>
        </ul>
        <p>
          Los votos en las encuestas sobre funciones son solo opiniones. Nos ayudan a saber qué
          quieres, pero no nos obligan a nada.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Quién puede comprar">
        <ul>
          <li>
            <strong>Solo clientes aprobados.</strong> Necesitas una cuenta de WSLATL aprobada antes
            de poder comprar un pack.
          </li>
          <li>
            <strong>Todos los que quieras.</strong> No hay límite de packs por persona. Cada uno
            añade el crédito que incluye.
          </li>
          <li>
            <strong>Los roles y las ventajas cuentan una sola vez.</strong> Un segundo pack del
            mismo tipo solo añade crédito. No te da otro rol, otro voto ni ninguna otra ventaja
            adicional.
          </li>
          <li>
            <strong>Los packs no se suman para llegar a uno superior.</strong> Dos packs
            Supporter no te convierten en Backer. Para tener el rol y las ventajas de Backer o
            Champion, compra ese pack.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="4" title="Uso del crédito">
        <p>
          Añadimos el crédito a tu cuenta en nuestro portal de facturación. Puedes usarlo{' '}
          <strong>solo en servicios de servidores de juego y VPS</strong>. No puedes usarlo para:
        </p>
        <ul>
          <li>Trabajos de diseño o desarrollo web</li>
          <li>Registros de dominios</li>
          <li>Tarifas de terceros</li>
        </ul>
        <p>
          En los servicios que cubre, el crédito se aplica a tus facturas como cualquier otro
          crédito de cuenta. Si tienes varios packs, primero se gasta el más antiguo. Dentro de
          cada pack, primero se gasta el crédito pagado y al final el crédito extra. Si tu
          cuenta paga las facturas con crédito de forma automática, un pack nuevo puede usarse
          enseguida en una factura pendiente, y entonces ya no cuenta como no usado para un
          reembolso.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Caducidad">
        <p>
          Tu crédito no caduca mientras tu cuenta siga activa y en regla.
        </p>
        <p>
          <strong>Si cierras tu cuenta por decisión propia:</strong> tienes 14 días desde el día en
          que aprobamos el cierre para pedirnos que la reabramos. Si lo hacemos, recuperas con ella el crédito que no
          hayas usado. Pasados esos 14 días pierdes el crédito no usado, salvo que la ley exija otra
          cosa. Si no piensas volver, usa tu crédito antes de cerrar la cuenta.
        </p>
        <p>
          Si tu cuenta se cierra por incumplir nuestras{' '}
          <Link href={siteConfig.paths.terms}>Condiciones del servicio</Link>, pierdes el crédito
          que no hayas usado, salvo que la ley exija otra cosa.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Reembolsos">
        <ul>
          <li>
            <strong>En los primeros 14 días, sin usar el crédito:</strong> si no has usado nada del
            crédito, puedes obtener el reembolso completo del precio que pagaste. Pídelo dentro de
            los 14 días siguientes a la compra del pack.
          </li>
          <li>
            <strong>Después de 14 días, o en cuanto uses algo del crédito:</strong> el pack no es
            reembolsable.
          </li>
          <li>
            <strong>Crédito extra:</strong> nunca es reembolsable y nunca se puede canjear por
            dinero.
          </li>
          <li>
            <strong>Si cerramos:</strong> si WSLATL deja de ofrecer servicios de forma
            permanente, te avisaremos con una antelación razonable para que puedas usar antes tu
            crédito. El crédito que no hayas usado para entonces no se reembolsa, salvo que la
            ley exija otra cosa.
          </li>
          <li>
            <strong>Si tienes varios packs:</strong> miramos cada pack por separado. Usar un
            pack más antiguo no afecta a uno más nuevo que no hayas usado.
          </li>
        </ul>
        <p>
          Cuando reembolsamos un pack, retiramos de tu cuenta su crédito y su rol de Discord.
          Conservas el rol si todavía tienes otro pack que lo incluya.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Ni dinero ni transferible">
        <p>
          El crédito no tiene valor en efectivo. No puedes retirarlo ni transferirlo a
          otra cuenta y, salvo un reembolso según la Sección 6, no puedes cambiarlo por dinero.
        </p>
      </LegalSection>

      <LegalSection number="8" title="Roles y ventajas en Discord">
        <p>
          Los roles y las ventajas son nuestra forma de dar las gracias. No son un servicio
          garantizado y podemos cambiarlos con el tiempo.
        </p>
        <p>Podemos retirarte el rol si:</p>
        <ul>
          <li>Obtienes un reembolso de tu pack y no tienes otro pack que incluya el rol</li>
          <li>Presentas un contracargo de un pack y no tienes otro pack que incluya el rol</li>
          <li>Incumples las normas de nuestro Discord o nuestras Condiciones del servicio</li>
        </ul>
        <p>
          <strong>Acceso anticipado</strong> significa que puedes conseguir planes nuevos antes que
          el público, cuando decidamos ofrecerlo. No es una promesa de ningún producto ni fecha
          concretos.
        </p>
      </LegalSection>

      <LegalSection number="9" title="Contracargos">
        <p>
          Si hay algún problema con tu compra, contacta primero con nosotros. Si en lugar de eso
          presentas un contracargo, retiraremos el crédito de ese pack y los roles que no
          incluya ningún otro pack tuyo, y podemos suspender tu cuenta. Si ya has gastado parte
          del crédito de ese pack, lo que gastaste pasa a ser un importe pendiente en tu cuenta.
        </p>
      </LegalSection>

      <LegalSection number="10" title="Cambios en estas condiciones">
        <p>
          Podemos actualizar estas condiciones, pero un cambio nunca reducirá el crédito que ya
          hayas comprado. Las condiciones vigentes cuando compraste tu pack son las que se aplican a
          ese pack.
        </p>
      </LegalSection>

      <LegalSection number="11" title="Nuestras otras políticas">
        <p>
          Estas condiciones se suman a nuestras{' '}
          <Link href={siteConfig.paths.terms}>Condiciones del servicio</Link>{' '}
          y a nuestra{' '}
          <Link href={siteConfig.paths.privacy}>Política de privacidad</Link>. Nuestra{' '}
          <Link href={siteConfig.paths.refund}>Política de reembolsos</Link>{' '}
          y nuestras{' '}
          <Link href={siteConfig.paths.accountCredit}>Condiciones del crédito de cuenta</Link>{' '}
          también tratan los reembolsos y el crédito en general. Si alguna de ellas entra en
          conflicto con estas condiciones, para los Supporter Packs se aplican estas condiciones.
        </p>
      </LegalSection>

      <LegalSection number="12" title="Contacto">
        <p>
          Si tienes una pregunta sobre los Supporter Packs, abre un ticket en nuestro portal de
          facturación en <ShortLink name="billing" /> o contáctanos aquí:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
