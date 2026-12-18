import { Product, ProductImage, Review, withFinalPrices } from '../models';
import { sampleImage } from './sample-image';

const portrait = (file: string, alt: string): ProductImage => ({ src: sampleImage(file), alt, width: 704, height: 956 });
const banner = (file: string, alt: string): ProductImage => ({ src: sampleImage(file), alt, width: 688, height: 860 });
const catLarge = (file: string, alt: string): ProductImage => ({ src: sampleImage(file), alt, width: 627, height: 814 });
const catSquare = (file: string, alt: string): ProductImage => ({ src: sampleImage(file), alt, width: 460, height: 495 });
const catWide = (file: string, alt: string): ProductImage => ({ src: sampleImage(file), alt, width: 627, height: 465 });

const review = (author: string, rating: number, title: string, body: string, date: string): Review => ({ author, rating, title, body, date });

const LETTER = ['XS', 'S', 'M', 'L', 'XL'];
const WAIST = ['26', '28', '30', '32', '34'];

type SampleProduct = Omit<Product, 'final_price' | 'discount_type' | 'discount_amount'> & Partial<Pick<Product, 'discount_type' | 'discount_amount'>>;

const SAMPLE: SampleProduct[] = [
  {
    id: 1, name: 'Cable Knit Vest', category_id: 1, gender: 'women',
    price: 89, colour: { name: 'Oat', hex: '#d9cbb3' }, sizes: LETTER, sold_out: ['XS'],
    variants: [{ name: 'Charcoal', hex: '#4a4846', sold_out: ['XS', 'XL'] }, { name: 'Ecru', hex: '#efe8da', sold_out: [] }],
    images: [portrait('product-item-1.jpg', 'Model wearing an oat cable knit vest over a white shirt')],
    description: 'A sleeveless V-neck vest in a chunky cable stitch. Layer it over shirts now and on its own when it warms up.',
    details: ['70% wool, 30% recycled polyamide', 'Relaxed fit, hits at the hip', 'Ribbed neckline, armholes and hem'],
    care: 'Hand wash cold and dry flat.', collections: [1], rating: 4.6, is_new: true,
    reviews: [
      review('Selin K.', 5, 'Better in person', 'The cable is deep and the wool feels soft, not scratchy. I sized down for a neater fit.', '2026-10-21'),
      review('Hannah P.', 4, 'Warm and easy', 'Lovely colour. It runs a little roomy around the arms.', '2026-11-02'),
    ],
  },
  {
    id: 2, name: 'Ribbed Tank & Wide Trousers', category_id: 2, gender: 'women',
    price: 120, colour: { name: 'Bone', hex: '#ece6da' }, sizes: LETTER, sold_out: [],
    images: [portrait('product-item-2.jpg', 'Model in a fitted ribbed tank and high-waisted wide-leg trousers')],
    description: 'A matching set: a close-fitting ribbed tank and high-waisted trousers with a soft, wide leg.',
    details: ['Tank: 95% cotton, 5% elastane', 'Trousers: 100% lyocell', 'Elasticated back waist'],
    care: 'Machine wash at 30°C. Cool iron.', collections: [4], rating: 4.4,
    reviews: [review('Ayşe D.', 4, 'Comfortable all day', 'The trousers drape beautifully. The tank is quite fitted, so size up if you are between sizes.', '2026-09-14')],
  },
  {
    id: 3, name: 'Cropped Sports Top', category_id: 2, gender: 'women',
    price: 38, colour: { name: 'Black', hex: '#1b1b1b' }, sizes: LETTER, sold_out: ['L'],
    variants: [{ name: 'Sage', hex: '#a3ad97', sold_out: ['XS'] }],
    images: [portrait('product-item-3.jpg', 'Model wearing a cropped black sports top')],
    description: 'A supportive cropped top in a smooth, quick-drying stretch fabric.',
    details: ['78% recycled polyamide, 22% elastane', 'Medium support', 'Removable pads'],
    care: 'Machine wash cold. Do not tumble dry.', collections: [], rating: 4.2,
    reviews: [review('Mia R.', 4, 'Stays put', 'Good support for yoga and runs. The band is snug at first.', '2026-08-30')],
  },
  {
    id: 4, name: 'Classic White Tee', category_id: 2, gender: 'unisex',
    price: 32, colour: { name: 'White', hex: '#fbfbf8' }, sizes: LETTER, sold_out: [],
    images: [portrait('product-item-4.jpg', 'Model in a plain white crew-neck T-shirt')],
    description: 'A heavyweight cotton T-shirt with a clean crew neck that keeps its shape wash after wash.',
    details: ['100% organic cotton, 220 gsm', 'Regular fit', 'Pre-shrunk'],
    care: 'Machine wash at 30°C inside out.', collections: [3], rating: 4.8,
    reviews: [
      review('Deniz A.', 5, 'The one', 'Thick enough that it is not see-through. I bought three.', '2026-07-12'),
      review('Tom W.', 5, 'Perfect basic', 'True to size and the collar has not stretched.', '2026-10-05'),
    ],
  },
  {
    id: 5, name: 'Floral Midi Dress', category_id: 3, gender: 'women',
    price: 135, colour: { name: 'Garden print', hex: '#7d8b63' }, sizes: LETTER, sold_out: ['M'],
    images: [portrait('product-item-5.jpg', 'Model wearing a floral print midi dress')],
    description: 'A floaty midi dress in a small floral print, with a fitted waist and a soft flared skirt.',
    details: ['100% viscose', 'Fully lined', 'Concealed side zip'],
    care: 'Hand wash or dry clean.', collections: [4], rating: 4.7,
    reviews: [review('Elif S.', 5, 'Wedding guest win', 'So many compliments. The lining makes it hang really well.', '2026-06-20')],
  },
  {
    id: 6, name: 'Tailored Black Blazer', category_id: 4, gender: 'women',
    price: 250, discount_type: 'price', discount_amount: 51, colour: { name: 'Black', hex: '#161616' }, sizes: LETTER, sold_out: [],
    images: [portrait('product-item-6.jpg', 'Model in a single-breasted black tailored blazer')],
    description: 'A single-breasted blazer with soft shoulders and a nipped waist. Wear it with denim or the matching trousers.',
    details: ['64% wool, 34% polyester, 2% elastane', 'Half lined', 'Two flap pockets'],
    care: 'Dry clean only.', collections: [2, 3], rating: 4.5,
    reviews: [review('Zeynep T.', 5, 'Sharp but comfortable', 'Fits like it was made for me. Great value on sale.', '2026-11-18')],
  },
  {
    id: 7, name: 'Straight Light Jeans', category_id: 5, gender: 'women',
    price: 95, colour: { name: 'Light wash', hex: '#a9bfd3' }, sizes: WAIST, sold_out: ['34'],
    images: [portrait('product-item-7.jpg', 'Model wearing light-wash straight-leg jeans')],
    description: 'High-rise jeans with a straight leg in rigid cotton denim that softens with wear.',
    details: ['100% cotton denim, 12 oz', 'High rise, full length', 'Five-pocket styling'],
    care: 'Wash rarely, cold and inside out.', collections: [3], rating: 4.3,
    reviews: [review('Lara M.', 4, 'Classic shape', 'Stiff at first, perfect after a week. Take your usual size.', '2026-10-09')],
  },
  {
    id: 8, name: 'White Poplin Shirt', category_id: 2, gender: 'women',
    price: 72, colour: { name: 'White', hex: '#f8f7f3' }, sizes: LETTER, sold_out: [],
    images: [portrait('product-item-8.jpg', 'Model in a crisp white oversized poplin shirt')],
    description: 'An oversized shirt in crisp cotton poplin with a dropped shoulder and a long back hem.',
    details: ['100% cotton poplin', 'Oversized fit', 'Mother-of-pearl buttons'],
    care: 'Machine wash at 40°C. Iron while damp.', collections: [2], rating: 4.6,
    reviews: [review('Ece Y.', 5, 'Crisp and cool', 'Looks expensive. It does need ironing.', '2026-09-03')],
  },
  {
    id: 9, name: 'Cream Overshirt', category_id: 4, gender: 'men',
    price: 110, colour: { name: 'Cream', hex: '#e9e1cf' }, sizes: LETTER, sold_out: ['XS', 'XL'],
    images: [portrait('product-item-9.jpg', 'Model wearing a cream heavy cotton overshirt')],
    description: 'A heavy cotton twill overshirt that works as a light jacket, with two chest pockets.',
    details: ['100% cotton twill', 'Boxy fit', 'Corozo buttons'],
    care: 'Machine wash at 30°C.', collections: [1], rating: 4.4, is_new: true,
    reviews: [review('Mert O.', 4, 'Great layer', 'Thick and well made. Slightly short in the sleeve for me.', '2026-11-11')],
  },
  {
    id: 10, name: 'Green Turtleneck Sweater', category_id: 1, gender: 'men',
    price: 115, colour: { name: 'Moss', hex: '#56604a' }, sizes: LETTER, sold_out: [],
    images: [portrait('product-item-10.jpg', 'Model wearing a moss green turtleneck sweater')],
    description: 'A fine merino roll-neck that is warm without bulk. Tuck it in or wear it loose.',
    details: ['100% extra-fine merino wool', 'Regular fit', 'Fully fashioned seams'],
    care: 'Hand wash cold and dry flat.', collections: [1], rating: 4.9,
    reviews: [review('Emre B.', 5, 'Softest knit I own', 'No itch at all. The colour is richer in person.', '2026-10-28')],
  },
  {
    id: 11, name: 'Leather Bucket Bag', category_id: 6, gender: 'women',
    price: 185, colour: { name: 'Tan', hex: '#a26f45' }, sizes: ['One size'], sold_out: [],
    variants: [{ name: 'Black', hex: '#1a1a1a', sold_out: [] }],
    images: [
      catLarge('cat-large-item3.jpg', 'Tan leather bucket bag carried on the shoulder'),
      catSquare('cat-item3.jpg', 'Close view of the tan leather bucket bag'),
      catWide('cat-sm-item3.jpg', 'Tan leather bucket bag styled with a light outfit'),
    ],
    description: 'A structured bucket bag in vegetable-tanned leather, with a drawstring top and adjustable strap.',
    details: ['100% leather, suede lined', 'H 26 cm × W 22 cm × D 14 cm', 'Inner zip pocket'],
    care: 'Wipe clean. Store in the dust bag.', collections: [4], rating: 4.7,
    reviews: [review('Naz G.', 5, 'Ages beautifully', 'The leather is already softening. Fits a lot more than you would think.', '2026-08-19')],
  },
  {
    id: 12, name: 'Black Ringer Tee', category_id: 2, gender: 'men',
    price: 36, colour: { name: 'Black', hex: '#1a1a1a' }, sizes: LETTER, sold_out: [],
    images: [
      catLarge('cat-large-item1.jpg', 'Model wearing a black ringer T-shirt'),
      catSquare('cat-item1.jpg', 'Close view of the black ringer T-shirt'),
    ],
    description: 'A soft jersey tee with contrast ribbing at the neck and sleeves.',
    details: ['100% cotton jersey', 'Regular fit', 'Ribbed trims'],
    care: 'Machine wash at 30°C.', collections: [3], rating: 4.3,
    reviews: [review('Can E.', 4, 'Nice weight', 'Good everyday tee. Shrank a touch in the dryer, so air dry it.', '2026-07-27')],
  },
  {
    id: 13, name: 'Scoop Neck Knit Top', category_id: 1, gender: 'women',
    price: 68, colour: { name: 'Stone', hex: '#cfc6b8' }, sizes: LETTER, sold_out: ['S'],
    variants: [{ name: 'Black', hex: '#1c1c1c', sold_out: ['M'] }],
    images: [
      catLarge('cat-large-item2.jpg', 'Model wearing a stone-coloured scoop neck knit top'),
      catSquare('cat-item2.jpg', 'Close view of the stone scoop neck knit top'),
    ],
    description: 'A fine-gauge knit with a low scoop neck and long, slim sleeves.',
    details: ['55% cotton, 45% modal', 'Slim fit', 'Lightweight knit'],
    care: 'Machine wash on a wool cycle.', collections: [2], rating: 4.5,
    reviews: [review('Irem L.', 5, 'Elegant basic', 'Looks great with tailored trousers. Slightly sheer in the light.', '2026-09-22')],
  },
  {
    id: 14, name: 'Oversized Trench Coat', category_id: 4, gender: 'women',
    price: 260, colour: { name: 'Sand', hex: '#c8b08a' }, sizes: LETTER, sold_out: [],
    variants: [{ name: 'Black', hex: '#1d1d1d', sold_out: ['XS', 'S'], price: 275 }],
    images: [banner('banner-image-1.jpg', 'Model in a long oversized trench coat')],
    description: 'A long double-breasted trench in water-resistant cotton gabardine, with a removable belt.',
    details: ['100% cotton gabardine, water-resistant finish', 'Oversized fit, mid-calf length', 'Storm flap and buckled cuffs'],
    care: 'Dry clean only.', collections: [3, 1], rating: 4.8, is_new: true,
    reviews: [review('Pelin H.', 5, 'Worth it', 'Proper weight and it really does keep the rain off.', '2026-11-25')],
  },
  {
    id: 15, name: 'Check Wool Blazer', category_id: 4, gender: 'women',
    price: 230, discount_type: 'price', discount_amount: 41, colour: { name: 'Brown check', hex: '#7a5a43' }, sizes: LETTER, sold_out: ['XL'],
    images: [banner('banner-image-2.jpg', 'Model wearing a brown check wool blazer')],
    description: 'A relaxed single-breasted blazer in a brushed wool check.',
    details: ['80% wool, 20% polyamide', 'Relaxed fit', 'Fully lined'],
    care: 'Dry clean only.', collections: [2], rating: 4.4,
    reviews: [review('Gizem C.', 4, 'Cosy tailoring', 'Warm enough for autumn on its own. Sleeves are long.', '2026-10-15')],
  },
  {
    id: 16, name: 'Camel Cape Coat', category_id: 4, gender: 'women',
    price: 300, discount_type: 'percentage', discount_amount: 20, colour: { name: 'Camel', hex: '#b88a5a' }, sizes: ['XS', 'S', 'M', 'L'], sold_out: [],
    images: [banner('banner-image-5.jpg', 'Model in a camel wool cape coat')],
    description: 'A wool-blend cape coat with arm slits and a soft, enveloping drape.',
    details: ['70% wool, 30% polyamide', 'One relaxed silhouette', 'Hook-and-eye front'],
    care: 'Dry clean only.', collections: [1], rating: 4.6,
    reviews: [review('Defne U.', 5, 'Statement piece', 'Feels luxurious. Best over a fine knit.', '2026-11-30')],
  },
  {
    id: 17, name: 'Cropped Brown Shirt', category_id: 2, gender: 'women',
    price: 64, colour: { name: 'Chocolate', hex: '#5b3a29' }, sizes: LETTER, sold_out: [],
    images: [banner('banner-image-6.jpg', 'Model wearing a cropped chocolate brown shirt')],
    description: 'A boxy cropped shirt in a soft washed cotton that pairs well with high-waisted trousers.',
    details: ['100% cotton', 'Cropped boxy fit', 'Patch pocket'],
    care: 'Machine wash at 30°C.', collections: [4], rating: 4.2,
    reviews: [review('Asya N.', 4, 'Great colour', 'Short on me, so works best with high-rise bottoms.', '2026-08-08')],
  },
  {
    id: 18, name: 'Shearling Collar Jacket', category_id: 4, gender: 'men',
    price: 230, colour: { name: 'Tobacco', hex: '#6b4a32' }, sizes: LETTER, sold_out: ['XS'],
    images: [banner('banner-image-4.jpg', 'Model in a jacket with a shearling collar')],
    description: 'A suede-finish jacket with a warm shearling-style collar and a cosy quilted lining.',
    details: ['Shell: 100% polyester suede finish', 'Collar: recycled faux shearling', 'Quilted lining'],
    care: 'Specialist clean only.', collections: [3], rating: 4.5,
    reviews: [review('Kerem Ş.', 5, 'Winter staple', 'Warmer than it looks and the collar is very soft.', '2026-12-01')],
  },
];

export const PRODUCTS: Product[] = SAMPLE.map(withFinalPrices);
