import type { Technique } from '../types';
import { cuesFromInstructions } from '../lib/mediaCues';

type Enrichment = Pick<
  Technique,
  'failureModes' | 'equipment' | 'safetyNotes' | 'cues' | 'cuisine'
> & { cuisine?: string };

const BY_ID: Record<string, Enrichment> = {
  'knife-skills': {
    cuisine: 'Global',
    equipment: ['Chef knife', 'Cutting board', 'Damp towel', 'Bench scraper'],
    failureModes: [
      'Fingers flat on the ingredient (no claw) — risk of cuts',
      'Death grip on the handle instead of pinch grip',
      'Uneven piece sizes leading to uneven cooking later',
    ],
    safetyNotes: [
      'Curl guide-hand fingertips under; knuckles lead the blade',
      'Secure the board with a damp towel underneath',
      'Never try to catch a falling knife',
    ],
    cues: [
      { t: 0, label: 'Secure board with damp towel' },
      { t: 3, label: 'Pinch grip on the blade heel' },
      { t: 6, label: 'Claw guide hand — knuckles lead' },
      { t: 9, label: 'Rock or draw cut; keep pieces uniform' },
    ],
  },
  saute: {
    cuisine: 'French',
    equipment: ['Saute pan or skillet', 'Tongs or spatula', 'Neutral oil or butter'],
    failureModes: [
      'Cold pan when food hits — steaming instead of browning',
      'Crowding the pan — temperature collapse',
      'Scraping with a utensil instead of the toss motion',
    ],
    safetyNotes: [
      'Preheat pan thoroughly; oil should shimmer, not smoke heavily',
      'Pat ingredients dry so oil does not spit violently',
    ],
    cues: [
      { t: 0, label: 'Uniform cuts so pieces cook evenly' },
      { t: 3, label: 'Preheat pan; add fat only when hot' },
      { t: 6, label: 'Fat shimmers — add food in a single layer' },
      { t: 9, label: 'Toss with wrist flick; keep heat contact' },
    ],
  },
  emulsion: {
    cuisine: 'French',
    equipment: ['Mixing bowl', 'Whisk', 'Slow-pour vessel for oil'],
    failureModes: [
      'Oil added too fast — broken, greasy sauce',
      'Base too cold or too hot for egg emulsions',
      'Stopping the whisk while oil streams',
    ],
    safetyNotes: ['For warm emulsions, keep heat gentle — scrambled yolks mean start over'],
    cues: [
      { t: 0, label: 'Whisk base (yolk, mustard, or acid) to foam' },
      { t: 3, label: 'Add oil drop-by-drop until creamy' },
      { t: 7, label: 'Thin stream of oil while whisking hard' },
      { t: 10, label: 'If splitting, whisk in a teaspoon of water' },
    ],
  },
  roasting: {
    cuisine: 'Global',
    equipment: ['Sheet pan', 'Oven', 'Paper towels', 'Oil and salt'],
    failureModes: [
      'Wet surface — steam instead of Maillard browning',
      'Crowded pan — steams in its own vapor',
      'Oven too low — soft pale results',
    ],
    safetyNotes: ['Use dry towels on hot pans; know your oven hot spots'],
    cues: [
      { t: 0, label: 'Preheat 400–425°F' },
      { t: 3, label: 'Dry food thoroughly' },
      { t: 6, label: 'Light oil coat; salt' },
      { t: 9, label: 'Single layer with gaps between pieces' },
    ],
  },
  braising: {
    cuisine: 'French',
    equipment: ['Dutch oven', 'Tongs', 'Stock or wine'],
    failureModes: [
      'Pale sear — weak fond and flat flavor',
      'Liquid covering food completely — boils, not braises',
      'Skipping deglaze — burned fond left behind',
    ],
    safetyNotes: ['Hot oil + wet meat spatters; dry and lower carefully'],
    cues: [
      { t: 0, label: 'Deep golden sear on all sides' },
      { t: 3, label: 'Saute aromatics in fat' },
      { t: 6, label: 'Deglaze; scrape every browned bit' },
      { t: 9, label: 'Liquid halfway up; cover; low simmer' },
    ],
  },
  poaching: {
    cuisine: 'Global',
    equipment: ['Saucepan', 'Slotted spoon', 'Thermometer (ideal)'],
    failureModes: [
      'Rolling boil — toughens and breaks delicate food',
      'Liquid too cool — food sits and waterlogs',
    ],
    safetyNotes: ['Keep 160–180°F; tiny bubbles only, no rolling surface'],
    cues: [
      { t: 0, label: 'Heat liquid to 160–180°F' },
      { t: 4, label: 'Lower food gently (cup-slide for eggs)' },
      { t: 8, label: 'Bare simmer — no vigorous bubbles' },
      { t: 11, label: 'Lift with slotted spoon; drain' },
    ],
  },
  breadmaking: {
    cuisine: 'Global',
    equipment: ['Mixing bowl', 'Scale or cups', 'Bench space'],
    failureModes: [
      'Water too hot — kills yeast',
      'Under-kneaded dough fails windowpane',
      'Rushing fermentation — dense crumb',
    ],
    safetyNotes: ['105–110°F water for active dry yeast; hot kills it'],
    cues: [
      { t: 0, label: 'Proof yeast in warm water if needed' },
      { t: 3, label: 'Mix to a shaggy dough' },
      { t: 6, label: 'Knead: push, fold, turn' },
      { t: 10, label: 'Windowpane test before bulk ferment' },
    ],
  },
  blanching: {
    cuisine: 'Global',
    equipment: ['Large pot', 'Ice bath bowl', 'Spider or colander'],
    failureModes: [
      'Unsalted water — dull color',
      'No ice bath — carryover cooks to mush',
      'Overcrowding — boil stalls',
    ],
    safetyNotes: ['Boiling water and ice bath both present slip hazards'],
    cues: [
      { t: 0, label: 'Rolling boil; salt like seawater' },
      { t: 3, label: 'Ice bath ready beside the pot' },
      { t: 6, label: 'Brief boil until color pops' },
      { t: 9, label: 'Shock in ice until fully cold' },
    ],
  },
  'pan-frying': {
    cuisine: 'Global',
    equipment: ['Heavy skillet', 'Oil', 'Thermometer or test crumb'],
    failureModes: [
      'Oil too cool — greasy crust',
      'Oil too hot — burned exterior, raw center',
      'Moving food too early — crust tears',
    ],
    safetyNotes: ['Oil depth 1/3–1/2 of food; lower away from you to avoid splash'],
    cues: [
      { t: 0, label: 'Oil ~1/4 inch deep; medium heat' },
      { t: 3, label: 'Test: crumb sizzles immediately (~350°F)' },
      { t: 6, label: 'Lay food away from you' },
      { t: 9, label: 'Flip once when golden; finish' },
    ],
  },
  fermentation: {
    cuisine: 'Korean',
    equipment: ['Glass jar', 'Weight to submerge', 'Loose lid or airlock'],
    failureModes: [
      'Food floating above brine — mold risk',
      'Sealed tight with active gas — jar pressure hazard',
      'Too warm — off flavors or spoilage',
    ],
    safetyNotes: [
      'Keep solids submerged under brine',
      'Use a loose lid or airlock — never a sealed pressure trap without venting',
      'Discard if fuzzy mold (not kahm yeast) appears',
    ],
    cues: [
      { t: 0, label: 'Salt vegetables; draw water' },
      { t: 3, label: 'Coat with paste / season brine' },
      { t: 6, label: 'Pack jar; submerge under liquid' },
      { t: 10, label: 'Loose lid or airlock; ferment cool' },
    ],
  },
  reduction: {
    cuisine: 'French',
    equipment: ['Wide shallow pan', 'Spoon for nappe test'],
    failureModes: [
      'Covered pan — steam cannot escape',
      'Hard boil scorching sugars',
      'Reduced too far — bitter, sticky glaze',
    ],
    safetyNotes: ['Hot sugar syrups burn severely; use caution'],
    cues: [
      { t: 0, label: 'Wide pan, uncovered' },
      { t: 4, label: 'Active simmer — not a violent boil' },
      { t: 8, label: 'Nappe test: coats the spoon' },
      { t: 11, label: 'Stop before it turns bitter' },
    ],
  },
  'stock-making': {
    cuisine: 'Global',
    equipment: ['Stockpot', 'Fine strainer', 'Skimmer'],
    failureModes: [
      'Starting with hot water — cloudy extraction',
      'Boiling hard — emulsified fat, cloudy stock',
      'Pressing solids when straining — muddies liquid',
    ],
    safetyNotes: ['Long simmer unattended is a fire risk — keep at bare simmer'],
    cues: [
      { t: 0, label: 'Bones + aromatics; cover with cold water' },
      { t: 3, label: 'Bare simmer 180–190°F — never a rolling boil' },
      { t: 7, label: 'Skim foam and fat regularly' },
      { t: 11, label: 'Strain gently; do not press solids' },
    ],
  },
};

/** Merge pedagogical enrichment + default cues onto a seed technique. */
export function enrichTechnique(tech: Technique): Technique {
  const extra = BY_ID[tech.id];
  const instructions = tech.instructions ?? [];
  const cues = extra?.cues ?? cuesFromInstructions(instructions, 12);
  return {
    ...tech,
    ...extra,
    cues,
    failureModes: extra?.failureModes ?? tech.failureModes ?? [],
    equipment: extra?.equipment ?? tech.equipment ?? [],
    safetyNotes: extra?.safetyNotes ?? tech.safetyNotes ?? [],
  };
}

export function enrichAll(techniques: Technique[]): Technique[] {
  return techniques.map(enrichTechnique);
}