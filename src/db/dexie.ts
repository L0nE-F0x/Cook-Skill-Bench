import Dexie, { type Table } from 'dexie';
import type { Technique, PracticeSession, CapstoneRecipe, ScheduledDrill } from '../types';
import { enrichAll } from './enrichTechniques';

/** Static media paths (public/). Relative for Vite base: './' */
export function techniquePosterPath(id: string): string {
  return `./media/posters/${id}.webp`;
}

export function techniqueVideoPath(id: string): string {
  return `./media/videos/${id}.mp4`;
}

/** Fields re-synced from code seeds into existing IndexedDB rows on every load. */
export function getCoreContentSyncUpdate(core: Technique): Partial<Technique> {
  return {
    name: core.name,
    category: core.category,
    description: core.description,
    instructions: core.instructions,
    focusPoints: core.focusPoints,
    image: core.image,
    video: core.video,
    cuisine: core.cuisine,
    prerequisites: core.prerequisites,
    cues: core.cues,
    failureModes: core.failureModes,
    equipment: core.equipment,
    safetyNotes: core.safetyNotes,
  };
}




const CORE_TECHNIQUES_RAW: Technique[] = [
  { 
    id: 'knife-skills', 
    name: 'Knife Skills', 
    category: 'Prep', 
    mastery: 0, 
    prerequisites: [], 
    createdAt: 1717470000000,
    description: 'The foundation of all cooking. Proper grip, stance, and movement ensure safety, speed, and uniform food sizes for even cooking.',
    image: "./media/posters/knife-skills.webp",
    video: "./media/videos/knife-skills.mp4",
    cuisine: 'Japanese',
    instructions: [
      'Set up a damp kitchen towel under your cutting board to secure it in place.',
      'Hold the chef\'s knife using the pinch grip: place your thumb and the side of your index finger on the blade just ahead of the handle.',
      'Curl the fingers of your non-dominant hand into a "claw" shape, resting your fingertips on the ingredient to guide the blade safely.',
      'Practice slow, uniform rocking cuts (keeping the tip of the knife down) or draw cuts on potatoes or carrots.'
    ],
    focusPoints: [
      'Maintain claw shape on non-dominant hand at all times',
      'Use pinch grip rather than wrapping index finger over the spine',
      'Keep cuts uniform in size and shape'
    ]
  },
  { 
    id: 'saute', 
    name: 'Sauté', 
    category: 'Cooking', 
    mastery: 0, 
    prerequisites: ['knife-skills'], 
    createdAt: 1717470001000,
    description: 'Cooking food quickly in a minimal amount of fat over relatively high heat, tossing frequently to ensure even heat contact.',
    image: "./media/posters/saute.webp",
    video: "./media/videos/saute.mp4",
    cuisine: 'French',
    instructions: [
      'Chop all ingredients to uniform sizes so they cook at the same rate.',
      'Preheat your sauté pan over medium-high heat. Do not add fat until the pan is hot.',
      'Add a small amount of oil or butter, swirling to coat, and wait until it shimmers but does not smoke.',
      'Add ingredients (avoid crowding the pan) and practice the tossing motion: slide the pan forward, pull back sharply, and flick your wrist upward.'
    ],
    focusPoints: [
      'Preheat pan thoroughly before adding fat',
      'Verify fat is shimmering before adding ingredients',
      'Flick wrist upward to toss rather than scraping ingredients with utensils'
    ]
  },
  { 
    id: 'emulsion', 
    name: 'Emulsion', 
    category: 'Sauces', 
    mastery: 0, 
    prerequisites: [], 
    createdAt: 1717470002000,
    description: 'Forcing two immiscible liquids (like oil and water/acid) to combine into a smooth, stable, unified sauce.',
    image: "./media/posters/emulsion.webp",
    video: "./media/videos/emulsion.mp4",
    cuisine: 'French',
    instructions: [
      'Add your base ingredients (e.g., egg yolks, mustard, or vinegar) to a bowl and whisk vigorously to build a foam.',
      'Slowly add oil drop-by-drop while whisking continuously and vigorously.',
      'Once a stable cream begins to form, increase the oil addition to a very thin, slow, steady stream.',
      'If the sauce begins to separate or look greasy, stop adding oil immediately and whisk in a teaspoon of water to restore stability.'
    ],
    focusPoints: [
      'Add oil drop-by-drop initially until emulsion base is established',
      'Maintain high whisking speed throughout',
      'Verify final texture is thick, creamy, and uniform without oil pooling'
    ]
  },
  { 
    id: 'roasting', 
    name: 'Roasting', 
    category: 'Cooking', 
    mastery: 0, 
    prerequisites: ['knife-skills'], 
    createdAt: 1717470003000,
    description: 'Dry-heat oven cooking that caramelizes sugars and browns proteins, enhancing flavor through the Maillard reaction.',
    image: "./media/posters/roasting.webp",
    video: "./media/videos/roasting.mp4",
    cuisine: 'Italian',
    instructions: [
      'Preheat your oven to 400°F–425°F (high heat is essential for roasting rather than steaming).',
      'Ensure all ingredients are cut to uniform sizes and dried thoroughly with paper towels (moisture prevents browning).',
      'Toss ingredients with a light coating of oil, salt, and pepper.',
      'Spread out in a single layer on a baking sheet, leaving ample space between items so steam can escape.'
    ],
    focusPoints: [
      'Ensure ingredients are completely dry before oiling',
      'Maintain space between ingredients (no overlapping/crowding)',
      'Achieve golden brown caramelization on edges'
    ]
  },
  { 
    id: 'braising', 
    name: 'Braising', 
    category: 'Cooking', 
    mastery: 0, 
    prerequisites: ['saute', 'roasting'], 
    createdAt: 1717470004000,
    description: 'A combination cooking method: searing protein at high heat, then simmering slowly submerged halfway in liquid inside a covered pot.',
    image: "./media/posters/braising.webp",
    video: "./media/videos/braising.mp4",
    cuisine: 'French',
    instructions: [
      'Preheat oil in a heavy Dutch oven and sear seasoned meat or hearty vegetables until a deep golden-brown crust forms on all sides.',
      'Remove ingredients and sauté aromatic vegetables (mirepoix) in the rendered fat.',
      'Pour in wine, stock, or water to deglaze, scraping up all the caramelized browned bits (fond) from the pan bottom.',
      'Return seared ingredients to the pot, add liquid to cover halfway, cover tightly with a lid, and cook at a low simmer or in a 325°F oven.'
    ],
    focusPoints: [
      'Achieve a deep, dark golden sear crust initially',
      'Deglaze completely to scrape up all pan fond',
      'Keep liquid level strictly around halfway up the ingredients'
    ]
  },
  { 
    id: 'poaching', 
    name: 'Poaching', 
    category: 'Cooking', 
    mastery: 0, 
    prerequisites: [], 
    createdAt: 1717470005000,
    description: 'Gently cooking delicate foods (fish, eggs, fruit) completely submerged in a liquid maintained at a low temperature.',
    image: "./media/posters/poaching.webp",
    video: "./media/videos/poaching.mp4",
    cuisine: 'Global',
    instructions: [
      'Heat your poaching liquid (water, stock, or court bouillon) until it reaches 160°F–180°F (tiny bubbles on bottom, no rolling boil).',
      'Delicately lower ingredients into the liquid (for eggs, crack them into a cup first and slide them in).',
      'Adjust the heat to keep the liquid at a bare simmer; do not allow bubbles to break the surface vigorously.',
      'Remove poached food gently with a slotted spoon and drain thoroughly.'
    ],
    focusPoints: [
      'Maintain poaching liquid strictly between 160°F and 180°F',
      'Ensure liquid is completely still with zero rolling bubbles',
      'Handle ingredients gently to prevent breaking'
    ]
  },
  { 
    id: 'breadmaking', 
    name: 'Breadmaking', 
    category: 'Baking', 
    mastery: 0, 
    prerequisites: [], 
    createdAt: 1717470006000,
    description: 'Understanding yeast fermentation, dough hydration, and gluten development to bake structured, airy bread.',
    image: "./media/posters/breadmaking.webp",
    video: "./media/videos/breadmaking.mp4",
    cuisine: 'Italian',
    instructions: [
      'Activate yeast by dissolving it in warm water (105°F–110°F) with a pinch of sugar for 5 minutes until frothy.',
      'Mix flour and salt, pour in liquid, and stir to form a cohesive, shaggy dough.',
      'Turn onto a clean surface and knead: push dough away with the heel of your hand, fold it over, rotate 90 degrees, and repeat.',
      'Perform the windowpane test: stretch a small piece of dough; it should become thin enough to see light through without tearing.'
    ],
    focusPoints: [
      'Verify water temperature is warm, not hot (which kills yeast)',
      'Develop gluten structure until dough is smooth and elastic',
      'Pass the windowpane test successfully before fermenting'
    ]
  },
  { 
    id: 'blanching', 
    name: 'Blanching', 
    category: 'Prep', 
    mastery: 0, 
    prerequisites: ['knife-skills'], 
    createdAt: 1717470007000,
    description: 'Briefly boiling food, then immediately plunging it into ice water (shocking) to stop cooking and preserve color and texture.',
    image: "./media/posters/blanching.webp",
    video: "./media/videos/blanching.mp4",
    cuisine: 'Global',
    instructions: [
      'Bring a large pot of water to a rapid, rolling boil. Salt the water heavily (it should taste like seawater).',
      'Prepare a large bowl filled with water and ice cubes nearby.',
      'Drop uniform vegetables into the boiling water. Cook briefly (1–3 minutes) until colors brighten and texture is crisp-tender.',
      'Immediately lift vegetables and plunge them into the ice bath until completely cold.'
    ],
    focusPoints: [
      'Salt boiling water heavily to preserve color and nutrient profile',
      'Keep heat high so boiling does not stall when vegetables are added',
      'Shock in ice bath immediately to halt cooking instantly'
    ]
  },
  { 
    id: 'pan-frying', 
    name: 'Pan-Frying', 
    category: 'Cooking', 
    mastery: 0, 
    prerequisites: ['knife-skills'], 
    createdAt: 1717470008000,
    description: 'Cooking ingredients in hot oil with a depth of 1/3 to 1/2 of their thickness, typically for crispy skins or breaded crusts.',
    image: "./media/posters/pan-frying.webp",
    video: "./media/videos/pan-frying.mp4",
    cuisine: 'Japanese',
    instructions: [
      'Pour oil into a skillet to a depth of about 1/4 inch. Heat over medium heat.',
      'Verify oil temperature: a pinch of flour or breadcrumb should sizzle immediately when dropped in (approx 350°F).',
      'Lay seasoned or breaded ingredients into the oil, placing them away from you to prevent hot oil splashing.',
      'Fry until the bottom crust is golden-brown and crispy, flip once, cook to completion, then drain on a wire rack.'
    ],
    focusPoints: [
      'Ensure oil sizzles instantly before laying ingredients down',
      'Place ingredients gently, pointing splashes away from you',
      'Drain on a wire rack rather than a flat paper towel to keep the bottom crisp'
    ]
  },
  { 
    id: 'fermentation', 
    name: 'Fermentation', 
    category: 'Prep', 
    mastery: 0, 
    prerequisites: [], 
    createdAt: 1717470009000,
    description: 'Using beneficial lactic acid bacteria to preserve vegetables, enhance digestibility, and develop sour flavors.',
    image: "./media/posters/fermentation.webp",
    video: "./media/videos/fermentation.mp4",
    cuisine: 'Korean',
    instructions: [
      'Thoroughly sanitize jars, utensils, and weights.',
      'Slice cabbage or vegetables thinly, weigh them, and calculate 2% of that weight in kosher salt.',
      'Sprinkle salt over cabbage and massage vigorously with your hands until the cabbage softens and releases its juices.',
      'Pack cabbage tightly into the jar, ensure it is completely submerged under its own brine, weigh it down, and seal.'
    ],
    focusPoints: [
      'Weigh cabbage and salt precisely to hit the 2% salinity mark',
      'Massage cabbage thoroughly to draw out enough natural brine',
      'Keep all solids completely submerged below the liquid line'
    ]
  },
  { 
    id: 'reduction', 
    name: 'Reduction', 
    category: 'Sauces', 
    mastery: 0, 
    prerequisites: ['saute'], 
    createdAt: 1717470010000,
    description: 'Simmering liquids uncovered to evaporate water, concentrating flavors, intensifying body, and thickening sauces.',
    image: "./media/posters/reduction.webp",
    video: "./media/videos/reduction.mp4",
    cuisine: 'French',
    instructions: [
      'Pour stock, wine, or vinegar into a wide, shallow pan (greater surface area speeds up reduction).',
      'Bring liquid to an active simmer over medium-high heat. Do not cover the pan.',
      'Stir occasionally, watching the liquid line on the pan walls recede.',
      'Simmer until the liquid coats the back of a spoon (nappe test) or reduces to your target volume (e.g. reduced by half).'
    ],
    focusPoints: [
      'Keep pan uncovered so steam can escape freely',
      'Maintain an active simmer rather than a boiling bubble',
      'Check sauce density using the spoon coat (nappe) test'
    ]
  },
  { 
    id: 'stock-making', 
    name: 'Stock Making', 
    category: 'Prep', 
    mastery: 0, 
    prerequisites: ['knife-skills'], 
    createdAt: 1717470011000,
    description: 'Slowly simmering bones, vegetables, and herbs in water to extract gelatins and aromatics for a rich culinary foundation.',
    image: "./media/posters/stock-making.webp",
    video: "./media/videos/stock-making.mp4",
    cuisine: 'Global',
    instructions: [
      'Place roasted or raw bones, mirepoix, and aromatics in a stockpot. Cover completely with COLD water.',
      'Bring to a bare simmer (180°F–190°F) slowly. Never boil stock, or fats will emulsify and make it cloudy.',
      'Regularly skim off the grey foam, scum, and fat that rise to the surface.',
      'Strain gently through a fine mesh sieve without pressing down on the solids (which makes stock cloudy).'
    ],
    focusPoints: [
      'Start with cold water to slowly dissolve soluble proteins',
      'Keep heat low to avoid rolling boils (bare simmer only)',
      'Skim impurities from the surface regularly'
    ]
  }
];

