import {Link} from 'react-router-dom'
import {useNetworkCopy} from '../experience/networkCopy'
export default function NetworkClosed({back}:{back:string}){
 const n=useNetworkCopy()
 return <section className="xa-task-surface xa-task-empty" aria-label={n('networkClosed')}>
  <h1>{n('networkNotEnabled')}</h1>
  <p role="status">{n('mainnetOnly')}</p>
  <Link className="xa-button primary" to={back+'?network=multiversx&world=page'}>{n('openMainnet')}</Link>
  <Link className="xa-button secondary" to="/finance/tro/sale?world=page">{n('historicalNetworks')}</Link>
 </section>
}
