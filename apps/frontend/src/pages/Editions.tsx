import {useMemo,useState,type FormEvent} from 'react'
import {Link} from 'react-router-dom'
import PageGuide from '../components/PageGuide'
import './libraryEditorial.css'
import {editorialDraft,editorialFormats,libraryPortals,libraryThemes,rightsStatuses,searchLibrary,type EditorialFields} from '../lib/libraryEditorial.mjs'

const blank:EditorialFields={name:'',publisher:'',email:'',title:'',description:'',languages:'',format:editorialFormats[0],rights:rightsStatuses[0],url:''}
const fieldClass='w-full rounded-lg border border-white/15 bg-black/20 text-white px-3 py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300'
const tones=['#837052','#375446','#5d4b68','#465773','#814a40','#75612e','#304c55']

export default function Editions() {
  const [query,setQuery]=useState(''),[theme,setTheme]=useState('Tous')
  const [view,setView]=useState<'library'|'publishers'|'letter'>('library')
  const [fields,setFields]=useState<EditorialFields>({...blank})
  const [notice,setNotice]=useState<string>('')
  const books=useMemo(()=>searchLibrary(query,theme),[query,theme])
  const update=(key:keyof EditorialFields,value:string)=>{setFields(f=>({...f,[key]:value}));setNotice('')}
  function download(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const result=editorialDraft(fields)
    if(!result.ok){setNotice(result.error);return}
    const file=new Blob([JSON.stringify(result.draft,null,2)+'\n'],{type:'application/json;charset=utf-8'})
    const url=URL.createObjectURL(file)
    const a=document.createElement('a');a.href=url;a.download='xartists-proposition-editoriale.json';a.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    setNotice('Dossier exporté sur votre appareil. Aucune proposition n’a été transmise.')
  }

  return <div className="xa-library animate-fade-in max-w-5xl mx-auto space-y-6">
    <PageGuide page="editions" />
    <header className="xa-library-hero relative overflow-hidden rounded-2xl border border-amber-200/20 px-5 py-9 md:px-10 md:py-12" style={{background:'radial-gradient(ellipse at 98% 5%,#68563c 0%,transparent 55%),linear-gradient(130deg,#161716,#28251f)'}}>
      <p className="text-xs tracking-widest uppercase text-amber-200 mb-3">Culture City · Arts, Techniques et Civilisations</p>
      <h1 className="text-3xl sm:text-5xl font-semibold leading-tight text-stone-100" style={{fontFamily:'Georgia,serif'}}>La Grande Bibliothèque</h1>
      <p className="mt-4 text-sm sm:text-base text-stone-300 max-w-xl">Lire, comprendre, transmettre. Un espace pour découvrir les ouvrages, les archives et les arts de l’édition.</p>
      <a href="/game/?place=editions" target="_top" className="inline-flex mt-6 rounded-lg px-4 py-2.5 text-sm bg-amber-200 text-stone-900 font-semibold hover:bg-amber-100">Entrer dans la bibliothèque 3D ↗</a>
    </header>
    <nav aria-label="Espaces de la bibliothèque" className="flex flex-wrap gap-2">
      {([['library','Catalogue'],['publishers','Espace éditeurs'],['letter','xArtists Editions']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={view===id}
        onClick={()=>setView(id)} className={'rounded-lg px-4 py-2.5 text-sm font-medium border '+(view===id?'bg-amber-200 text-stone-900 border-amber-200':'border-white/15 text-stone-200 hover:border-amber-200')}>{label}</button>)}
    </nav>
    {view==='library'&&<section aria-labelledby="catalogue-heading" className="space-y-5">
      <div>
        <h2 id="catalogue-heading" className="text-2xl font-semibold text-stone-100">Les premiers rayons</h2>
        <p className="text-sm text-stone-300 mt-1">Sélection bibliographique et liens directs vers les éditions de référence. Aucun ouvrage ni couverture n’est hébergé ici.</p>
      </div>
      <label className="block text-sm text-stone-200">Rechercher un auteur, un titre ou un thème
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Léonard, architecture, voyage…" className={fieldClass+' mt-2'} />
      </label>
      <div role="group" aria-label="Rayons" className="flex flex-wrap gap-2">
        {libraryThemes.map(t=><button type="button" key={t} aria-pressed={theme===t} onClick={()=>setTheme(t)} className={'rounded-full px-3 py-1.5 border text-xs '+(theme===t?'border-amber-200 text-amber-200':'border-white/15 text-stone-300 hover:border-amber-200')}>{t}</button>)}
      </div>
      <p className="text-xs text-stone-400" role="status">{books.length} ouvrage{books.length!==1?'s':''} référencé{books.length!==1?'s':''}</p>
      {books.length===0&&<p className="card text-sm text-stone-300">Aucun ouvrage correspondant. Essayez un autre mot-clé ou un autre rayon.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {books.map((b,i)=><article key={b.id} className="card flex gap-4 items-start min-w-0">
          <div aria-hidden="true" className="shrink-0 rounded-r-md shadow-lg h-24 w-14 flex items-center justify-center" style={{background:tones[i%tones.length],borderLeft:'4px solid rgba(0,0,0,.4)',boxShadow:'inset 0 0 0 1px rgba(255,255,255,.15)'}}>
            <span className="text-amber-100 text-xs font-serif border-y border-amber-200/40 px-1 py-2">{b.language}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-amber-200 uppercase tracking-wider">{b.theme}</p>
            <h3 className="font-semibold text-stone-100 leading-snug my-1 break-words">{b.title}</h3>
            <p className="text-xs text-stone-400">{b.author} · {b.era} · {b.language}</p>
            <p className="text-xs text-stone-300 mt-2">{b.summary}</p>
            <a href={b.href} target="_blank" rel="noopener noreferrer" className="inline-block text-amber-200 text-xs font-medium mt-3 hover:underline">Consulter l’édition ↗</a>
          </div>
        </article>)}
      </div>
      <section className="border-t border-white/15 pt-5">
        <h2 className="text-xl font-semibold text-stone-100">Bibliothèques du monde</h2>
        <p className="text-sm text-stone-300 mt-1 mb-4">Accéder aux fonds directement chez leurs institutions. L’accès à un document ne vaut pas autorisation de réutilisation commerciale.</p>
        <div className="grid gap-3 sm:grid-cols-3">{libraryPortals.map(p=><a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" className="card block hover:border-amber-200/50">
          <h3 className="font-semibold text-stone-100">{p.name} ↗</h3><p className="text-xs text-stone-300 mt-2">{p.description}</p></a>)}</div>
        <p className="text-xs text-stone-400 mt-4">Vérifiez les droits de chaque édition et le droit applicable avant reproduction ou diffusion. <a className="text-amber-200 underline" href="https://www.gutenberg.org/policy/terms_of_use.html" target="_blank" rel="noopener noreferrer">Conditions de Project Gutenberg</a>.</p>
      </section>
    </section>}
    {view==='publishers'&&<section aria-labelledby="publishers-heading" className="space-y-5">
      <div className="card border-amber-200/20">
        <h2 id="publishers-heading" className="text-2xl font-semibold text-stone-100">Créer ensemble</h2>
        <p className="text-sm text-stone-300 mt-2">Maisons indépendantes, artistes et institutions : imaginons des expositions de livres d’art, des rencontres, des publications et des parcours de médiation.</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">{['Préparer un projet éditorial','Vérifier les droits et les conditions','Convenir d’une collaboration'].map((s,i)=><li className="text-sm text-stone-200 rounded-xl bg-black/20 p-3" key={s}><span className="text-amber-200 font-semibold">{i+1}.</span> {s}</li>)}</ol>
        <p className="text-xs text-stone-400 mt-4">Les projets sont des propositions. Aucun partenaire, accord, référencement, vente ou licence n’est supposé.</p>
      </div>
      <form className="card space-y-4" onSubmit={download} aria-labelledby="proposal-heading">
        <h3 id="proposal-heading" className="text-lg font-semibold">Préparer un dossier de collaboration</h3>
        <p className="text-sm text-stone-300">Exportez un dossier à transmettre vous-même à votre interlocuteur. Les données restent dans cette page jusqu’à l’export ; aucun envoi au serveur.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {([['name','Nom du porteur',100],['publisher','Maison d’édition / institution',120],['email','E-mail professionnel',254],['languages','Langues proposées',100],['title','Titre du projet',160],['url','Lien public HTTPS (facultatif)',500]] as const).map(([key,label,max])=><label key={key} className="text-sm text-stone-200">{label}
            <input className={fieldClass+' mt-1'} type={key==='email'?'email':key==='url'?'url':'text'} required={key!=='url'} maxLength={max} value={fields[key]} onChange={e=>update(key,e.target.value)} autoComplete={key==='email'?'email':key==='name'?'name':key==='publisher'?'organization':'off'}/></label>)}
          <label className="text-sm text-stone-200">Format<select className={fieldClass+' mt-1'} value={fields.format} onChange={e=>update('format',e.target.value)}>{editorialFormats.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="text-sm text-stone-200">État des droits<select className={fieldClass+' mt-1'} value={fields.rights} onChange={e=>update('rights',e.target.value)}>{rightsStatuses.map(x=><option key={x}>{x}</option>)}</select></label>
        </div>
        <label className="block text-sm text-stone-200">Présentation du projet<textarea rows={5} className={fieldClass+' mt-1'} minLength={20} maxLength={1800} required value={fields.description} onChange={e=>update('description',e.target.value)} placeholder="Public, œuvre, format, objectifs et conditions envisagées."/></label>
        <div className="flex flex-wrap gap-2"><button type="submit" className="rounded-lg px-4 py-2.5 text-sm font-semibold bg-amber-200 text-stone-900">Exporter le dossier</button>
          <button type="button" className="btn-secondary text-sm" onClick={()=>{setFields({...blank});setNotice('Dossier effacé de la page.')}}>Effacer</button></div>
        {notice&&<p role="status" className="text-sm text-amber-100">{notice}</p>}
      </form>
    </section>}
    {view==='letter'&&<section className="card space-y-4">
      <h2 className="text-2xl font-semibold">xArtists Editions</h2>
      <p className="text-sm text-stone-300">Lettre culturelle : art, techniques, patrimoine, création et vision éditoriale xArtists. Un contenu, pas un investissement.</p>
      <div className="flex flex-wrap gap-2">
       <Link to="/explore/daily" className="btn-primary text-sm">Consulter le journal</Link>
       <Link to="/gallery" className="btn-secondary text-sm">Galerie</Link>
       <Link to="/tip" className="btn-secondary text-sm">Soutenir volontairement</Link>
      </div>
      <p className="text-xs text-stone-400">Un don ne constitue pas un abonnement. La souscription par carte n’est pas ouverte ici.</p>
    </section>}
  </div>
}
