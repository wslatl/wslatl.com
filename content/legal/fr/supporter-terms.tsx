import { Link } from '@/components/legal/doc-link'
import { LegalSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact } from '@/components/legal/blocks'
import { ShortLink } from '@/components/ui/short-link'

export default function SupporterTermsContent() {
  return (
    <>
      <LegalSection number="1" title="Ce qu’est un Supporter Pack">
        <p>
          Un Supporter Pack est un avoir prépayé pour les services WSLATL, avec quelques avantages
          sur notre Discord. En acheter un, c&rsquo;est acheter de l&rsquo;hébergement futur et rien
          d&rsquo;autre. Les packs sont vendus par WSLATL LLC, une société à responsabilité limitée
          du Missouri (&laquo;&nbsp;WSLATL&nbsp;&raquo;, &laquo;&nbsp;nous&nbsp;&raquo;,
          &laquo;&nbsp;notre&nbsp;&raquo; ou &laquo;&nbsp;nos&nbsp;&raquo;), sur notre portail de
          facturation à l&rsquo;adresse <ShortLink name="billing" />.
        </p>
        <p>Il existe trois packs&nbsp;:</p>
        <ul>
          <li>
            <strong>Supporter, $25&nbsp;:</strong> $25 d&rsquo;avoir de compte et un rôle Supporter
            sur notre Discord
          </li>
          <li>
            <strong>Backer, $50&nbsp;:</strong> $55 d&rsquo;avoir de compte, un rôle Backer sur notre
            Discord et un accès anticipé aux nouvelles offres
          </li>
          <li>
            <strong>Champion, $100&nbsp;:</strong> $115 d&rsquo;avoir de compte, tous les avantages
            ci-dessus et un vote dans les sondages sur les fonctionnalités de notre Discord
          </li>
        </ul>
        <p>
          Dans les présentes conditions, l&rsquo;<strong>avoir acheté</strong> est la part de
          l&rsquo;avoir égale au prix que vous avez payé. L&rsquo;<strong>avoir bonus</strong> est
          ce qui s&rsquo;y ajoute&nbsp;: $5 avec Backer et $15 avec Champion. Le pack Supporter ne
          comporte pas d&rsquo;avoir bonus.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Ni don ni investissement">
        <Callout tone="caution" title="Vous achetez de l’avoir pour de l’hébergement">
          Un Supporter Pack n&rsquo;est pas un don caritatif et n&rsquo;est pas déductible des
          impôts. Ce n&rsquo;est ni un investissement ni un titre financier.
        </Callout>
        <p>L&rsquo;achat d&rsquo;un pack ne vous donne&nbsp;:</p>
        <ul>
          <li>Aucune part de propriété de WSLATL LLC</li>
          <li>Aucune part de nos bénéfices ou de notre chiffre d&rsquo;affaires</li>
          <li>Aucun droit de vote dans l&rsquo;entreprise</li>
          <li>Aucun rendement financier, quel qu&rsquo;il soit</li>
          <li>Aucun droit de diriger l&rsquo;activité</li>
        </ul>
        <p>
          Les votes dans les sondages sur les fonctionnalités sont de simples avis. Ils nous aident
          à savoir ce que vous voulez, mais ils ne nous engagent à rien.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Qui peut acheter">
        <ul>
          <li>
            <strong>Clients approuvés uniquement.</strong> Vous devez avoir un compte WSLATL approuvé
            avant de pouvoir acheter un pack.
          </li>
          <li>
            <strong>Autant que vous voulez.</strong> Le nombre de packs que vous pouvez acheter
            n&rsquo;est pas limité. Chacun ajoute l&rsquo;avoir qu&rsquo;il comprend.
          </li>
          <li>
            <strong>Les rôles et les avantages ne comptent qu&rsquo;une fois.</strong> Un
            deuxième pack du même type ajoute seulement de l&rsquo;avoir. Il ne donne pas
            d&rsquo;autre rôle, d&rsquo;autre vote ni aucun autre avantage supplémentaire.
          </li>
          <li>
            <strong>Les packs ne s&rsquo;additionnent pas pour atteindre un niveau
            supérieur.</strong> Deux packs Supporter ne font pas de vous un Backer. Pour obtenir
            le rôle et les avantages Backer ou Champion, achetez ce pack.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="4" title="Utiliser l’avoir">
        <p>
          Nous ajoutons l&rsquo;avoir à votre compte dans notre portail de facturation. Vous pouvez
          l&rsquo;utiliser{' '}
          <strong>uniquement pour des services de serveurs de jeu et de VPS</strong>. Vous ne pouvez
          pas l&rsquo;utiliser pour&nbsp;:
        </p>
        <ul>
          <li>Des travaux de conception ou de développement web</li>
          <li>Des enregistrements de noms de domaine</li>
          <li>Des frais de tiers</li>
        </ul>
        <p>
          Pour les services qu&rsquo;il couvre, l&rsquo;avoir est imputé sur vos factures comme
          tout autre avoir de compte. Si vous avez plusieurs packs, le plus ancien est utilisé
          en premier. Au sein d&rsquo;un pack, l&rsquo;avoir acheté est utilisé en premier et
          l&rsquo;avoir bonus en dernier. Si votre compte paie les factures automatiquement avec
          l&rsquo;avoir, un nouveau pack peut être utilisé immédiatement sur une facture en
          attente, et il ne compte alors plus comme non utilisé pour un remboursement.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Expiration">
        <p>
          Votre avoir n&rsquo;expire pas tant que votre compte reste actif et en règle.
        </p>
        <p>
          <strong>Si vous fermez vous-même votre compte&nbsp;:</strong> vous avez 14 jours à compter du
          jour où nous approuvons la fermeture pour nous demander de le rouvrir. Si nous le rouvrons, vous retrouvez
          votre avoir non utilisé. Passé ces 14 jours, vous perdez l&rsquo;avoir non utilisé, sauf si la
          loi en dispose autrement. Si vous ne comptez pas revenir, utilisez votre avoir avant de
          fermer votre compte.
        </p>
        <p>
          Si votre compte est fermé pour non-respect de nos{' '}
          <Link href={siteConfig.paths.terms}>Conditions de service</Link>, vous perdez
          l&rsquo;avoir non utilisé, sauf si la loi en dispose autrement.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Remboursements">
        <ul>
          <li>
            <strong>Dans les 14 jours, avoir non utilisé&nbsp;:</strong> si vous n&rsquo;avez rien
            utilisé de l&rsquo;avoir, vous pouvez obtenir le remboursement intégral du prix payé.
            Demandez-le dans les 14 jours suivant l&rsquo;achat du pack.
          </li>
          <li>
            <strong>Après 14 jours, ou dès qu&rsquo;une partie de l&rsquo;avoir est
            utilisée&nbsp;:</strong> le pack n&rsquo;est pas remboursable.
          </li>
          <li>
            <strong>Avoir bonus&nbsp;:</strong> il n&rsquo;est jamais remboursable ni échangeable
            contre des espèces.
          </li>
          <li>
            <strong>Si nous fermons&nbsp;:</strong> si WSLATL cesse définitivement de proposer
            des services, nous vous donnerons un préavis raisonnable pour que vous puissiez
            d&rsquo;abord utiliser votre avoir. L&rsquo;avoir que vous n&rsquo;aurez pas utilisé
            d&rsquo;ici là n&rsquo;est pas remboursé, sauf si la loi en dispose autrement.
          </li>
          <li>
            <strong>Si vous avez plusieurs packs&nbsp;:</strong> nous examinons chaque pack
            séparément. L&rsquo;utilisation d&rsquo;un pack plus ancien n&rsquo;a pas
            d&rsquo;effet sur un pack plus récent que vous n&rsquo;avez pas utilisé.
          </li>
        </ul>
        <p>
          Lorsque nous remboursons un pack, nous retirons de votre compte son avoir et son rôle
          Discord. Vous gardez le rôle si vous avez encore un autre pack qui le comprend.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Ni espèces ni transfert">
        <p>
          L&rsquo;avoir n&rsquo;a aucune valeur en espèces. Vous ne pouvez ni le retirer ni
          le transférer vers un autre compte et, sauf remboursement au titre de la section 6, vous ne
          pouvez pas l&rsquo;échanger contre de l&rsquo;argent.
        </p>
      </LegalSection>

      <LegalSection number="8" title="Rôles et avantages Discord">
        <p>
          Les rôles et les avantages sont notre façon de vous remercier. Ils ne constituent pas un
          service garanti, et nous pouvons les modifier au fil du temps.
        </p>
        <p>Nous pouvons retirer votre rôle si vous&nbsp;:</p>
        <ul>
          <li>Obtenez le remboursement de votre pack et n&rsquo;avez aucun autre pack qui comprend ce rôle</li>
          <li>Déposez un chargeback sur un pack et n&rsquo;avez aucun autre pack qui comprend ce rôle</li>
          <li>Enfreignez les règles de notre Discord ou nos Conditions de service</li>
        </ul>
        <p>
          <strong>Accès anticipé</strong> signifie que vous pouvez obtenir de nouvelles offres avant
          le public, lorsque nous choisissons de le proposer. Ce n&rsquo;est pas la promesse
          d&rsquo;un produit ou d&rsquo;une date en particulier.
        </p>
      </LegalSection>

      <LegalSection number="9" title="Chargebacks">
        <p>
          En cas de problème avec votre achat, contactez-nous d&rsquo;abord. Si vous déposez
          plutôt un chargeback, nous retirerons l&rsquo;avoir de ce pack et les rôles
          qu&rsquo;aucun autre de vos packs ne comprend, et nous pourrons suspendre votre
          compte. Si vous avez déjà dépensé une partie de l&rsquo;avoir de ce pack, le montant
          dépensé devient un montant dû sur votre compte.
        </p>
      </LegalSection>

      <LegalSection number="10" title="Modifications des présentes conditions">
        <p>
          Nous pouvons mettre à jour les présentes conditions, mais une modification ne réduira
          jamais l&rsquo;avoir que vous avez déjà acheté. Les conditions en vigueur au moment de
          l&rsquo;achat de votre pack sont celles qui s&rsquo;appliquent à ce pack.
        </p>
      </LegalSection>

      <LegalSection number="11" title="Nos autres politiques">
        <p>
          Les présentes conditions s&rsquo;ajoutent à nos{' '}
          <Link href={siteConfig.paths.terms}>Conditions de service</Link>{' '}
          et à notre{' '}
          <Link href={siteConfig.paths.privacy}>Politique de confidentialité</Link>. Notre{' '}
          <Link href={siteConfig.paths.refund}>Politique de remboursement</Link>{' '}
          et nos{' '}
          <Link href={siteConfig.paths.accountCredit}>Conditions de l&rsquo;avoir de compte</Link>{' '}
          traitent aussi des remboursements et de l&rsquo;avoir en général. En cas de conflit entre
          l&rsquo;une d&rsquo;elles et les présentes conditions, ce sont les présentes conditions qui
          s&rsquo;appliquent aux Supporter Packs.
        </p>
      </LegalSection>

      <LegalSection number="12" title="Contact">
        <p>
          Pour toute question sur les Supporter Packs, ouvrez un ticket dans notre portail de
          facturation à l&rsquo;adresse <ShortLink name="billing" />, ou contactez-nous ici&nbsp;:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
