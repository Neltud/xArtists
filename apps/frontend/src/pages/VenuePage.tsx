import {Link} from 'react-router-dom'
import RentalEligibilityCard from '../components/RentalEligibilityCard'

/** No rental inventory, settled order or lease authority exists in this view. */
export default function VenuePage(){
  return <div className="animate-fade-in space-y-6 max-w-xl mx-auto pb-16">
    <header className="space-y-1">
      <p className="section-label">Salles et expositions</p>
      <h1 className="section-title display text-2xl">Murs de galerie</h1>
      <p className="text-sm text-zinc-400">Préparer une exposition et vérifier l’accès Black Art Pass. Les locations ne sont pas ouvertes.</p>
    </header>
    <RentalEligibilityCard placement="gallery_wall"/>
    <div className="flex flex-wrap gap-2">
      <Link to="/create/gallery" className="btn-secondary text-sm">Mon exposition · brouillon local</Link>
      <Link to="/explore/museum" className="btn-secondary text-sm">Musée · visiter</Link>
      <Link to="/my-packs" className="btn-secondary text-sm">Mes salles pack</Link>
    </div>
  </div>
}
