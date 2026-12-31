import { Link } from '@/components/legal/doc-link'
import { LegalSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact } from '@/components/legal/blocks'
import { ShortLink } from '@/components/ui/short-link'

export default function SupporterTermsContent() {
  return (
    <>
      <LegalSection number="1" title="Was ein Supporter Pack ist">
        <p>
          Ein Supporter Pack ist im Voraus bezahltes Guthaben für WSLATL Services, dazu kommen einige
          Vorteile auf unserem Discord. Mit dem Kauf erwerben Sie zukünftiges Hosting und sonst
          nichts. Verkauft werden die Packs von WSLATL LLC, einer Gesellschaft mit beschränkter
          Haftung aus Missouri (&bdquo;WSLATL&ldquo;, &bdquo;wir&ldquo;, &bdquo;unser&ldquo; oder
          &bdquo;uns&ldquo;), über unser Abrechnungsportal unter{' '}
          <ShortLink name="billing" />.
        </p>
        <p>Es gibt drei Packs:</p>
        <ul>
          <li>
            <strong>Supporter, $25:</strong> $25 Guthaben und eine Supporter-Rolle auf unserem
            Discord
          </li>
          <li>
            <strong>Backer, $50:</strong> $55 Guthaben, eine Backer-Rolle auf unserem Discord und
            früher Zugang zu neuen Tarifen
          </li>
          <li>
            <strong>Champion, $100:</strong> $115 Guthaben, alle oben genannten Vorteile und eine
            Stimme bei Umfragen zu Funktionen auf unserem Discord
          </li>
        </ul>
        <p>
          In diesen Bedingungen ist <strong>bezahltes Guthaben</strong> der Teil des Guthabens, der
          dem von Ihnen bezahlten Preis entspricht. <strong>Bonusguthaben</strong> ist das, was
          darüber hinausgeht: $5 bei Backer und $15 bei Champion. Das Supporter-Pack enthält kein
          Bonusguthaben.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Keine Spende, keine Geldanlage">
        <Callout tone="caution" title="Sie kaufen Hosting-Guthaben">
          Ein Supporter Pack ist keine gemeinnützige Spende und nicht steuerlich absetzbar. Es ist
          keine Geldanlage und kein Wertpapier.
        </Callout>
        <p>Mit dem Kauf eines Packs erhalten Sie nicht:</p>
        <ul>
          <li>Eigentum an WSLATL LLC</li>
          <li>Einen Anteil an unseren Gewinnen oder Umsätzen</li>
          <li>Stimmrechte im Unternehmen</li>
          <li>Eine finanzielle Rendite irgendeiner Art</li>
          <li>Ein Recht, das Unternehmen zu lenken</li>
        </ul>
        <p>
          Stimmen bei Umfragen zu Funktionen sind reines Feedback. Sie zeigen uns, was Sie sich
          wünschen, verpflichten uns aber zu nichts.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Wer kaufen kann">
        <ul>
          <li>
            <strong>Nur freigegebene Kunden.</strong> Sie brauchen ein freigegebenes WSLATL Konto,
            bevor Sie ein Pack kaufen können.
          </li>
          <li>
            <strong>So viele Sie möchten.</strong> Die Zahl der Packs, die Sie kaufen können,
            ist nicht begrenzt. Jedes Pack fügt das Guthaben hinzu, das es enthält.
          </li>
          <li>
            <strong>Rollen und Vorteile zählen einmal.</strong> Ein zweites Pack derselben Art
            fügt nur Guthaben hinzu. Es bringt keine weitere Rolle, keine weitere Stimme und
            keinen anderen zusätzlichen Vorteil.
          </li>
          <li>
            <strong>Packs ergeben zusammen kein höheres Pack.</strong> Zwei Supporter-Packs
            machen Sie nicht zum Backer. Für die Rolle und die Vorteile von Backer oder Champion
            kaufen Sie das jeweilige Pack.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="4" title="Verwendung des Guthabens">
        <p>
          Wir fügen das Guthaben Ihrem Konto in unserem Abrechnungsportal hinzu. Sie können es{' '}
          <strong>nur für Gameserver- und VPS-Services</strong>{' '}
          verwenden. Nicht verwenden können Sie es für:
        </p>
        <ul>
          <li>Webdesign oder Webentwicklung</li>
          <li>Domainregistrierungen</li>
          <li>Gebühren Dritter</li>
        </ul>
        <p>
          Bei den Services, für die es gilt, wird das Guthaben wie jedes andere Guthaben auf
          Ihre Rechnungen angerechnet. Haben Sie mehrere Packs, wird das älteste zuerst
          verbraucht. Innerhalb eines Packs wird zuerst Ihr bezahltes Guthaben verbraucht,
          zuletzt das Bonusguthaben. Wenn Ihr Konto Rechnungen automatisch mit Guthaben bezahlt,
          kann ein neues Pack sofort für eine offene Rechnung genutzt werden und gilt dann für
          eine Erstattung nicht mehr als ungenutzt.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Verfall">
        <p>
          Ihr Guthaben verfällt nicht, solange Ihr Konto aktiv und in einwandfreiem Status ist.
        </p>
        <p>
          <strong>Wenn Sie Ihr Konto selbst schließen:</strong> Sie haben ab dem Tag, an dem
          wir die Schließung genehmigen, 14 Tage Zeit, uns um die Wiedereröffnung zu bitten. Eröffnen wir es wieder, erhalten Sie Ihr
          nicht genutztes Guthaben zurück. Nach diesen 14 Tagen verlieren Sie das nicht genutzte
          Guthaben, soweit das Gesetz nichts anderes verlangt. Wenn Sie nicht zurückkommen möchten,
          nutzen Sie Ihr Guthaben, bevor Sie Ihr Konto schließen.
        </p>
        <p>
          Wird Ihr Konto wegen eines Verstoßes gegen unsere{' '}
          <Link href={siteConfig.paths.terms}>Nutzungsbedingungen</Link>{' '}
          geschlossen, verlieren Sie nicht genutztes Guthaben, soweit das Gesetz nichts anderes
          verlangt.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Erstattungen">
        <ul>
          <li>
            <strong>Innerhalb von 14 Tagen, Guthaben ungenutzt:</strong> Haben Sie nichts von dem
            Guthaben genutzt, bekommen Sie den vollen bezahlten Preis erstattet. Fordern Sie die
            Erstattung innerhalb von 14 Tagen nach dem Kauf des Packs an.
          </li>
          <li>
            <strong>Nach 14 Tagen oder sobald Guthaben genutzt wurde:</strong> Das Pack ist nicht
            erstattungsfähig.
          </li>
          <li>
            <strong>Bonusguthaben:</strong> Es ist nie erstattungsfähig und nie in Bargeld
            auszahlbar.
          </li>
          <li>
            <strong>Falls wir schließen:</strong> Stellt WSLATL seine Services dauerhaft ein,
            kündigen wir das mit angemessener Frist an, damit Sie Ihr Guthaben vorher nutzen
            können. Bis dahin nicht genutztes Guthaben wird nicht erstattet, soweit das Gesetz
            nichts anderes verlangt.
          </li>
          <li>
            <strong>Wenn Sie mehrere Packs haben:</strong> Wir betrachten jedes Pack einzeln.
            Haben Sie ein älteres Pack genutzt, wirkt sich das nicht auf ein neueres aus, das
            Sie nicht genutzt haben.
          </li>
        </ul>
        <p>
          Wenn wir ein Pack erstatten, entfernen wir das zugehörige Guthaben und die zugehörige
          Discord-Rolle von Ihrem Konto. Sie behalten die Rolle, wenn Sie noch ein anderes Pack
          haben, das sie enthält.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Kein Bargeld, nicht übertragbar">
        <p>
          Das Guthaben hat keinen Bargeldwert. Sie können es nicht auszahlen lassen und nicht auf ein
          anderes Konto übertragen, und außer bei einer Erstattung nach Abschnitt 6 können Sie es
          nicht gegen Geld eintauschen.
        </p>
      </LegalSection>

      <LegalSection number="8" title="Discord-Rollen & Vorteile">
        <p>
          Rollen und Vorteile sind unser Dankeschön. Sie sind kein garantierter Service, und wir
          können sie im Laufe der Zeit ändern.
        </p>
        <p>Wir können Ihre Rolle entfernen, wenn Sie:</p>
        <ul>
          <li>eine Erstattung für Ihr Pack erhalten und kein anderes Pack haben, das die Rolle enthält</li>
          <li>für ein Pack einen Chargeback einleiten und kein anderes Pack haben, das die Rolle enthält</li>
          <li>gegen unsere Discord-Regeln oder unsere Nutzungsbedingungen verstoßen</li>
        </ul>
        <p>
          <strong>Früher Zugang</strong> bedeutet, dass Sie neue Tarife vor der Öffentlichkeit
          bekommen können, wenn wir das anbieten. Es ist kein Versprechen für ein bestimmtes Produkt
          oder Datum.
        </p>
      </LegalSection>

      <LegalSection number="9" title="Chargebacks">
        <p>
          Wenn mit Ihrem Kauf etwas nicht stimmt, wenden Sie sich zuerst an uns. Leiten Sie
          stattdessen einen Chargeback ein, entfernen wir das Guthaben dieses Packs und alle
          Rollen, die keines Ihrer anderen Packs enthält, und können Ihr Konto sperren. Haben
          Sie bereits einen Teil des Guthabens dieses Packs ausgegeben, wird der ausgegebene
          Betrag auf Ihrem Konto fällig.
        </p>
      </LegalSection>

      <LegalSection number="10" title="Änderungen dieser Bedingungen">
        <p>
          Wir können diese Bedingungen aktualisieren, aber eine Änderung verringert nie Guthaben, das
          Sie bereits gekauft haben. Für Ihr Pack gelten die Bedingungen, die beim Kauf in Kraft
          waren.
        </p>
      </LegalSection>

      <LegalSection number="11" title="Unsere anderen Richtlinien">
        <p>
          Diese Bedingungen ergänzen unsere{' '}
          <Link href={siteConfig.paths.terms}>Nutzungsbedingungen</Link>{' '}
          und unsere{' '}
          <Link href={siteConfig.paths.privacy}>Datenschutzerklärung</Link>. Auch unsere{' '}
          <Link href={siteConfig.paths.refund}>Erstattungsrichtlinie</Link>{' '}
          und unsere{' '}
          <Link href={siteConfig.paths.accountCredit}>Bedingungen für Guthaben</Link>{' '}
          regeln Erstattungen und Guthaben im Allgemeinen. Widerspricht eine davon diesen
          Bedingungen, gelten für Supporter Packs diese Bedingungen.
        </p>
      </LegalSection>

      <LegalSection number="12" title="Kontakt">
        <p>
          Bei Fragen zu Supporter Packs öffnen Sie ein Ticket in unserem Abrechnungsportal unter{' '}
          <ShortLink name="billing" /> oder wenden Sie sich hier an uns:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
