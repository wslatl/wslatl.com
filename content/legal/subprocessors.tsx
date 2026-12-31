import { Link } from '@/components/legal/doc-link'
import { LegalSection, LegalSubSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact, ScrollTable } from '@/components/legal/blocks'
import { Email } from '@/components/ui/email'

export default function SubprocessorsContent() {
  return (
    <>
      <LegalSection number="1" title="Overview & Scope">
        <p>
          This page lists the third parties that process personal data on behalf of WSLATL LLC
          (&ldquo;WSLATL,&rdquo; &ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) so that
          we can operate our website, billing portal, hosting panels, and support channels. It
          supports Section 4.1 of our{' '}
          <Link href={siteConfig.paths.privacy}>Privacy Policy</Link>,
          which describes these recipients only by category.
        </p>
        <p>
          A subprocessor is a company we engage that may handle personal data in the course of
          providing a service to us. Each one receives only the data needed for its function. We
          do not sell personal data and we do not share it for advertising.
        </p>
        <p>
          This list covers processing carried out by WSLATL. It does not cover services that you
          choose to install and run yourself on a server we host for you. For that data, see
          Section 5 below.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Subprocessors">
        <p>
          The following third parties may process personal data on our behalf. The
          &ldquo;Location&rdquo; column describes where the provider is established and, where
          relevant, the general footprint of the infrastructure it uses.
        </p>

        <ScrollTable label="Subprocessors">
          <table className="legal-table">
            <thead>
              <tr>
                <th scope="col">Subprocessor</th>
                <th scope="col">Purpose</th>
                <th scope="col">Data Categories</th>
                <th scope="col">Location</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-foreground">Stripe</td>
                <td>Card payment processing and billing in the client portal</td>
                <td>Name, email address, billing address, payment card details, transaction records, IP address</td>
                <td>United States, with global processing</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">PayPal</td>
                <td>Alternative payment processing in the client portal</td>
                <td>Name, email address, PayPal account identifiers, transaction records</td>
                <td>United States, with global processing</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Cloudflare (Turnstile)</td>
                <td>Bot and abuse protection on sign-up, login, and other public forms</td>
                <td>IP address, browser and device signals, challenge tokens</td>
                <td>United States, with a global edge network</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Cloudflare (CDN and DNS)</td>
                <td>Content delivery, DNS resolution, and denial-of-service protection for our public sites</td>
                <td>IP address, request metadata, HTTP headers, TLS connection data</td>
                <td>United States, with a global edge network</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Cloudflare (Web Analytics)</td>
                <td>Counting visits and measuring how quickly pages load on some of our websites</td>
                <td>IP address, page address, referring site, country, browser, operating system, device type, page load times</td>
                <td>United States, with a global edge network</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">WSLATL mail gateway (smtp.wslatl.com)</td>
                <td>Delivery of transactional email such as invoices, account notices, and password resets</td>
                <td>Name, email address, and the content of the messages we send you</td>
                <td>Operated by WSLATL on its own infrastructure</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Pterodactyl</td>
                <td>Game server control panel used to provision and manage game hosting</td>
                <td>Account identifiers, email address, server configuration, panel activity logs</td>
                <td>Open-source software operated by WSLATL on its own infrastructure</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">VirtFusion</td>
                <td>VPS control panel used to provision and manage virtual servers</td>
                <td>Account identifiers, email address, VPS configuration, IP allocations, panel activity logs</td>
                <td>Licensed software operated by WSLATL on its own infrastructure; vendor support access is possible during troubleshooting</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Datacenter partner(s)</td>
                <td>Physical hosting, rack space, power, and network transit for our servers</td>
                <td>Physical custody of the servers, and therefore of any data stored on them</td>
                <td>See note below</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">jsDelivr and cdnjs</td>
                <td>Delivery of common front-end libraries used by our panels</td>
                <td>IP address, user agent, and request metadata, sent by your browser when it loads an asset</td>
                <td>Public CDN networks with globally distributed edge nodes</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">Photon (OpenStreetMap data)</td>
                <td>Address autocomplete suggestions on sign-up and profile forms</td>
                <td>The partial address text you type into an address field</td>
                <td>Europe</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">AI provider (currently MiniMax)</td>
                <td>AI help: Ask Ava, the help chat in the client area, and the assistant and ticket reply drafting our staff use</td>
                <td>Your first name, your questions to Ask Ava and the account details it looks up for you; client records and ticket messages our staff work on with it (see Section 3.5)</td>
                <td>See Section 3.5</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">MaxMind</td>
                <td>Fraud screening of new orders</td>
                <td>IP address, billing country, email domain, hashed email address</td>
                <td>United States; may also process data in other countries</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">IPQualityScore</td>
                <td>Fraud and abuse screening of new orders and sign-ups</td>
                <td>IP address</td>
                <td>United States; does not publish where it processes data</td>
              </tr>
              <tr>
                <td className="font-medium text-foreground">StopForumSpam</td>
                <td>Spam and abuse screening of new sign-ups</td>
                <td>IP address, hashed email address</td>
                <td>Not confirmed (see Section 3.6)</td>
              </tr>
            </tbody>
          </table>
        </ScrollTable>

        {/*
          OWNER DECISION NEEDED: datacenter partner identity and location.

          The datacenter partner or partners could not be determined from the codebase, and this
          is the single most important entry on the page: the datacenter has physical custody of
          every server and therefore of all client data at rest.

          Fill in, for each facility actually in use:
            - the legal entity name of the operator
            - the city and country of the facility
            - whether any facility is outside the United States (this changes the transfer
              analysis in Section 4)

          A GDPR subprocessor list that omits the entity holding the hardware is not complete,
          and a client asking for a data processing agreement will ask for exactly this.
        */}
        <Callout tone="caution" title="Datacenter partner: to be published">
          The operator and location of the facilities housing our servers are being confirmed
          and will be named here. If you need this information before it is published, for
          example to complete your own vendor review, contact us at <Email name="support" />{' '}
          and we will provide it.
        </Callout>

        <p>
          We may add or replace a subprocessor as our infrastructure changes. When we do, we will
          update this page. Active clients who have asked to be notified of subprocessor changes
          will be told by email; you can opt in by writing to{' '}
          <Email name="support" />.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Notes on Specific Entries">

        <LegalSubSection title="3.1 Payment Processors">
          <p>
            Card details are entered directly into the payment processor and are handled by that
            processor. As stated in Section 2.2 of our Privacy Policy, we do not store your full
            card number or CVV. What we retain is the payment method type, the last four digits,
            and transaction identifiers.
          </p>
        </LegalSubSection>

        <LegalSubSection title="3.2 Address Autocomplete">
          <p>
            Address suggestions are requested by our own server rather than by your browser. Your
            IP address is therefore not exposed to the geocoding service; only the partial address
            text you have typed is sent. We do not send the rest of your form, your account
            identity, or your email address with the lookup.
          </p>
        </LegalSubSection>

        <LegalSubSection title="3.3 Public CDNs">
          <p>
            Where a page loads a front-end library from a public CDN, your browser makes a direct
            request to that CDN, which necessarily reveals your IP address and user agent to it.
            This is standard for CDN-delivered assets and is not something we transmit to them
            ourselves.
          </p>
        </LegalSubSection>

        <LegalSubSection title="3.4 Self-Operated Systems">
          <p>
            Our mail gateway, the Pterodactyl panel, and the VirtFusion panel run on
            infrastructure we control rather than as hosted third-party services. They are listed
            here for completeness because they process personal data, and because a software
            vendor may in some circumstances be given access during a support investigation. Where
            that happens, the access is limited to what is needed to resolve the issue.
          </p>
        </LegalSubSection>

        {/*
          The AI provider's processing location is not stated on purpose. Its published
          policies could not be read to confirm where API requests are processed, so no
          country is claimed. Once the region and the contracting entity are confirmed (from
          the base URL saved under Integrations > AI assistant in the billing panel, and from
          the provider account), fill in the Location cell and this note, and replace the
          AI provider paragraph in Section 4 here and in Privacy Policy Section 4.5.
        */}
        <LegalSubSection title="3.5 AI Provider">
          <p>
            Our AI features use one AI provider, currently MiniMax. We can change the provider,
            and if we do, we will update this page. Depending on the feature, the provider
            receives:
          </p>
          <ul>
            <li>
              <strong>Ask Ava, the help chat in the client area.</strong> Your first name, the
              questions you ask, and the details of your account that it looks up to answer
              them, such as your services, invoices, tickets, credit, and recent activity. It can
              read only what you could see in the client area yourself. It never changes anything
              on its own. When it offers to do something for you, such as opening a ticket,
              restarting a server, renewing a service, paying an invoice, adding credit,
              requesting an upgrade, or cancelling or keeping a service, nothing happens until you
              press the button on that card, and the client area checks the request again first.
            </li>
            <li>
              <strong>The staff assistant in our admin panel.</strong> What our staff ask it,
              including any screenshots they attach, and the records it looks up for them, such
              as client names, email addresses, services, invoices, and tickets. It can also
              prepare changes to records, and a member of our team approves each change before
              it is made.
            </li>
            <li>
              <strong>Ticket reply drafting for staff.</strong> The ticket&rsquo;s subject,
              department, status, and messages, the client&rsquo;s first name, and the
              client&rsquo;s billing details: their services with prices, billing cycles,
              renewal dates, any scheduled changes, and any price change notice we sent, their
              recent invoices, and their account credit balance. When staff ask it to improve
              their own text, that text is sent as written, and when they improve an internal
              note, the ticket&rsquo;s internal notes are included too. Email addresses, phone
              numbers, and IP addresses we can recognize in the ticket messages are masked first.
            </li>
          </ul>
          <p>
            Our look-ups never send the provider your password or payment card details, but
            anything you type into Ask Ava or a ticket can reach it, so please never type them
            there. Before a ticket message reaches the provider, we blank out any password or key
            in it that we can recognize. The AI never answers a ticket by itself: a member of our
            team approves every reply it writes before it is sent.
          </p>
          <p>
            The provider processes this data to produce each answer, under its own terms. We
            have not yet confirmed where it processes requests, so no location is listed above.
            If you need this for your own vendor review, contact us at{' '}
            <Email name="support" />{' '}
            and we will work through it with you.
          </p>
        </LegalSubSection>

        <LegalSubSection title="3.6 Fraud and Abuse Checks">
          <p>
            We only look things up with MaxMind, IPQualityScore, and StopForumSpam. We never
            report anything about you to them. Section 4.6 of our Privacy Policy explains what
            each one receives and how we use the answer.
          </p>
          <p>
            MaxMind and IPQualityScore receive this data under their data protection terms. We
            do not have such a contract with StopForumSpam, and we have not confirmed where it
            processes data or how long it keeps what we send.
          </p>
        </LegalSubSection>
      </LegalSection>

      <LegalSection number="4" title="International Transfers">
        <p>
          WSLATL LLC is established in the State of Missouri, United States, and our services are
          operated from the United States. If you are located in the European Economic Area, the
          United Kingdom, or Switzerland, using our services involves transferring your personal
          data to the United States and, where a subprocessor operates a global network, to other
          countries.
        </p>
        <p>
          The United States has not been the subject of a general adequacy decision covering all
          recipients. Where we transfer personal data out of the EEA or the UK, we rely on the
          following:
        </p>
        <ul>
          <li>
            <strong>Necessity for the contract.</strong> For
            most transfers, the transfer is necessary to perform the contract you have asked us to
            perform. You cannot be given a server in our facility without your data reaching our
            facility.
          </li>
          <li>
            <strong>Standard Contractual Clauses.</strong>{' '}
            Where a subprocessor offers them, we rely on the European Commission&rsquo;s Standard
            Contractual Clauses, and on the UK International Data Transfer Addendum for UK
            transfers. Several of the providers listed above incorporate these clauses into their
            standard data processing terms.
          </li>
          <li>
            <strong>Provider-level frameworks.</strong> Some
            of the providers listed above maintain their own certifications or transfer mechanisms
            covering the data they receive. Those mechanisms are the provider&rsquo;s, not ours,
            and you should consult the provider&rsquo;s own privacy documentation for detail.
          </li>
        </ul>
        <p>
          This does not cover our AI provider yet. We have not confirmed where it processes
          requests or which transfer mechanism applies to it, so data it receives may be
          processed in a country other than the United States. See Section 3.5.
        </p>
        <p>
          It does not cover StopForumSpam either: we have not confirmed where it processes data.
          See Section 3.6.
        </p>

        {/*
          OWNER DECISION NEEDED: EEA/UK compliance posture.

          Two items on this page state a position about WSLATL itself rather than about a vendor,
          and both need to be confirmed before publication:

            1. EU-US Data Privacy Framework. The paragraph below states that WSLATL does not
               maintain its own DPF certification. Confirm this is correct. If a certification
               has been obtained, replace the paragraph with the certification detail. Do not
               leave a claim of certification on the page that is not backed by an active
               listing.

            2. Article 27 representative. A controller or processor established outside the EEA
               that offers services to data subjects in the EEA is generally required by GDPR
               Article 27 to designate a representative in the Union, and by UK GDPR Article 27
               to designate one in the UK, unless an exemption applies. WSLATL has no such
               representative listed anywhere in these documents. Counsel should determine
               whether an exemption applies given the volume and nature of EEA/UK clients, and
               if not, a representative must be appointed and named on this page and in the
               Privacy Policy.
        */}
        <p>
          WSLATL does not currently maintain its own certification under the EU-US Data Privacy
          Framework. We do not claim adequacy on that basis.
        </p>
        <p>
          If you require a data processing agreement, a copy of the Standard Contractual Clauses
          as we apply them, or a transfer impact assessment for your own compliance file, contact
          us at{' '}
          <Email name="support" />{' '}
          and we will work through it with you.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Data You Put on Your Own Servers">
        <p>
          There is an important distinction between the two kinds of data involved in hosting.
        </p>
        <ul>
          <li>
            <strong>Your account data.</strong> The
            information you give us to open and run your account, such as your name, email
            address, billing address, and invoice history. WSLATL is the controller of this data
            and the subprocessors listed above are engaged by us.
          </li>
          <li>
            <strong>Data on your services.</strong> Whatever
            you or your users store on a server we host for you, including databases, game server
            data, uploaded files, and application logs. You decide what is collected and why.
            WSLATL is a processor of that data, not the controller, and this subprocessor list is
            not a list of your subprocessors.
          </li>
        </ul>
        <p>
          If you are hosting other people&rsquo;s personal data on a WSLATL service, the
          obligations of a controller under the GDPR or other applicable law fall on you. That
          includes having a lawful basis, providing notice to your own users, and maintaining your
          own record of processing. See Section 12 of our{' '}
          <Link href={siteConfig.paths.terms}>Terms of Service</Link>{' '}
          for the related indemnity.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Changes to This List">
        <p>
          We will keep this page current as our infrastructure changes. When a subprocessor is
          added or replaced, we will update the effective date at the top of this page and post
          the updated list at{' '}
          <Link href={siteConfig.paths.subprocessors}>
            {siteConfig.siteUrl}{siteConfig.paths.subprocessors}
          </Link>.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Contact">
        <p>
          Questions about this list, requests for a data processing agreement, and privacy
          requests generally should be directed to:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
