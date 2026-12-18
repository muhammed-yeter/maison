import { ShopContent } from '../models';

export const SHOP_CONTENT_FALLBACK: ShopContent = {
  "pages": {
    "about": {
      "eyebrow": "Our story",
      "title": "Clothes made to be kept",
      "intro": "{store_name} started with a simple idea: fewer, better pieces that you reach for every week, season after season.",
      "sections": [
        {
          "heading": "How we design",
          "body": [
            "Each collection starts with fabric. We choose wool, cotton and leather for how they wear in, then cut shapes that work together, so a new piece fits with what you already own.",
            "We release small collections a few times a year rather than a constant stream of new stock."
          ]
        },
        {
          "heading": "What we care about",
          "list": [
            "Natural and recycled fibres wherever they perform well.",
            "Honest pricing, with sales kept to the end of each season.",
            "Repairs and care advice so pieces last longer."
          ]
        },
        {
          "heading": "Get in touch",
          "body": [
            "Questions, feedback or a styling request? Write to us at {support_email} or use the contact form."
          ]
        }
      ]
    },
    "delivery-returns": {
      "eyebrow": "Help",
      "title": "Delivery & returns",
      "intro": "Free standard delivery on orders over {free_shipping_from}, and {returns_days} days to return anything that isn't right.",
      "sections": [
        {
          "heading": "Delivery options",
          "list": [
            "Standard delivery: 3 to 5 working days, {standard_delivery}, free over {free_shipping_from}.",
            "Express delivery: 1 to 2 working days, {express_delivery}.",
            "Orders placed before 1 pm on a working day leave the same day."
          ]
        },
        {
          "heading": "Returns",
          "body": [
            "You have {returns_days} days from delivery to return unworn items with their tags attached. Refunds go back to the original payment method within 5 working days of the return arriving.",
            "Items marked final sale cannot be returned."
          ]
        },
        {
          "heading": "Cancelling an order",
          "body": [
            "While an order is still waiting to be prepared, you can cancel it yourself from Orders in your account. Once we start preparing it, contact us and we'll do our best."
          ]
        },
        {
          "heading": "Exchanges",
          "body": [
            "Need another size? Start a return and place a new order, so the size you want is held for you straight away."
          ]
        }
      ]
    },
    "faq": {
      "eyebrow": "Help",
      "title": "Frequently asked questions",
      "intro": "Quick answers to the questions we hear most.",
      "accordion": true,
      "sections": [
        {
          "heading": "How do I find my size?",
          "body": [
            "Each product page links to the size guide. If you are between sizes, the product reviews often say whether a piece runs large or small."
          ]
        },
        {
          "heading": "When will my order arrive?",
          "body": [
            "Standard delivery takes 3 to 5 working days and express 1 to 2. Orders over {free_shipping_from} ship free with standard delivery."
          ]
        },
        {
          "heading": "Can I change or cancel my order?",
          "body": [
            "You can cancel an order yourself from Orders in your account while it is waiting to be prepared. After that, contact us and we will do our best."
          ]
        },
        {
          "heading": "Do you have discount codes?",
          "body": [
            "Sometimes. If you have one, enter it at checkout and the discount shows before you place your order."
          ]
        },
        {
          "heading": "How do I return something?",
          "body": [
            "You have {returns_days} days from delivery. Items must be unworn with tags attached."
          ]
        },
        {
          "heading": "Do you ship internationally?",
          "body": [
            "Yes, to most countries in Europe and North America. Delivery times and costs are shown at checkout."
          ]
        },
        {
          "heading": "How should I care for wool?",
          "body": [
            "Hand wash cold, press out the water in a towel and dry flat. Air knitwear between wears rather than washing often."
          ]
        }
      ]
    },
    "privacy": {
      "eyebrow": "Policies",
      "title": "Privacy policy",
      "intro": "This page explains what we keep about you when you shop with us, and why.",
      "updated": "December 2026",
      "sections": [
        {
          "heading": "What is stored",
          "list": [
            "Your account details: name, email, phone and saved addresses.",
            "Your bag, wishlist and orders, so you can pick up where you left off and follow your deliveries.",
            "Messages you send us through the contact form, and our replies.",
            "Reviews you write, with your first name and the first letter of your last name.",
            "No payment card details. We never ask for them on this site."
          ]
        },
        {
          "heading": "How we use it",
          "body": [
            "Only to run your account, deliver your orders and answer your messages. We send newsletters only if you ask for them."
          ]
        },
        {
          "heading": "Your choices",
          "body": [
            "You can change your details in your account at any time. Contact us to see, correct or delete what we keep about you."
          ]
        }
      ]
    },
    "terms": {
      "eyebrow": "Policies",
      "title": "Terms of sale",
      "intro": "These terms apply to every order placed on this site.",
      "updated": "December 2026",
      "sections": [
        {
          "heading": "Prices",
          "body": [
            "Prices are shown in the currency at checkout and include any taxes. Delivery charges are shown at checkout before you place an order."
          ]
        },
        {
          "heading": "Discount codes",
          "body": [
            "One code per order. A code may have dates, a minimum spend or a limit on how often it can be used, and it can't be exchanged for cash."
          ]
        },
        {
          "heading": "Orders",
          "body": [
            "An order is confirmed once it appears in your account with its order number. We may cancel an order if an item turns out to be unavailable, and would refund you in full."
          ]
        },
        {
          "heading": "Returns",
          "body": [
            "See Delivery & returns for the {returns_days}-day returns policy."
          ]
        }
      ]
    },
    "size-guide": {
      "eyebrow": "Help",
      "title": "Size guide",
      "intro": "All measurements are body measurements in centimetres. If you are between sizes, go up for a relaxed fit and down for a closer one.",
      "sections": [
        {
          "heading": "How to measure",
          "list": [
            "Bust or chest: around the fullest part, keeping the tape level.",
            "Waist: around the narrowest part of your natural waist.",
            "Hip: around the fullest part of your hips, feet together.",
            "Inside leg: from the top of your inner thigh to the floor."
          ]
        }
      ]
    }
  },
  "size_guide": [
    {
      "key": "women",
      "title": "Women",
      "caption": "Women's sizes",
      "headers": [
        "Size",
        "UK",
        "EU",
        "US",
        "Bust (cm)",
        "Waist (cm)",
        "Hip (cm)"
      ],
      "rows": [
        [
          "XS",
          "6",
          "34",
          "2",
          "80",
          "62",
          "88"
        ],
        [
          "S",
          "8",
          "36",
          "4",
          "84",
          "66",
          "92"
        ],
        [
          "M",
          "10",
          "38",
          "6",
          "88",
          "70",
          "96"
        ],
        [
          "L",
          "12",
          "40",
          "8",
          "94",
          "76",
          "102"
        ],
        [
          "XL",
          "14",
          "42",
          "10",
          "100",
          "82",
          "108"
        ]
      ]
    },
    {
      "key": "men",
      "title": "Men",
      "caption": "Men's sizes",
      "headers": [
        "Size",
        "Chest (cm)",
        "Waist (cm)",
        "Sleeve (cm)"
      ],
      "rows": [
        [
          "XS",
          "86",
          "72",
          "61"
        ],
        [
          "S",
          "92",
          "78",
          "62"
        ],
        [
          "M",
          "98",
          "84",
          "63"
        ],
        [
          "L",
          "104",
          "90",
          "64"
        ],
        [
          "XL",
          "110",
          "96",
          "65"
        ]
      ]
    },
    {
      "key": "denim",
      "title": "Denim",
      "caption": "Denim waist sizes",
      "headers": [
        "Waist size",
        "Waist (cm)",
        "Hip (cm)",
        "Inside leg (cm)"
      ],
      "rows": [
        [
          "26",
          "66",
          "92",
          "78"
        ],
        [
          "28",
          "71",
          "97",
          "78"
        ],
        [
          "30",
          "76",
          "102",
          "79"
        ],
        [
          "32",
          "81",
          "107",
          "79"
        ],
        [
          "34",
          "86",
          "112",
          "80"
        ]
      ]
    }
  ],
  "home": {
    "hero": { "is_active": true, "collection_id": 1 },
    "feature": { "is_active": true, "collection_id": 2 }
  }
};
