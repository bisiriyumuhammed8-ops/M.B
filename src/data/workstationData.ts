export type CapabilityId = 'hardware' | 'programming' | 'networking' | 'support';

export interface CapabilityItem {
  id: CapabilityId;
  index: string;
  title: string;
  summary: string;
  deliverables: string[];
}

export interface PricingTier {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  defaultPrice: string;
  billingNote: string;
  featured?: boolean;
  featuredLabel?: string;
  includes: string[];
}

export interface LaptopModel {
  id: string;
  name: string;
  category: string;
  image: string;
  imageAlt: string;
  defaultPrice: string;
  summary: string;
  specs: string[];
  isCustom?: boolean;
  isNewArrival?: boolean;
}

export interface TrainingProgram {
  id: string;
  title: string;
  ageRange: string;
  defaultPrice: string;
  billingPeriod: string;
  summary: string;
  topics: string[];
}

export const BRAND_NAME = 'M.M TECH';
export const COMPANY_LEGAL_NAME = 'M.M TECH SOLUTION';
export const BRAND_LOGO_URLS = [
  'https://i.imgur.com/GoCaL1c.png',
  'https://i.imgur.com/GoCaL1c.jpg',
  '/favicon.svg',
] as const;
export const DEFAULT_WHATSAPP_NUMBER = '07078187296';
export const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xrpqwklk';
export const COMPANY_ADDRESS = 'No. 7 Sanusi Street, Ijeshatedo, Surulere';
export const COMPANY_FULL_ADDRESS = 'No. 7 Sanusi Street, Ijeshatedo, Surulere, Lagos, Nigeria';
export const GOOGLE_MAPS_DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  COMPANY_FULL_ADDRESS
)}`;

export interface DeliveryZone {
  id: string;
  label: string;
  fee: string;
  eta: string;
  description: string;
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'surulere',
    label: 'Surulere & Ijeshatedo',
    fee: '₦2,500',
    eta: 'Same day (2–5 hrs)',
    description: 'Direct courier dispatch from our No. 7 Sanusi Street office.',
  },
  {
    id: 'lagos-mainland',
    label: 'Lagos Mainland',
    fee: '₦4,000',
    eta: 'Same day / Next day',
    description: 'Yaba, Ikeja, Festac, Isolo, Maryland, and surrounding areas.',
  },
  {
    id: 'lagos-island',
    label: 'Lagos Island',
    fee: '₦5,500',
    eta: 'Same day / Next day',
    description: 'Victoria Island, Ikoyi, Lekki Phase 1, Chevron, and Ajah.',
  },
  {
    id: 'interstate',
    label: 'Outside Lagos (Nationwide)',
    fee: '₦9,500',
    eta: '2–4 business days',
    description: 'Insured protective transit to Abuja, Port Harcourt, Ibadan, and beyond.',
  },
  {
    id: 'pickup',
    label: 'Office Pickup (Surulere)',
    fee: '₦0',
    eta: 'Ready on confirmation',
    description: 'Inspect and collect directly at No. 7 Sanusi Street, Ijeshatedo.',
  },
];

export const DELIVERY_TIME_WINDOWS = [
  'Morning (9:00 AM – 12:00 PM)',
  'Afternoon (12:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 6:30 PM)',
];

export function sanitizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = sanitizePhoneDigits(phone) || sanitizePhoneDigits(DEFAULT_WHATSAPP_NUMBER);
  const encodedText = encodeURIComponent(message.trim());
  return `https://wa.me/${digits}${encodedText ? `?text=${encodedText}` : ''}`;
}

export const SYSTEM_HIGHLIGHTS = [
  {
    label: 'Workstation Architecture',
    value: 'Multi-core compute & ECC memory',
  },
  {
    label: 'Toolchain Integration',
    value: 'Hardware CAD & systems compilers',
  },
  {
    label: 'Fabric Connectivity',
    value: 'Low-latency multi-gigabit switching',
  },
  {
    label: 'Youth Training & Support',
    value: 'Guided computer engineering labs',
  },
] as const;

