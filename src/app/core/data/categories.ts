import { Category } from '../models';

export const CATEGORIES: Category[] = [
  { id: 1, name: 'Knitwear', blurb: 'Cable, rib and fine-gauge knits for cool mornings.' },
  { id: 2, name: 'Tops & Shirts', blurb: 'Clean tees, crisp poplin and easy layers.' },
  { id: 3, name: 'Dresses', blurb: 'Fluid shapes that move with you.' },
  { id: 4, name: 'Outerwear', blurb: 'Coats and jackets cut to last more than a season.' },
  { id: 5, name: 'Denim', blurb: 'Rigid cotton denim in straight, honest cuts.' },
  { id: 6, name: 'Accessories', blurb: 'Leather pieces to finish the look.' },
];

export const categoryById = (id: number | null | undefined) => CATEGORIES.find(c => c.id === id);
