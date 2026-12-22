'use strict'
const get = id => document.getElementById(id)
const offers = {
  posters: ['Affiches numériques', 15, 'Crée un triptyque original en deux formats imprimables. Teste le rendu sur papier.'],
  journal: ['Carnet créatif 2027', 12, 'Dessine trois pages à imprimer et fais tester une semaine de pratique artistique.'],
  brushes: ['Pinceaux et textures', 19, 'Prépare cinq textures originales et vérifie leur compatibilité avec deux logiciels.'],
  kit: ['Kit créatif débutant', 29, 'Fabrique un seul prototype et mesure le coût des fournitures et de l’envoi.'],
  print: ['Tirage personnalisé', 45, 'Présente une maquette, précise le format et demande un devis à un imprimeur.'],
  portrait: ['Portrait sur commande', 95, 'Prépare un exemple autorisé et fixe le nombre de retouches et le délai.'],
  video: ['Dix vidéos courtes', 150, 'Monte une vidéo verticale de démonstration à partir de tes propres images.'],
  site: ['Portfolio d’artiste', 299, 'Présente une galerie mobile de trois œuvres et précise qui assure l’hébergement.'],
  quotes: ['Automatisation de devis', 149, 'Relie un formulaire à un modèle de devis fictif avec validation humaine avant envoi.'],
  ai: ['Assistant IA de galerie', 249, 'Teste dix questions sur une exposition fictive. Prévois une réponse pour les informations manquantes.'],
  dashboard: ['Tableau de suivi des commandes', 199, 'Teste le suivi de trois commandes fictives de la demande à la livraison.'],
  subscription: ['Suivi mensuel de portfolio', 49, 'Définis le nombre de mises à jour comprises. Saisis le nombre d’abonnés comme quantité.']
}
const tasks = [
  'J1–3 · Comparer trois offres et interroger deux acheteurs potentiels.',
  'J4–7 · Réaliser le prototype décrit dans la fiche.',
  'J8–10 · Faire tester le résultat et noter les objections.',
  'J11–15 · Vérifier les droits, le coût et le délai de livraison.',
  'J16–20 · Préparer trois démonstrations courtes pour les réseaux.',
  'J21–25 · Présenter le prix à cinq personnes du public visé.',
  'J26–29 · Compter les intentions d’achat et ajuster la simulation.',
  'J30 · Décider de poursuivre, modifier ou arrêter le test.'
]
const fields = ['price','qty','cost','fee','fixed','hours']
const key = 'xartists:atelier:v1:'
const idea = get('idea')
const euro = new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'})
const drafts = new Map()
let available = true
function read(id) {
  try { return JSON.parse(localStorage.getItem(key + id)) }
  catch { available = false; return null }
}
for (const [id,[name]] of Object.entries(offers)) idea.add(new Option(name,id))
const boxes = tasks.map(task => {
  const label = document.createElement('label')
  const box = document.createElement('input')
  box.type = 'checkbox'
  label.append(box,task)
  get('steps').append(label)
  return box
})
function calculate() {
  const valid = fields.every(id => get(id).value !== '' && get(id).validity.valid)
  get('save').disabled = !valid
  if (!valid) return 'Complète les montants avec des valeurs positives ou nulles. Vérifie la quantité entière et la commission de 0 à 100 %.'
  const [price,qty,cost,fee,fixed,hours] = fields.map(id => get(id).valueAsNumber)
  const sales = price * qty
  // Centimes et points de base pour éviter un arrondi du seuil à la vente supérieure.
  const unit = Math.round(price * 100) * (10000 - Math.round(fee * 100)) - Math.round(cost * 100) * 10000
  const balance = unit / 1000000 * qty - fixed
  const threshold = unit > 0 ? Math.ceil(Math.round(fixed * 100) * 10000 / unit) : null
  return [
    'Chiffre d’affaires : ' + euro.format(sales),
    'Solde après frais : ' + euro.format(balance),
    hours ? 'Solde par heure : ' + euro.format(balance / hours) : 'Temps à préciser',
    threshold === null ? 'Marge unitaire nulle ou négative' : 'Frais couverts dès ' + threshold + ' vente(s)'
  ].join('\n')
}
function refresh() {
  const done = boxes.map(box => box.checked)
  const total = done.filter(Boolean).length
  get('count').textContent = total + ' / ' + tasks.length
  get('progress').value = total / tasks.length
  get('result').textContent = calculate()
  const draft = {done}
  for (const id of [...fields,'pitch','notes']) draft[id] = get(id).value
  drafts.set(idea.value,draft)
  try {
    localStorage.setItem(key + idea.value,JSON.stringify(draft))
    localStorage.setItem(key + 'last',JSON.stringify(idea.value))
  } catch { available = false }
  get('status').textContent = available ? 'Brouillon enregistré sur ce navigateur, par offre.' : 'Stockage indisponible. Exporte ton plan avant de quitter.'
}
function selectOffer() {
  const [,price,brief] = offers[idea.value]
  const data = drafts.get(idea.value) || read(idea.value) || {}
  get('brief').textContent = brief
  const defaults = {price,qty:1,cost:0,fee:0,fixed:0,hours:0,pitch:'',notes:''}
  for (const id of Object.keys(defaults)) get(id).value = data[id] ?? defaults[id]
  boxes.forEach((box,i) => { box.checked = data.done?.[i] === true })
  refresh()
}
idea.onchange = selectOffer
for (const input of document.querySelectorAll('input,textarea')) input.oninput = refresh
const last = read('last')
if (Object.hasOwn(offers,last)) idea.value = last
selectOffer()
get('save').onclick = () => {
  const lines = [
    'xArtists · ' + offers[idea.value][0],get('brief').textContent,get('pitch').value,'',
    'Simulation mensuelle hors fiscalité et rémunération',
    ...fields.map(id => get(id).labels[0].textContent + ' : ' + get(id).value),
    calculate(),'',...tasks.map((task,i) => (boxes[i].checked ? '[x] ' : '[ ] ') + task),
    '', 'Retours et décision',get('notes').value,'',
    'Consigne IA à utiliser avec des informations publiques uniquement',
    'À partir de ma proposition ci-dessus, rédige une fiche de 80 mots et trois scripts vidéo de 20 secondes. Signale les éléments manquants sans inventer de prix, de droits ou de témoignages.'
  ]
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}))
  link.download = 'xartists-' + idea.value + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href),3000)
}
