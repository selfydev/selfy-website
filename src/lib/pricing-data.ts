// Single source of truth for packages and add-ons (net prices, Selfy is not VAT registered).
// Used by the homepage pricing section, the pricing page and the service pages.

export interface PricingTier {
  name: string;
  description: string;
  price: number;
  /** Shown before the price, for example "From". */
  prefix?: string;
  /** Shown under the price. */
  unit: string;
  features: string[];
  highlighted?: boolean;
  cta: string;
}

export const SETUP_NOTE =
  "Setup takes 30 minutes and is counted inside your booking hours. Travel within Greater London is included.";

export const privateTiers: PricingTier[] = [
  {
    name: "Classic",
    description: "Digital by default, for intimate gatherings",
    price: 495,
    unit: "3 hours",
    features: ["3 hours, setup included", "On-site attendant", "Digital gallery", "Branded design"],
    cta: "Get started",
  },
  {
    name: "Signature",
    description: "Classic plus a sequin backdrop",
    price: 595,
    unit: "4 hours",
    features: [
      "4 hours, setup included",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
      "Sequin backdrop",
    ],
    highlighted: true,
    cta: "Get started",
  },
  {
    name: "Ultimate",
    description: "Signature plus guest book and prints",
    price: 745,
    unit: "5 hours",
    features: [
      "5 hours, setup included",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
      "Sequin backdrop",
      "Guest book",
      "Unlimited prints",
    ],
    cta: "Get started",
  },
  {
    name: "Build your own",
    description: "Start simple and add what you need",
    price: 495,
    prefix: "From",
    unit: "3 hours, then £100 an hour",
    features: [
      "3 hours, setup included",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
      "Add any extras below",
    ],
    cta: "Get a quote",
  },
];

export const corporateTiers: PricingTier[] = [
  {
    name: "Half Day",
    description: "For launches, mixers and shorter events",
    price: 795,
    unit: "up to 4 hours",
    features: [
      "Up to 4 hours, setup included",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
    ],
    cta: "Get a quote",
  },
  {
    name: "Corporate Day",
    description: "A full working day on site",
    price: 1095,
    unit: "up to 8 hours",
    features: [
      "Up to 8 hours, setup included",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
    ],
    highlighted: true,
    cta: "Get a quote",
  },
  {
    name: "Brand Activation",
    description: "Corporate Day with the full brand package",
    price: 1295,
    unit: "up to 8 hours",
    features: [
      "Everything in Corporate Day",
      "Booth wrap",
      "Data capture",
      "Unlimited prints",
      "Post-event report",
    ],
    cta: "Get a quote",
  },
  {
    name: "Exhibition",
    description: "For stands and trade shows",
    price: 895,
    unit: "a day, for 2 or more days in a row",
    features: [
      "Daily rate for 2 or more days in a row",
      "On-site attendant",
      "Digital gallery",
      "Branded design",
    ],
    cta: "Get a quote",
  },
  {
    name: "Enterprise",
    description: "Several booths or sites",
    price: 2495,
    prefix: "From",
    unit: "quoted for your event",
    features: [
      "Multiple booths or sites",
      "Quoted around your event",
      "Dedicated event manager",
      "Branded design",
    ],
    cta: "Contact us",
  },
];

export interface AddOn {
  name: string;
  price: string;
  description: string;
}

export const addOns: AddOn[] = [
  {
    name: "Unlimited prints",
    price: "£150",
    description:
      "Prints are not included by default, as the service is mainly digital. Add unlimited prints to any event length.",
  },
  {
    name: "Sequin backdrop",
    price: "£30",
    description: "A sequin backdrop behind the booth. Included in Signature and Ultimate.",
  },
  {
    name: "Guest book",
    price: "£50",
    description: "A guest book for prints and messages. Included in Ultimate.",
  },
  {
    name: "Data capture",
    price: "£95",
    description: "Collect guest details at the booth. Included in Brand Activation.",
  },
  {
    name: "Booth wrap",
    price: "£150",
    description: "Your branding on the booth itself. Included in Brand Activation.",
  },
  {
    name: "Extra hour",
    price: "£100",
    description: "Extend any private booking by an hour, subject to availability.",
  },
];
