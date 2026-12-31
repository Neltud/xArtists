/** Research-only cultural contribution policy. No awards or transaction execution. */
export const ARTX_CONTRIBUTION_KINDS = ['artwork','exhibition','education','translation','accessibility','curation'] as const
export type ArtxContributionKind = typeof ARTX_CONTRIBUTION_KINDS[number]

export const ARTX_CONTRIBUTION_POLICY = Object.freeze({
  status: 'draft',
  automatedRewards: false,
  casinoEligible: false,
  evidenceRequired: ['contribution-reference','rights-or-permission','independent-review','duplicate-check','dao-budget-decision'] as const,
  categories: [
    { id: 'artwork', title: 'Création originale', evidence: 'Œuvre publiée, provenance et droits vérifiés' },
    { id: 'exhibition', title: 'Exposition', evidence: 'Exposition livrée et attestation du commissaire' },
    { id: 'education', title: 'Médiation culturelle', evidence: 'Ressource pédagogique livrée et revue' },
    { id: 'translation', title: 'Traduction', evidence: 'Livrable accepté et revue linguistique' },
    { id: 'accessibility', title: 'Accessibilité', evidence: 'Amélioration vérifiée et test documenté' },
    { id: 'curation', title: 'Curation', evidence: 'Sélection documentée avec sources et autorisations' },
  ] as const,
} as const)

/** Categories alone never establish eligibility. The result is a routing hint, not an award. */
export function artxContributionReviewRoute(kind: unknown): 'manual-review' | 'excluded' {
  return typeof kind === 'string' && (ARTX_CONTRIBUTION_KINDS as readonly string[]).includes(kind)
    ? 'manual-review'
    : 'excluded'
}
