import { Link } from '@/components/legal/doc-link'
import { LegalSection } from '@/components/layout/legal-layout'
import { siteConfig } from '@/config/site'
import { Callout, CompanyContact } from '@/components/legal/blocks'
import { ShortLink } from '@/components/ui/short-link'

export default function SupporterTermsContent() {
  return (
    <>
      <LegalSection number="1" title="O Que É um Supporter Pack">
        <p>
          Um Supporter Pack é crédito pré-pago para serviços da WSLATL, com algumas vantagens no
          nosso Discord. Comprar um é comprar hospedagem futura e nada mais. Os packs são vendidos
          pela WSLATL LLC, uma sociedade de responsabilidade limitada do Missouri
          (&ldquo;WSLATL&rdquo;, &ldquo;nós&rdquo;, &ldquo;nosso&rdquo; ou &ldquo;nos&rdquo;), pelo
          nosso portal de faturamento em <ShortLink name="billing" />.
        </p>
        <p>Há três packs:</p>
        <ul>
          <li>
            <strong>Supporter, $25:</strong> $25 de crédito na conta e um cargo Supporter no nosso
            Discord
          </li>
          <li>
            <strong>Backer, $50:</strong> $55 de crédito na conta, um cargo Backer no nosso Discord e
            acesso antecipado a novos planos
          </li>
          <li>
            <strong>Champion, $100:</strong> $115 de crédito na conta, todas as vantagens acima e um
            voto nas enquetes sobre recursos no nosso Discord
          </li>
        </ul>
        <p>
          Nestes termos, <strong>crédito pago</strong> é a parte do crédito igual ao preço que você
          pagou. <strong>Crédito bônus</strong> é o que vem além disso: $5 com o Backer e $15 com o
          Champion. O pack Supporter não tem crédito bônus.
        </p>
      </LegalSection>

      <LegalSection number="2" title="Nem Doação, Nem Investimento">
        <Callout tone="caution" title="Você está comprando crédito de hospedagem">
          Um Supporter Pack não é uma doação beneficente e não é dedutível de impostos. Não é um
          investimento nem um valor mobiliário.
        </Callout>
        <p>Comprar um pack não dá a você:</p>
        <ul>
          <li>Nenhuma participação na propriedade da WSLATL LLC</li>
          <li>Nenhuma parte dos nossos lucros ou da nossa receita</li>
          <li>Nenhum direito de voto na empresa</li>
          <li>Nenhum tipo de retorno financeiro</li>
          <li>Nenhum direito de dirigir o negócio</li>
        </ul>
        <p>
          Os votos nas enquetes sobre recursos são apenas opiniões. Eles nos ajudam a saber o que
          você quer, mas não nos obrigam a nada.
        </p>
      </LegalSection>

      <LegalSection number="3" title="Quem Pode Comprar">
        <ul>
          <li>
            <strong>Somente clientes aprovados.</strong> Você precisa ter uma conta WSLATL aprovada
            antes de poder comprar um pack.
          </li>
          <li>
            <strong>Quantos você quiser.</strong> Não há limite de packs por pessoa. Cada um
            adiciona o crédito que inclui.
          </li>
          <li>
            <strong>Cargos e vantagens contam uma vez só.</strong> Um segundo pack do mesmo tipo
            adiciona apenas crédito. Ele não dá outro cargo, outro voto nem qualquer outra
            vantagem extra.
          </li>
          <li>
            <strong>Os packs não se somam para chegar a um superior.</strong> Dois packs
            Supporter não fazem de você um Backer. Para ter o cargo e as vantagens de Backer ou
            Champion, compre esse pack.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="4" title="Como Usar o Crédito">
        <p>
          Nós adicionamos o crédito à sua conta no nosso portal de faturamento. Você pode usá-lo{' '}
          <strong>somente em serviços de servidores de jogos e VPS</strong>. Você não pode usá-lo
          para:
        </p>
        <ul>
          <li>Trabalhos de design ou desenvolvimento web</li>
          <li>Registros de domínio</li>
          <li>Taxas de terceiros</li>
        </ul>
        <p>
          Nos serviços que ele cobre, o crédito é aplicado às suas faturas como qualquer outro
          crédito na conta. Se você tiver vários packs, o mais antigo é usado primeiro. Dentro
          de cada pack, o crédito pago é gasto primeiro e o crédito bônus por último. Se a sua
          conta paga faturas com crédito automaticamente, um pack novo pode ser usado na hora em
          uma fatura em aberto, e então deixa de contar como não utilizado para reembolso.
        </p>
      </LegalSection>

      <LegalSection number="5" title="Validade">
        <p>
          O seu crédito não expira enquanto a sua conta estiver ativa e em situação regular.
        </p>
        <p>
          <strong>Se você mesmo encerrar a sua conta:</strong> você tem 14 dias a partir do dia
          em que aprovamos o encerramento para pedir que a reabramos. Se reabrirmos, o crédito não utilizado volta com
          ela. Passados esses 14 dias, você perde o crédito não utilizado, exceto quando a lei exigir o
          contrário. Se não pretende voltar, use o seu crédito antes de encerrar a conta.
        </p>
        <p>
          Se a sua conta for encerrada por violar os nossos{' '}
          <Link href={siteConfig.paths.terms}>Termos de Serviço</Link>, você perde o crédito não
          utilizado, exceto quando a lei exigir o contrário.
        </p>
      </LegalSection>

      <LegalSection number="6" title="Reembolsos">
        <ul>
          <li>
            <strong>Em até 14 dias, crédito não utilizado:</strong> se você não usou nenhuma parte do
            crédito, pode receber o reembolso total do preço pago. Peça em até 14 dias após a
            compra do pack.
          </li>
          <li>
            <strong>Após 14 dias, ou depois de usar qualquer parte do crédito:</strong> o pack não é
            reembolsável.
          </li>
          <li>
            <strong>Crédito bônus:</strong> nunca é reembolsável e nunca pode ser trocado por
            dinheiro.
          </li>
          <li>
            <strong>Se encerrarmos as atividades:</strong> se a WSLATL deixar de oferecer
            serviços permanentemente, avisaremos com antecedência razoável para que você possa
            usar o seu crédito antes. O crédito que você não tiver usado até lá não é
            reembolsado, exceto quando a lei exigir o contrário.
          </li>
          <li>
            <strong>Se você tiver vários packs:</strong> analisamos cada pack separadamente.
            Usar um pack mais antigo não afeta um mais novo que você não usou.
          </li>
        </ul>
        <p>
          Quando reembolsamos um pack, removemos da sua conta o crédito e o cargo do Discord
          correspondentes. Você mantém o cargo se ainda tiver outro pack que o inclua.
        </p>
      </LegalSection>

      <LegalSection number="7" title="Não É Dinheiro, Não É Transferível">
        <p>
          O crédito não tem valor em dinheiro. Você não pode sacá-lo nem transferi-lo para outra
          conta e, salvo um reembolso conforme a Seção 6, não pode trocá-lo por dinheiro.
        </p>
      </LegalSection>

      <LegalSection number="8" title="Cargos e Vantagens no Discord">
        <p>
          Os cargos e as vantagens são a nossa forma de agradecer. Eles não são um serviço garantido,
          e podemos alterá-los com o tempo.
        </p>
        <p>Podemos remover o seu cargo se você:</p>
        <ul>
          <li>Receber um reembolso do seu pack e não tiver outro pack que inclua o cargo</li>
          <li>Abrir um chargeback de um pack e não tiver outro pack que inclua o cargo</li>
          <li>Violar as regras do nosso Discord ou os nossos Termos de Serviço</li>
        </ul>
        <p>
          <strong>Acesso antecipado</strong> significa que você pode obter novos planos antes do
          público, quando decidirmos oferecer isso. Não é uma promessa de nenhum produto ou data
          específicos.
        </p>
      </LegalSection>

      <LegalSection number="9" title="Chargebacks">
        <p>
          Se houver algo errado com a sua compra, fale conosco primeiro. Se, em vez disso, você
          abrir um chargeback, removeremos o crédito desse pack e os cargos que nenhum outro
          pack seu inclua, e poderemos suspender a sua conta. Se você já tiver gastado parte do
          crédito desse pack, o valor gasto passa a ser um valor devido na sua conta.
        </p>
      </LegalSection>

      <LegalSection number="10" title="Alterações a Estes Termos">
        <p>
          Podemos atualizar estes termos, mas uma alteração nunca reduzirá o crédito que você já
          comprou. Os termos em vigor quando você comprou o seu pack são os que se aplicam a esse
          pack.
        </p>
      </LegalSection>

      <LegalSection number="11" title="Nossas Outras Políticas">
        <p>
          Estes termos se somam aos nossos{' '}
          <Link href={siteConfig.paths.terms}>Termos de Serviço</Link>{' '}
          e à nossa{' '}
          <Link href={siteConfig.paths.privacy}>Política de Privacidade</Link>. A nossa{' '}
          <Link href={siteConfig.paths.refund}>Política de Reembolso</Link>{' '}
          e os nossos{' '}
          <Link href={siteConfig.paths.accountCredit}>Termos de Crédito na Conta</Link>{' '}
          também tratam de reembolsos e crédito em geral. Se algum deles entrar em conflito com estes
          termos, estes termos se aplicam aos Supporter Packs.
        </p>
      </LegalSection>

      <LegalSection number="12" title="Contato">
        <p>
          Para tirar dúvidas sobre os Supporter Packs, abra um ticket no nosso portal de faturamento
          em <ShortLink name="billing" /> ou fale conosco aqui:
        </p>
        <CompanyContact />
      </LegalSection>
    </>
  )
}
