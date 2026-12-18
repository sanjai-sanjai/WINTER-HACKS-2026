import type { ObserveResponse, Recipe } from './types'

export const SAMPLE_RECIPE: Recipe = {
  id: 'sample-gajar-halwa',
  dishName: 'Gajar ka Halwa',
  description:
    "Nani's winter gajar ka halwa: red Delhi carrots slow-cooked in full-cream milk and desi ghee until they turn deep orange and glossy, finished with cardamom and dry fruits.",
  teacher: { name: 'Kamla Devi', relation: 'Nani', photoUrl: '/art/cook-kamla.webp' },
  heroImageUrl: '/art/dish-halwa.webp',
  videoUrl: '',
  status: 'READY',
  stage: 'DONE',
  createdAt: '2026-12-18T10:00:00.000Z',
  lang: 'en',
  version: 1,
  ingredients: [
    { name: 'Red carrots (grated)', quantity: '1 kg', isEstimate: false, originalWords: 'ek kilo laal gajar' },
    { name: 'Full-cream milk', quantity: '≈ 1 litre', isEstimate: true, originalWords: 'doodh itna ki gajar doob jaye' },
    { name: 'Desi ghee', quantity: '≈ 3 tbsp', isEstimate: true, originalWords: 'thoda sa ghee' },
    { name: 'Sugar', quantity: '≈ 3/4 cup', isEstimate: true, originalWords: 'andaaz se cheeni' },
    { name: 'Green cardamom (crushed)', quantity: '4–5 pods', isEstimate: false, originalWords: 'chaar paanch elaichi' },
    { name: 'Cashews & almonds', quantity: 'a handful', isEstimate: true, originalWords: 'mutthi bhar meve' },
  ],
  steps: [
    { index: 1, instruction: 'Wash, peel and finely grate the carrots.', startSec: 0, endSec: 45, frameUrl: '/mock/step1.svg', originalWords: 'Gajar ko achhe se ghis lo, bareek.', visualCue: 'Fine, long shreds' },
    { index: 2, instruction: 'Heat ghee in a heavy kadhai on medium flame.', startSec: 45, endSec: 80, frameUrl: '/mock/step2.svg', originalWords: 'Kadhai mein thoda sa ghee garam karo.', visualCue: 'Ghee melts and shimmers' },
    { index: 3, instruction: 'Add carrots and sauté for about 8–10 minutes until they soften and smell sweet.', startSec: 80, endSec: 170, frameUrl: '/mock/step3.svg', originalWords: 'Gajar daal ke bhuno, jab tak khushboo na aaye.', visualCue: 'Carrots darken slightly and shrink' },
    { index: 4, instruction: 'Pour in the milk and cook on low flame, stirring often, until the milk is almost absorbed (≈ 40 min).', startSec: 170, endSec: 330, frameUrl: '/mock/step4.svg', originalWords: 'Ab doodh daalo, dheemi aanch pe pakne do.', visualCue: 'Thick, no liquid pooling at the edges' },
    { index: 5, instruction: 'Add sugar and cardamom; cook until glossy and the ghee separates.', startSec: 330, endSec: 410, frameUrl: '/mock/step5.svg', originalWords: 'Cheeni andaaz se, phir elaichi.', visualCue: 'Shiny surface, ghee at the sides' },
    { index: 6, instruction: 'Fold in chopped dry fruits and serve warm.', startSec: 410, endSec: 450, frameUrl: '/mock/step6.svg', originalWords: 'Upar se meve daalo, garam garam khao.', visualCue: 'Deep orange halwa with nuts on top' },
  ],
  openQuestions: [
    { id: 'q1', stepIndex: 4, questionHi: 'Nani, doodh kitni der tak pakana hai?', questionEn: 'Nani, how long should the milk cook?' },
    { id: 'q2', stepIndex: 5, questionHi: 'Cheeni kitni daali thi — ek katori?', questionEn: 'How much sugar did you add — one bowl?' },
    { id: 'q3', stepIndex: null, questionHi: 'Khoya bhi daalte ho kabhi?', questionEn: 'Do you ever add khoya too?' },
  ],
}

/** Canned live observations so the record screen can be exercised without AWS. */
export const MOCK_OBSERVATIONS: ObserveResponse[] = [
  { notes: [{ text: 'Grating red Delhi carrots, fine shreds', kind: 'technique' }], ingredients: ['red carrots'], question: null },
  { notes: [{ text: '"Thoda sa ghee" — about 2–3 tbsp', kind: 'ingredient' }], ingredients: ['ghee'], question: null },
  { notes: [], ingredients: ['kadhai'], question: 'Nani, aanch kitni rakhni hai — dheemi ya tez?' },
  { notes: [{ text: 'Sauté carrots until they smell sweet', kind: 'technique' }], ingredients: ['carrots'], question: null },
  { notes: [{ text: 'Milk added — enough to cover the carrots', kind: 'ingredient' }], ingredients: ['milk'], question: null },
  { notes: [], ingredients: [], question: 'Doodh kitni der tak pakana hai?' },
  { notes: [{ text: 'Keep stirring so it does not stick', kind: 'tip' }], ingredients: [], question: null },
  { notes: [{ text: 'Sugar "andaaz se" — roughly 3/4 cup', kind: 'ingredient' }], ingredients: ['sugar', 'cardamom'], question: null },
]
