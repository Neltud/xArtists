// Catalogue reference for issue 756. Not a quote, a fill, or a mint.
export const VENDING_REFERENCE_ATOMIC = '2500000000000000000'
export const VENDING_REFERENCE_LABEL = '2,50 EGLD'

export function assessVendingPaper() {
  return Object.freeze({
    schema_version: 1,
    issue: 756,
    reference_label: VENDING_REFERENCE_LABEL,
    reference_atomic: VENDING_REFERENCE_ATOMIC,
    decimals: 18,
    asset: 'EGLD',
    executable: false,
    mint_live_authorized: false,
    egld_settlement: 'CLOSED',
    esdt_settlement: 'CLOSED',
    card_onramp: 'CLOSED',
    signature_authorized: false,
    payment_authorized: false,
    quote_present: false,
    usable_as_fill: false,
    network_io: false,
  })
}

export function vendingCopy() {
  const paper = assessVendingPaper()
  return [
    'Référence catalogue : ' + paper.reference_label + ' par NFT.',
    paper.reference_atomic + ' unités atomiques · 18 décimales.',
    'Règlement EGLD : fermé.',
    'Règlement ESDT, dont USDC vérifié : fermé. USDC n’est pas traité comme un dollar.',
    'Carte et on-ramp : fermés. Aucune donnée carte n’est demandée.',
    'Mint live : désactivé.',
    'Ce n’est pas une cotation, ni un prix exécutable, ni un paiement.',
  ]
}
