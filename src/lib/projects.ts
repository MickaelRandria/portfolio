import { getCollection, type CollectionEntry } from 'astro:content'

type Project = CollectionEntry<'projects'>
type Section = Project['data']['section']
export type Category = Project['data']['category']

/**
 * Les familles de projets, dans l'ordre d'affichage, rangées selon ce que le
 * visiteur vient chercher. L'agentique IA a sa propre section sur la home et
 * sa page dédiée ; les quatre autres forment les Réalisations.
 */
export const CATEGORIES: { id: Category; label: string; intro: string }[] = [
  {
    id: 'sites',
    label: 'Sites & vitrines',
    intro: 'Des sites qui attirent, qualifient et convertissent, conformes et référencés.',
  },
  {
    id: 'outils',
    label: 'Outils métier sur-mesure',
    intro: 'Des applications utilisées au quotidien : commandes, suivi, gestion d’une équipe.',
  },
  {
    id: 'data',
    label: 'Data & pilotage',
    intro: 'Des tableaux de bord qui disent d’où vient chaque chiffre, et ce qu’il ne prouve pas.',
  },
  {
    id: 'agentique',
    label: 'Agentique IA',
    intro: 'Des agents LLM qui enchaînent des décisions, avec garde-fous et repli.',
  },
  {
    id: 'lab',
    label: 'Lab produit',
    intro: 'Des produits personnels et des expériences, construits et utilisés pour de vrai.',
  },
]

const byOrder = (a: Project, b: Project) => a.data.order - b.data.order

/** Projets d'une section (route), triés par famille puis par `order`. */
export async function getSection(section: Section) {
  const all = await getCollection('projects', (p) => p.data.section === section)
  const rank = (p: Project) => CATEGORIES.findIndex((c) => c.id === p.data.category)
  return all.sort((a, b) => rank(a) - rank(b) || byOrder(a, b))
}

/** Projets d'une famille, triés par `order`. */
export async function getCategory(category: Category) {
  const all = await getCollection('projects', (p) => p.data.category === category)
  return all.sort(byOrder)
}

/** Chemins statiques d'une section, chaque page connaissant le projet suivant (en boucle). */
export async function caseStudyPaths(section: Section) {
  const list = await getSection(section)
  return list.map((project, i) => ({
    params: { slug: project.id },
    props: { project, next: list[(i + 1) % list.length] },
  }))
}