export const LAPTOP_MODELS: LaptopModel[] = [
  {
    id: 'hp-zbook-studio',
    name: 'HP ZBook Studio G10',
    category: 'HP Mobile Workstation',
    image: '/src/assets/images/hp_zbook_laptop_1796043058923.jpg',
    imageAlt:
      'HP ZBook Studio G10 silver aluminum laptop displaying 3D CAD engineering model on a clean studio desk',
    defaultPrice: '₦450,000',
    summary:
      'Precision HP mobile workstation built for 3D mechanical CAD, hardware simulation, and heavy engineering workloads.',
    specs: [
      '16" anti-glare DreamColor reference display',
      'NVIDIA RTX workstation graphics & Intel Core i9',
      'Dual Thunderbolt 4, USB-A & full-size SD reader',
    ],
  },
  {
    id: 'dell-precision-5680',
    name: 'Dell Precision 5680',
    category: 'Dell Engineering Laptop',
    image: '/src/assets/images/dell_precision_laptop_1796043058207.jpg',
    imageAlt:
      'Dell Precision 5680 aluminum and carbon-fiber laptop displaying systems programming code and PCB layout',
    defaultPrice: '₦520,000',
    summary:
      'Compact Dell engineering laptop with InfinityEdge display tuned for multi-layer PCB routing and systems coding.',
    specs: [
      '16" UHD+ thin-bezel engineering display',
      'ECC / high-bandwidth DDR5 memory & NVMe RAID',
      'Carbon-fiber palmrest & dual USB-C Thunderbolt',
    ],
  },
  {
    id: 'lenovo-thinkpad-x1',
    name: 'Lenovo ThinkPad X1 Carbon',
    category: 'Lenovo Systems & Network',
    image: '/src/assets/images/lenovo_thinkpad_laptop_1796043057963.jpg',
    imageAlt:
      'Lenovo ThinkPad X1 Carbon matte black laptop with red TrackPoint displaying network topology and Linux terminal',
    defaultPrice: '₦340,000',
    summary:
      'Durable carbon-fiber Lenovo ThinkPad favored by Linux systems engineers, network administrators, and field developers.',
    specs: [
      '14" matte anti-glare IPS display & TrackPoint keyboard',
      'Linux-certified hardware with Intel vPro management',
      'USB-A, HDMI 2.1 & dual Thunderbolt 4 ports',
    ],
  },
  {
    id: 'apple-macbook-pro-16',
    name: 'Apple MacBook Pro 16',
    category: 'Apple Developer Workstation',
    image: '/src/assets/images/apple_macbook_pro_1796043060213.jpg',
    imageAlt:
      'Apple MacBook Pro 16 Space Black laptop displaying code editor and system performance metrics',
    defaultPrice: '₦680,000',
    summary:
      'High-efficiency Apple Silicon workstation laptop for full-stack development, compiling, and portable studio workflows.',
    specs: [
      '16.2" Liquid Retina XDR calibrated display',
      'Unified high-memory Apple Silicon architecture',
      'MagSafe 3, HDMI, SDXC & three Thunderbolt ports',
    ],
  },
];

export const TRAINING_PROGRAMS: TrainingProgram[] = [
  {
    id: 'training-junior',
    title: 'Computer Foundations & Logic',
    ageRange: 'Ages 7–10',
    defaultPrice: '₦25,000',
    billingPeriod: 'per month',
    summary:
      'Hands-on introduction to safe computer use, typing fluency, visual coding logic, and creative problem solving.',
    topics: [
      'Computer parts, keyboarding & digital safety',
      'Visual block coding & interactive projects',
      'Small instructor-guided lab cohorts',
    ],
  },
  {
    id: 'training-coding',
    title: 'Programming & Web Builders',
    ageRange: 'Ages 11–14',
    defaultPrice: '₦35,000',
    billingPeriod: 'per month',
    summary:
      'Structured coding classes teaching Python fundamentals, web design, and logical debugging on M.M TECH lab laptops.',
    topics: [
      'Python programming & problem solving',
      'HTML, CSS & interactive web projects',
      'Weekly take-home project reviews',
    ],
  },
  {
    id: 'training-engineering',
    title: 'Hardware & Systems Engineering',
    ageRange: 'Ages 15–18',
    defaultPrice: '₦45,000',
    billingPeriod: 'per month',
    summary:
      'Practical computer engineering track covering PC assembly, basic networking, Linux command line, and hardware diagnostics.',
    topics: [
      'PC hardware assembly & troubleshooting',
      'Networking basics & Linux fundamentals',
      'Certificate of completion & mentor feedback',
    ],
  },
];

