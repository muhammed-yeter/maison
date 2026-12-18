import { Collection } from '../models';
import { sampleImage } from './sample-image';

export const COLLECTIONS: Collection[] = [
  {
    id: 1, name: 'The Quiet Season', kicker: 'Autumn–Winter 2026',
    intro: 'Soft knits and long coats in oat, moss and camel. Pieces made to be worn on repeat.',
    story: [
      'We started with the coats: long, generous shapes in wool and cotton gabardine that sit easily over everything else.',
      'Underneath, the knits do the work. A cable vest, a fine merino roll-neck and a heavy overshirt make the layers you reach for every morning.',
    ],
    hero: { src: sampleImage('hero-quiet-season.jpg'), alt: 'Two models in stone-coloured coats against a clear blue-grey sky', width: 1920, height: 841 },
    product_ids: [14, 16, 1, 10, 9],
  },
  {
    id: 2, name: 'Soft Tailoring', kicker: 'The edit',
    intro: 'Blazers and shirts with a gentler line. Structure where you want it, ease everywhere else.',
    story: [
      'Tailoring without the stiffness. Shoulders are soft, linings are light and every piece works with denim as well as trousers.',
      'Start with the black blazer, then add a crisp poplin shirt or a fine scoop-neck knit.',
    ],
    hero: { src: sampleImage('editorial-soft-tailoring.jpg'), alt: 'Two models in relaxed pinstripe blazers in warm afternoon light', width: 1100, height: 1075 },
    product_ids: [6, 15, 8, 13],
  },
  {
    id: 3, name: 'City Layers', kicker: 'The edit',
    intro: 'Clean basics and a few strong outer layers for days that start early and end late.',
    story: [
      'A good white tee, straight jeans and one coat that does everything. The rest is detail.',
      'Every piece here is designed to layer with the others, so the edit works as a full wardrobe for the week.',
    ],
    hero: { src: sampleImage('editorial-city-layers.jpg'), alt: 'Two models in pale grey suits in front of a ribbed metal wall', width: 1600, height: 748 },
    product_ids: [4, 7, 12, 14, 18, 6],
  },
  {
    id: 4, name: 'Golden Hour', kicker: 'The edit',
    intro: 'Warm tones, fluid fabrics and leather that catches the evening light.',
    story: [
      'Made for long evenings: a floral midi, a relaxed matching set and a bag that goes from desk to dinner.',
    ],
    hero: { src: sampleImage('editorial-golden-hour.jpg'), alt: 'Model in a brown check blazer leaning against a pale wall', width: 1240, height: 883 },
    product_ids: [5, 2, 17, 11],
  },
];

export const collectionById = (id: number | null | undefined) => COLLECTIONS.find(c => c.id === id);
