export const SITE = {
  signature: 'Maison',
  tagline: 'Considered clothing for every season.',
  support_email: 'hello@maison.example',
  paymentNotice: 'No card details are taken here. Payment is arranged once your order is confirmed.',
};

export interface NavLink { label: string; path: string; query?: Record<string, string> }

export interface NavColumn { title: string; links: NavLink[] }

export interface NavGroup {
  label: string;
  path?: string;
  panel?: 'mega' | 'menu';
  columns?: NavColumn[];
  matches?: string[];
  featureCollectionId?: number;
}

export const HEADER_NAV: NavGroup[] = [
  {
    label: 'Shop',
    panel: 'mega',
    matches: ['/shop', '/product'],
    featureCollectionId: 1,
    columns: [
      {
        title: 'Shop',
        links: [
          { label: 'New in', path: '/shop', query: { sort: 'new' } },
          { label: 'All clothing', path: '/shop' },
          { label: 'Women', path: '/shop', query: { gender: 'women' } },
          { label: 'Men', path: '/shop', query: { gender: 'men' } },
          { label: 'Sale', path: '/shop', query: { sale: 'true' } },
        ],
      },
      { title: 'Category', links: [] },
    ],
  },
  { label: 'Collections', path: '/collections', matches: ['/collections'] },
  { label: 'Our story', path: '/about', matches: ['/about'] },
  {
    label: 'Help',
    panel: 'menu',
    matches: ['/delivery-returns', '/faq', '/contact'],
    columns: [
      {
        title: 'Help',
        links: [
          { label: 'Delivery & returns', path: '/delivery-returns' },
          { label: 'Size guide', path: '/size-guide' },
          { label: 'FAQ', path: '/faq' },
          { label: 'Contact us', path: '/contact' },
        ],
      },
    ],
  },
];

export const FOOTER_NAV: { title: string; links: NavLink[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'All clothing', path: '/shop' },
      { label: 'Women', path: '/shop', query: { gender: 'women' } },
      { label: 'Men', path: '/shop', query: { gender: 'men' } },
      { label: 'Collections', path: '/collections' },
      { label: 'Sale', path: '/shop', query: { sale: 'true' } },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Delivery & returns', path: '/delivery-returns' },
      { label: 'Size guide', path: '/size-guide' },
      { label: 'FAQ', path: '/faq' },
      { label: 'Contact us', path: '/contact' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our story', path: '/about' },
      { label: 'Collections', path: '/collections' },
      { label: 'Privacy policy', path: '/privacy' },
      { label: 'Terms of sale', path: '/terms' },
    ],
  },
];
