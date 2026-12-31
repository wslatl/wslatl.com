import { Link } from '@/components/legal/doc-link'
import { LegalSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact } from '@/components/legal/blocks'
import { ShortLink } from '@/components/ui/short-link'

export default function SupporterTermsContent() {
  return (
    <>
      <LegalSection number="1" title="What a Supporter Pack Is">
        <p>
          A Supporter Pack is prepaid credit for WSLATL services, plus some perks in our Discord.
          Buying one is a purchase of future hosting and nothing else. Packs are sold by WSLATL
          LLC, a Missouri limited liability company (&ldquo;WSLATL,&rdquo; &ldquo;we,&rdquo;
          &ldquo;our,&rdquo; or &ldquo;us&rdquo;), through our billing portal at{' '}
          <ShortLink name="billing" />.
        </p>
        <p>There are three packs:</p>
        <ul>
          <li>
            <strong>Supporter, $25:</strong> $25 of account credit and a Supporter role in our
            Discord
          </li>
          <li>
            <strong>Backer, $50:</strong> $55 of account credit, a Backer role in our Discord, and
            early access to new plans
          </li>
          <li>
            <strong>Champion, $100:</strong> $115 of account credit, all the perks above, and a vote
            in feature polls in our Discord
          </li>
        </ul>
        <p>
          In these terms, <strong>paid credit</strong> is the part of the credit that equals the
          price you paid. <strong>Bonus credit</strong> is the extra on top: $5 with Backer and $15
          with Champion. The Supporter pack has no bonus credit.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Not a Donation, Not an Investment">
        <Callout tone="caution" title="You are buying hosting credit">
          A Supporter Pack is not a charitable donation and is not tax-deductible. It is not an
          investment and it is not a security.
        </Callout>
        <p>Buying a pack does not give you:</p>
        <ul>
          <li>Any ownership of WSLATL LLC</li>
          <li>Any share of our profits or revenue</li>
          <li>Any voting rights in the company</li>
          <li>A financial return of any kind</li>
          <li>Any right to direct the business</li>
        </ul>
        <p>
          Votes in feature polls are feedback only. They help us hear what you want, but they do not
          bind us to anything.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Who Can Buy">
        <ul>
          <li>
            <strong>Approved customers only.</strong> You need an approved WSLATL account before you
            can buy a pack.
          </li>
          <li>
            <strong>As many as you like.</strong> There is no limit on how many packs you can
            buy. Each one adds the credit it comes with.
          </li>
          <li>
            <strong>Roles and perks count once.</strong> A second pack of the same kind adds
            credit only. It does not give you another role, another vote, or any other extra
            perk.
          </li>
          <li>
            <strong>Packs do not add up to a higher one.</strong> Two Supporter packs do not
            make you a Backer. To get the role and perks of Backer or Champion, buy that pack.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="4" title="Using the Credit">
        <p>
          We add the credit to your account in our billing portal. You can use it on{' '}
          <strong>game server and VPS services only</strong>. You cannot use it for:
        </p>
        <ul>
          <li>Web design or development work</li>
          <li>Domain registrations</li>
          <li>Third-party fees</li>
        </ul>
        <p>
          On the services it covers, the credit is applied to your invoices like any other
          account credit. If you have several packs, the oldest one is used up first. Within a
          pack, your paid credit is spent first and your bonus credit last. If your account pays
          invoices from credit automatically, a new pack can be used on an open invoice right
          away, and it then no longer counts as unused for a refund.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Expiry">
        <p>
          Your credit does not expire as long as your account stays active and in good standing.
        </p>
        <p>
          <strong>If you close your account yourself:</strong> you have 14 days from the day we
          approve the closure to ask us to reopen it. If we do, your unused credit comes back with it. After those
          14 days you lose the unused credit, except where the law requires otherwise. Use your credit
          before you close your account if you do not plan to come back.
        </p>
        <p>
          If your account is closed for breaking our{' '}
          <Link href={siteConfig.paths.terms}>Terms of Service</Link>, you lose any unused credit,
          except where the law requires otherwise.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Refunds">
        <ul>
          <li>
            <strong>Within 14 days, credit unused:</strong> if you have not used any of the credit,
            you can get a full refund of the price you paid. Ask us within 14 days of buying the
            pack.
          </li>
          <li>
            <strong>After 14 days, or once any credit is used:</strong> the pack is non-refundable.
          </li>
          <li>
            <strong>Bonus credit:</strong> it is never refundable and can never be exchanged for
            cash.
          </li>
          <li>
            <strong>If we close down:</strong> if WSLATL permanently stops offering services, we
            will give you reasonable notice so you can use your credit first. Credit you have
            not used by then is not refunded, except where the law requires otherwise.
          </li>
          <li>
            <strong>If you have several packs:</strong> we look at each pack on its own. Using
            an older pack does not affect a newer one you have not used.
          </li>
        </ul>
        <p>
          When we refund a pack, we remove its credit and its Discord role from your account.
          You keep the role if you still have another pack that includes it.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Not Cash, Not Transferable">
        <p>
          The credit has no cash value. You cannot withdraw it or transfer it to another account, and
          apart from a refund under Section 6 you cannot exchange it for money.
        </p>
      </LegalSection>

      <LegalSection number="8" title="Discord Roles & Perks">
        <p>
          Roles and perks are our way of saying thank you. They are not a guaranteed service, and we
          may change them over time.
        </p>
        <p>We can remove your role if you:</p>
        <ul>
          <li>Get a refund for your pack and have no other pack that includes the role</li>
          <li>File a chargeback on a pack and have no other pack that includes the role</li>
          <li>Break our Discord rules or our Terms of Service</li>
        </ul>
        <p>
          <strong>Early access</strong> means you can get new plans before the public, when we
          choose to offer that. It is not a promise of any specific product or date.
        </p>
      </LegalSection>

      <LegalSection number="9" title="Chargebacks">
        <p>
          If something is wrong with your purchase, contact us first. If you file a chargeback
          instead, we will remove that pack&rsquo;s credit and any role that no other pack of
          yours includes, and we may suspend your account. If you have already spent some of
          that pack&rsquo;s credit, what you spent becomes an amount due on your account.
        </p>
      </LegalSection>

      <LegalSection number="10" title="Changes to These Terms">
        <p>
          We can update these terms, but a change will never reduce credit you have already bought.
          The terms in effect when you bought your pack are the ones that apply to that pack.
        </p>
      </LegalSection>

      <LegalSection number="11" title="Our Other Policies">
        <p>
          These terms add to our{' '}
          <Link href={siteConfig.paths.terms}>Terms of Service</Link>{' '}
          and{' '}
          <Link href={siteConfig.paths.privacy}>Privacy Policy</Link>. Our{' '}
          <Link href={siteConfig.paths.refund}>Refund Policy</Link>{' '}
          and{' '}
          <Link href={siteConfig.paths.accountCredit}>Account Credit Terms</Link>{' '}
          also cover refunds and credit in general. If any of them conflicts with these terms, these
          terms apply to Supporter Packs.
        </p>
      </LegalSection>

      <LegalSection number="12" title="Contact">
        <p>
          To ask a question about Supporter Packs, open a ticket in our billing portal at{' '}
          <ShortLink name="billing" />, or contact us here:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