export const CORE_TECHNIQUES: Technique[] = enrichAll(CORE_TECHNIQUES_RAW);

export const DEFAULT_CAPSTONE_RECIPES: CapstoneRecipe[] = [
  {
    id: 'sushi-roll',
    name: 'Traditional Tuna Sushi Roll',
    techniqueId: 'knife-skills',
    difficulty: 'Medium',
    cuisine: 'Japanese',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 250,
    description: 'A delicate test of knife precision: slicing raw tuna, julienning crisp cucumber, and portioning rolls uniformly.',
    milestones: [
      'Cook and season premium sushi rice with sweet vinegar.',
      'Slice fresh raw tuna into uniform 1/4-inch matchsticks.',
      'Julienne fresh cucumber strips with precise knife work.',
      'Layer rice on nori sheet and roll tightly using a bamboo mat.',
      'Clean chef knife with damp cloth, slice roll into 8 uniform pieces.'
    ]
  },
  {
    id: 'french-omelette',
    name: 'Classic French Omelette',
    techniqueId: 'saute',
    difficulty: 'Medium',
    cuisine: 'French',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 200,
    description: 'The ultimate chef test. Sautéing eggs over medium heat with high pan movement to produce a smooth, curd-free envelope.',
    milestones: [
      'Whisk three fresh eggs with salt until completely smooth.',
      'Preheat sauté pan with butter, verify foaming stops.',
      'Pour eggs and shake pan rapidly while stirring to build tiny curds.',
      'Flick wrist to roll eggs forward into a neat cylinder shape.',
      'Slide onto plate, brushing surface with melted butter.'
    ]
  },
  {
    id: 'eggs-benedict',
    name: 'Eggs Benedict Hollandaise',
    techniqueId: 'emulsion',
    difficulty: 'Hard',
    cuisine: 'French',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 250,
    description: 'An emulsion challenge: binding warm butter into egg yolks and lemon juice without splitting or overheating.',
    milestones: [
      'Whisk egg yolks and lemon juice in double boiler to build foam.',
      'Slowly drizzle warm clarified butter while whisking vigorously.',
      'Maintain stable warmth, adjusting texture with a drop of water.',
      'Spoon thick, glossy, warm Hollandaise sauce over poached eggs.'
    ]
  },
  {
    id: 'roasted-chicken',
    name: 'Herb-Crusted Roasted Chicken',
    techniqueId: 'roasting',
    difficulty: 'Medium',
    cuisine: 'Italian',
    requiredMastery: 40,
    isCompleted: false,
    xpReward: 250,
    description: 'Dry-heat roasting to achieve juicy meat and crispy skin through oiling, trussing, and high-heat caramelization.',
    milestones: [
      'Dry the chicken skin thoroughly using paper towels.',
      'Truss chicken tightly with kitchen twine for even cooking.',
      'Rub skin with olive oil, kosher salt, and fresh herbs.',
      'Roast in oven at 425°F, checking internal temp reaches 165°F.'
    ]
  },
  {
    id: 'boeuf-bourguignon',
    name: 'Classic Boeuf Bourguignon',
    techniqueId: 'braising',
    difficulty: 'Hard',
    cuisine: 'French',
    requiredMastery: 60,
    isCompleted: false,
    xpReward: 350,
    description: 'A combination cooking journey: browning beef short ribs, deglazing the fond, and slow braising inside red wine broth.',
    milestones: [
      'Sear beef chuck cubes to get a deep caramelized brown crust.',
      'Sauté mirepoix vegetables in rendered beef fat.',
      'Deglaze pot bottom with red wine, scraping up all browned bits.',
      'Add beef and beef stock to cover halfway, cover, bake low for 3 hrs.'
    ]
  },
  {
    id: 'poached-salmon',
    name: 'Salmon in Dill Court Bouillon',
    techniqueId: 'poaching',
    difficulty: 'Easy',
    cuisine: 'Global',
    requiredMastery: 40,
    isCompleted: false,
    xpReward: 200,
    description: 'Poaching delicate fish in a flavored, barely-simmering liquid to yield moist, silky flakes.',
    milestones: [
      'Simmer water with wine, onion, lemon, and dill to build bouillon.',
      'Maintain water temperature strictly between 165°F and 175°F.',
      'Lower salmon fillets gently so they are fully submerged.',
      'Poach for 6 minutes, lift gently with a slotted spatula.'
    ]
  },
  {
    id: 'artisan-sourdough',
    name: 'Classic Artisan Sourdough Boule',
    techniqueId: 'breadmaking',
    difficulty: 'Hard',
    cuisine: 'Italian',
    requiredMastery: 70,
    isCompleted: false,
    xpReward: 400,
    description: 'Baking structural sourdough bread utilizing fermentation cycles, stretch-and-folds, and steam baking.',
    milestones: [
      'Mix active sourdough starter with flour and water for autolyse.',
      'Knead and perform stretch-and-fold cycles every 30 minutes.',
      'Ferment dough until airy, shape into a tight round boule.',
      'Preheat Dutch oven to 450°F, score top of dough, bake covered.'
    ]
  },
  {
    id: 'blanched-green-beans',
    name: 'Ice-Blanched Green Beans',
    techniqueId: 'blanching',
    difficulty: 'Easy',
    cuisine: 'Global',
    requiredMastery: 30,
    isCompleted: false,
    xpReward: 150,
    description: 'Briefly boiling green beans in heavily salted water, then locking in color and crunch with a freezing ice bath.',
    milestones: [
      'Bring large pot of water to rolling boil, salt heavily.',
      'Prepare large glass bowl filled with water and ice cubes.',
      'Drop trimmed beans in boiling water, cook for exactly 2 minutes.',
      'Plunge beans immediately into the ice bath to halt cooking.'
    ]
  },
  {
    id: 'duck-breast',
    name: 'Crispy Skin-On Duck Breast',
    techniqueId: 'pan-frying',
    difficulty: 'Hard',
    cuisine: 'Japanese',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 300,
    description: 'Pan-frying challenge: rendering thick duck fat starting from a cold pan to yield potato-chip-crispy skin.',
    milestones: [
      'Score duck breast skin in a crosshatch pattern without cutting flesh.',
      'Lay duck skin-down in a cold skillet; turn heat to medium-low.',
      'Render fat slowly for 8-10 minutes, spooning away excess oil.',
      'Flip breast and sear flesh side for 3 minutes for medium-rare.'
    ]
  },
  {
    id: 'kimchi',
    name: 'Traditional Cabbage Kimchi',
    techniqueId: 'fermentation',
    difficulty: 'Hard',
    cuisine: 'Korean',
    requiredMastery: 60,
    isCompleted: false,
    xpReward: 300,
    description: 'Fermenting salted Napa cabbage with red chili paste, garlic, and ginger to create a sour probiotic condiment.',
    milestones: [
      'Salt cabbage leaves thoroughly, draw out water for 2 hours.',
      'Blend gochugaru (chili), ginger, garlic, and fish sauce into paste.',
      'Thoroughly coat cabbage leaves with spice paste.',
      'Pack tightly into jar, submerge in brine, ferment at room temp 3 days.'
    ]
  },
  {
    id: 'balsamic-reduction',
    name: 'Glossy Balsamic Glaze Reduction',
    techniqueId: 'reduction',
    difficulty: 'Easy',
    cuisine: 'French',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 200,
    description: 'Evaporating vinegar in a shallow pan to concentrate sugars into a sweet, glossy, thick drizzle glaze.',
    milestones: [
      'Pour balsamic vinegar into a wide, shallow skillet.',
      'Simmer actively uncovered over medium-high heat.',
      'Watch volume reduce by half, stirring to prevent scorching.',
      'Confirm sauce coats the back of a spoon (nappe test).'
    ]
  },
  {
    id: 'veal-stock',
    name: 'Rich Brown Veal Stock',
    techniqueId: 'stock-making',
    difficulty: 'Hard',
    cuisine: 'Global',
    requiredMastery: 50,
    isCompleted: false,
    xpReward: 300,
    description: 'Roasting bones and roasting vegetables, followed by a slow, gentle 8-hour extraction simmering pot to extract gelatins.',
    milestones: [
      'Roast veal bones in oven at 400°F until dark brown.',
      'Roast mirepoix vegetables in fat, transfer both to stockpot.',
      'Cover pot with cold water and bring to bare simmer (180°F).',
      'Simmer low for 8 hours skimming impurities, strain gently.'
    ]
  }
];

export class CookSkillDatabase extends Dexie {
  techniques!: Table<Technique>;
  sessions!: Table<PracticeSession>;
  capstoneRecipes!: Table<CapstoneRecipe>;
  schedules!: Table<ScheduledDrill>;

  constructor() {
    super('CookSkillDatabase');
    this.version(2).stores({
      techniques: 'id, name, category, mastery, createdAt, cuisine',
      sessions: 'id, techniqueId, completedAt, practiceType',
      capstoneRecipes: 'id, name, techniqueId, requiredMastery, isCompleted'
    });
    this.version(3).stores({
      techniques: 'id, name, category, mastery, createdAt, cuisine, nextReviewAt',
      sessions: 'id, techniqueId, completedAt, practiceType',
      capstoneRecipes: 'id, name, techniqueId, requiredMastery, isCompleted',
      schedules: 'id, techniqueId, plannedAt, completed'
    });
  }
}

export const db = new CookSkillDatabase();

db.on('populate', () => {
  db.techniques.bulkAdd(CORE_TECHNIQUES);
  db.capstoneRecipes.bulkAdd(DEFAULT_CAPSTONE_RECIPES);
});
