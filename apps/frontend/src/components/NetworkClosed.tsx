import {Link} from 'react-router-dom'
import {useI18n} from '../i18n/I18nContext'
export default function NetworkClosed({back}:{back:string}){
 const {lang}=useI18n(),fr=lang==='fr'
 return <section className="xa-task-surface xa-task-empty" aria-label={fr?'Réseau fermé':'Network closed'}>
  <h1>{fr?'Réseau non activé':'Network not enabled'}</h1>
  <p role="status">{fr?'Seul MultiversX mainnet est activé pour les opérations autorisées. Les autres réseaux restent documentaires : aucune connexion, signature, transaction ni conversion automatique.':'Only MultiversX mainnet is enabled for authorized operations. Other networks are informational only: no connection, signature, transaction or automatic conversion.'}</p>
  <Link className="xa-button primary" to={back+'?network=multiversx&world=page'}>{fr?'Ouvrir MultiversX mainnet':'Open MultiversX mainnet'}</Link>
  <Link className="xa-button secondary" to="/finance/tro/sale?world=page">{fr?'Informations historiques sur les réseaux':'Historical network information'}</Link>
 </section>
}
