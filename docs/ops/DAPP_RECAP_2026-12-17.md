# Récapitulatif dApp — 17 décembre 2026

## Ce que le public peut déjà faire

Discovery **GO**. [xartists.art](https://xartists.art) sert **0.141.0** / `00e26b62`, `lia_live_trading=false`.

Surfaces réelles, pas des maquettes :

- Musée / Culture City (parcours continu, escaliers, portes, journal)
- ART HUNTER 2056, mergé le 17 décembre via [#746](https://github.com/Neltud/xArtists/pull/746)
- Hub xOrus en **papier** (ABSTAIN, pas de wallet d’exécution)
- Marketplace et studio **visibles**, encaissement et upload **fermés**

## Ce que le public ne peut pas faire

Commerce **NO-GO**, par design.

| Rail | Mesure du 17 déc. | Autorisation |
| --- | --- | --- |
| LIA live | `"0"` | non |
| PayBox | configuré prod, checkout false | non |
| MoonPay / Stripe live | off | non |
| Mint | dry-run, live false | non |
| Enchères, OpenSea, pont $TRO, upload Studio | off | non |

`services/access-api/src/commandPlan.mjs` traduit une phrase FR/EN (espaces, NBSP, virgule) en plan papier ≤ 5 USD. `sovereignReadiness.mjs` relit le health et refuse de promouvoir un drapeau ouvert en exécution. Les deux modules ne sont pas montés en HTTP.

## Architecture, honnêtement

1. **LIA** — intention → plan. Fait en papier. Pas d’exécution.
2. **On-ramp** — adaptateurs présents, modes off. One-tap sovereignty est un objectif, pas un bouton.
3. **Orchestrateur de liquidité** — impressions et TVL publiques seulement. `rebalance_authorized=false`. La TVL Hatom ne s’ajoute pas à la TVL chaîne.
4. **Relayer gasless** — non livré. Le signer utilisateur (SIWX requis) reste le chemin. Ne pas le court-circuiter.
5. **Guardian** — le disjoncteur est aujourd’hui un drapeau d’hôte, pas un agent qui trade. C’est le bon ordre : d’abord ne pas pouvoir ouvrir, ensuite observer.

## $TRO

Gouvernance, accès, partage d’un volume **réel**. Le pont Solana est off. Sans encaissement prouvé, un rendement de jeton serait une promesse vide. On ne l’écrit pas.

## File d’attente réelle

1. Preuve humaine [#428](https://github.com/Neltud/xArtists/issues/428) : deux wallets, listing signé, achat à la valeur exacte, deux hashs Explorer, possession acheteur.
2. Preuve humaine [#341](https://github.com/Neltud/xArtists/issues/341) : `hello@xartists.art` reçoit.
3. DNS : `api.xartists.art` est encore NXDOMAIN. Le health Render est la source.
4. Ne pas merger [#711](https://github.com/Neltud/xArtists/pull/711) pour « faire un numéro ». Le site dit 0.141.0.
5. Laisser en draft les radars privés (PayBox preflight [#752](https://github.com/Neltud/xArtists/pull/752), gems Solana [#750](https://github.com/Neltud/xArtists/pull/750)) tant qu’ils ne changent pas un drapeau public.

## Décision

**Pas de GO total commerce.** Le site est live. L’argent ne l’est pas. Les deux phrases restent vraies.

Suite de code sûre après celle-ci : monter `readSovereign` en `GET` lecture seule, à côté du health, avec les mêmes verrous — seulement après ce test CI vert. Toujours pas de POST.