export const TRAINING_SCHEDULES = [
  'Weekend Classes (Saturday)',
  'After-School Program (Weekdays)',
  'Holiday Coding & Hardware Bootcamp',
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    id: 'hardware',
    index: '01.',
    title: 'Hardware Design',
    summary:
      'Calibrated compute and graphics acceleration tuned for schematic capture, multi-layer PCB routing, and thermal simulation.',
    deliverables: [
      'High-density schematic & layout acceleration',
      'Signal integrity & thermal modeling workspace',
      'Validated peripheral & oscilloscope I/O buses',
    ],
  },
  {
    id: 'programming',
    index: '02.',
    title: 'Programming',
    summary:
      'Pre-configured toolchains for systems languages, HDL synthesis, and deterministic firmware builds right out of the box.',
    deliverables: [
      'Native C, C++, Rust, and FPGA synthesis suites',
      'Real-time JTAG & hardware-in-the-loop debugging',
      'Reproducible container & local CI build runners',
    ],
  },
  {
    id: 'networking',
    index: '03.',
    title: 'Networking',
    summary:
      'Deterministic multi-gigabit interfaces built for isolated lab testbeds, telemetry capture, and clustered engineering storage.',
    deliverables: [
      'Dual-port 10GbE to 100GbE SFP+ connectivity',
      'Hardware-assisted packet capture & VLAN isolation',
      'High-throughput NAS & shared build-cache mounting',
    ],
  },
  {
    id: 'support',
    index: '04.',
    title: 'Technical Support',
    summary:
      'Direct collaboration with hardware and systems specialists to keep lab workstations running without workflow interruption.',
    deliverables: [
      'Direct engineer-to-engineer diagnostic routing',
      'Verified firmware & driver lifecycle updates',
      'Priority component replacement & onboarding',
    ],
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'standard',
    name: 'Standard Workstation',
    subtitle: 'For individual engineers and hardware prototyping',
    image: '/src/assets/images/standard_workstation_pc_1796121784559.jpg',
    imageAlt:
      'M.M TECH SOLUTION Standard Workstation desktop tower paired with calibrated engineering monitor displaying CAD schematics',
    defaultPrice: '₦380,000',
    billingNote: 'Per workstation',
    includes: [
      'Hardware design & schematic workstation module',
      'Local systems & HDL programming toolchain',
      'Dual-port 10GbE workstation networking',
      'Standard business-hours technical support',
    ],
  },
  {
    id: 'pro',
    name: 'Engineering Pro',
    subtitle: 'For production hardware and firmware teams',
    image: '/src/assets/images/hero_engineering_workstation_1796041770234.jpg',
    imageAlt:
      'M.M TECH SOLUTION Engineering Pro workstation tower beside dual monitors displaying multi-layer PCB routing and firmware code',
    defaultPrice: '₦650,000',
    billingNote: 'Per workstation',
    featured: true,
    featuredLabel: 'Recommended configuration',
    includes: [
      'Full multi-layer PCB & thermal simulation suite',
      'Cross-target firmware & local CI build runner',
      '25GbE / 100GbE high-speed fabric networking',
      'Priority technical support & advance replacement',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise Lab',
    subtitle: 'For multi-lab deployments and shared clusters',
    image: '/src/assets/images/enterprise_lab_cluster_1796121784550.jpg',
    imageAlt:
      'M.M TECH SOLUTION Enterprise Lab multi-node rackmount workstation server cluster and high-speed fabric switches',
    defaultPrice: '₦1,250,000',
    billingNote: 'Custom deployment',
    includes: [
      'Custom board validation & lab rack architecture',
      'Distributed build cluster & shared SDK repositories',
      'Redundant spine-leaf switching & lab VLAN routing',
      'Dedicated 24/7 technical support engineer',
    ],
  },
];

export interface SystemCatalogItem {
  id: string;
  kind: 'laptop' | 'workstation';
  name: string;
  category: string;
  image: string;
  imageAlt: string;
  defaultPrice: string;
  summary: string;
  specs: string[];
  isNewArrival?: boolean;
}

export function buildSystemCatalog(laptops: LaptopModel[]): SystemCatalogItem[] {
  return [
    ...laptops.map((laptop) => ({
      id: laptop.id,
      kind: 'laptop' as const,
      name: laptop.name,
      category: laptop.category,
      image: laptop.image,
      imageAlt: laptop.imageAlt,
      defaultPrice: laptop.defaultPrice,
      summary: laptop.summary,
      specs: laptop.specs,
      isNewArrival: laptop.isNewArrival,
    })),
    ...PRICING_TIERS.map((tier) => ({
      id: tier.id,
      kind: 'workstation' as const,
      name: tier.name,
      category: tier.billingNote,
      image: tier.image,
      imageAlt: tier.imageAlt,
      defaultPrice: tier.defaultPrice,
      summary: tier.subtitle,
      specs: tier.includes,
    })),
  ];
}

export const ALL_SYSTEM_CATALOG: SystemCatalogItem[] = buildSystemCatalog(LAPTOP_MODELS);
