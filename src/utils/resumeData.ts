/**
 * Structured, authentic Curriculum Vitae content & interactive focus-lens / skill-tag
 * filtering helpers for Brinta Deb's editorial CV modal.
 */

export type CvFocusLens = 'all' | 'engineering' | 'design'
export type CvSkillCategoryId = 'all' | 'frontend' | 'uiux' | 'motion' | 'platforms'

export interface CvMetric {
  value: string
  label: string
}

export interface CvExperienceItem {
  id: string
  organization: string
  clientNote?: string
  role: string
  period: string
  location: string
  domains: readonly ('engineering' | 'design')[]
  skillTags: readonly string[]
  highlights: readonly string[]
}

export interface CvProjectItem {
  id: string
  name: string
  href: string
  stack: string
  summary: string
  domains: readonly ('engineering' | 'design')[]
  skillTags: readonly string[]
}

export interface CvSkillItem {
  id: string
  name: string
  category: Exclude<CvSkillCategoryId, 'all'>
  domains: readonly ('engineering' | 'design')[]
  proficiency: number // 0..100
  years: string
}

export interface CvCapabilityGroup {
  id: Exclude<CvSkillCategoryId, 'all'>
  title: string
  shortLabel: string
  domains: readonly ('engineering' | 'design')[]
  items: readonly string[]
}

export interface CvEducationItem {
  degree: string
  period: string
  institution: string
  details: string
  capstone?: string
}

export const CV_FOCUS_LENSES: readonly { id: CvFocusLens; label: string }[] = [
  { id: 'all', label: 'Complete CV' },
  { id: 'engineering', label: 'Engineering Focus' },
  { id: 'design', label: 'Design & Motion' },
] as const

export const CV_SKILL_CATEGORIES: readonly { id: CvSkillCategoryId; label: string }[] = [
  { id: 'all', label: 'All Skills' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'uiux', label: 'UI/UX' },
  { id: 'motion', label: 'Motion' },
  { id: 'platforms', label: 'Platforms' },
] as const

export const CV_METRICS: readonly CvMetric[] = [
  { value: '5+ yrs', label: 'Commercial & independent practice' },
  { value: '35+', label: 'Shipped websites & product launches' },
  { value: '99+', label: 'Lighthouse & WCAG 2.1 AA standard' },
  { value: '7 days', label: 'Concept-to-launch sprint cadence' },
] as const

export const CV_SKILLS: readonly CvSkillItem[] = [
  {
    id: 'react-nextjs',
    name: 'React 19 & Next.js 15',
    category: 'frontend',
    domains: ['engineering'],
    proficiency: 96,
    years: '5 yrs',
  },
  {
    id: 'typescript',
    name: 'TypeScript & ESNext',
    category: 'frontend',
    domains: ['engineering'],
    proficiency: 94,
    years: '4 yrs',
  },
  {
    id: 'astro-scss',
    name: 'Astro 5, SCSS & Tailwind',
    category: 'frontend',
    domains: ['engineering'],
    proficiency: 95,
    years: '4 yrs',
  },
  {
    id: 'figma-systems',
    name: 'Figma & Design Systems',
    category: 'uiux',
    domains: ['design'],
    proficiency: 97,
    years: '5 yrs',
  },
  {
    id: 'ux-wcag',
    name: 'UX Architecture & WCAG AA',
    category: 'uiux',
    domains: ['design', 'engineering'],
    proficiency: 93,
    years: '4 yrs',
  },
  {
    id: 'gsap-canvas',
    name: 'GSAP 3, Canvas & Web Audio',
    category: 'motion',
    domains: ['engineering', 'design'],
    proficiency: 92,
    years: '4 yrs',
  },
  {
    id: 'video-post',
    name: 'DaVinci Resolve & After Effects',
    category: 'motion',
    domains: ['design'],
    proficiency: 91,
    years: '5 yrs',
  },
  {
    id: 'brand-graphic',
    name: 'Illustrator & Brand Craft',
    category: 'uiux',
    domains: ['design'],
    proficiency: 90,
    years: '5 yrs',
  },
  {
    id: 'webflow-velo',
    name: 'Webflow CMS & Wix Velo',
    category: 'platforms',
    domains: ['engineering', 'design'],
    proficiency: 89,
    years: '3 yrs',
  },
  {
    id: 'cloud-perf',
    name: 'Vercel, Git & Lighthouse QA',
    category: 'platforms',
    domains: ['engineering'],
    proficiency: 94,
    years: '5 yrs',
  },
] as const

export const CV_EXPERIENCE: readonly CvExperienceItem[] = [
  {
    id: 'independent',
    organization: 'Independent Studio Practice',
    role: 'Creative Frontend Developer, UI/UX Designer & Motion Producer',
    period: '2021 — Present',
    location: 'Kolkata · Global Remote',
    domains: ['engineering', 'design'],
    skillTags: ['react-nextjs', 'typescript', 'astro-scss', 'figma-systems', 'gsap-canvas', 'video-post', 'cloud-perf'],
    highlights: [
      'Partnered with 30+ founders, agencies, and commerce brands across the US, UK, EU, UAE, and India to design and ship flagship web applications in React, Next.js, Astro, and TypeScript.',
      'Delivered end-to-end brand systems, conversion-oriented landing architecture, ad creatives, and 4K commercial video edits with a 99.4% milestone satisfaction rate.',
    ],
  },
  {
    id: 'netscribes',
    organization: 'Netscribes India',
    clientNote: 'Enterprise Client: AJIO (Reliance Retail)',
    role: 'Creative Specialist & Digital Art Consultant (Contract)',
    period: 'Oct 2024 — Mar 2026',
    location: 'Remote / Hybrid',
    domains: ['design'],
    skillTags: ['figma-systems', 'brand-graphic', 'ux-wcag'],
    highlights: [
      'Produced high-volume campaign creatives, promotional storefront suites, and catalog merchandising assets under strict multi-week retail launch schedules for AJIO.',
      'Maintained 100% brand guideline accuracy across multi-thousand SKU drops while streamlining batch retouching workflows to lift team output velocity by 25%.',
    ],
  },
  {
    id: 'world-mark',
    organization: 'World Mark Foundation',
    role: 'Lead Web & UI/UX Designer',
    period: 'Dec 2024 — May 2025',
    location: 'Kolkata, India',
    domains: ['engineering', 'design'],
    skillTags: ['figma-systems', 'ux-wcag', 'webflow-velo', 'cloud-perf'],
    highlights: [
      'Architected and launched the foundation’s dual-platform web presence across Webflow CMS and Wix Studio with custom Velo interactivity.',
      'Redesigned mobile storytelling and donation journeys, driving a 3.2× increase in donor engagement while achieving WCAG 2.1 AA compliance and 99+ Lighthouse performance.',
    ],
  },
  {
    id: 'minerva',
    organization: 'Minerva Infotech',
    role: 'Creative Frontend Developer & Video Producer',
    period: 'Mar 2024 — Aug 2024',
    location: 'Kolkata, India',
    domains: ['engineering', 'design'],
    skillTags: ['astro-scss', 'typescript', 'figma-systems', 'gsap-canvas', 'video-post'],
    highlights: [
      'Built responsive client interfaces and micro-interactions using semantic HTML5, modular SCSS, and modern JavaScript.',
      'Established reusable UI component libraries and design tokens that shortened delivery turnaround by 30%, alongside directing 4K promo reels reaching 120,000+ organic impressions.',
    ],
  },
  {
    id: 'angel-eng',
    organization: 'Angel Engineering Solutions',
    role: 'Graphic Designer & Video Editor',
    period: 'Dec 2020 — Jan 2023',
    location: 'Kolkata, India',
    domains: ['design'],
    skillTags: ['brand-graphic', 'video-post'],
    highlights: [
      'Created B2B brand collateral, promotional ad campaigns, and technical product walkthrough videos in Premiere Pro and After Effects.',
      'Unified visual templates and brand presentation guidelines across industrial marketing channels.',
    ],
  },
] as const

export const CV_SELECTED_WORK: readonly CvProjectItem[] = [
  {
    id: 'fish-bar',
    name: 'Fish Bar',
    href: 'https://fishbar-alpha.vercel.app/',
    stack: 'Next.js · React · WhatsApp POS',
    summary: 'Coastal seafood storefront with 1-hour delivery ordering and direct WhatsApp POS checkout.',
    domains: ['engineering', 'design'],
    skillTags: ['react-nextjs', 'typescript', 'figma-systems', 'cloud-perf'],
  },
  {
    id: 'jewellery-shop',
    name: 'Jewellery Shop',
    href: 'https://jewellery-shop-smoky.vercel.app/',
    stack: 'Next.js · TypeScript · Luxury UI',
    summary: 'Fine gold and diamond e-commerce showcase crafted with editorial product merchandising.',
    domains: ['engineering', 'design'],
    skillTags: ['react-nextjs', 'typescript', 'figma-systems', 'brand-graphic'],
  },
  {
    id: 'you-me',
    name: 'YOU & ME',
    href: 'https://you-me-less-features.vercel.app/',
    stack: 'Next.js 15 · Tailwind · Vercel Edge',
    summary: 'Interactive booking and lifestyle platform lifting qualified inquiry conversion by 65%.',
    domains: ['engineering', 'design'],
    skillTags: ['react-nextjs', 'astro-scss', 'ux-wcag', 'cloud-perf'],
  },
  {
    id: 'saffron-sage',
    name: 'Saffron & Sage',
    href: 'https://restaurantweb-ruby.vercel.app/',
    stack: 'Astro 5 · GSAP · SCSS',
    summary: 'Fine-dining hospitality experience with fluid reservation flow and sub-second LCP.',
    domains: ['engineering', 'design'],
    skillTags: ['astro-scss', 'gsap-canvas', 'figma-systems'],
  },
] as const

export const CV_CAPABILITIES: readonly CvCapabilityGroup[] = [
  {
    id: 'frontend',
    title: 'Frontend Engineering',
    shortLabel: 'Frontend',
    domains: ['engineering'],
    items: [
      'TypeScript',
      'JavaScript (ESNext)',
      'React 19',
      'Next.js 15',
      'Astro 5',
      'Semantic HTML5',
      'Modular SCSS',
      'Tailwind CSS',
      'Node.js & REST APIs',
    ],
  },
  {
    id: 'uiux',
    title: 'UI/UX & Design Systems',
    shortLabel: 'UI/UX',
    domains: ['design'],
    items: [
      'Figma Architecture',
      'Design Tokens',
      'Component Libraries',
      'Interactive Prototyping',
      'WCAG 2.1 AA',
      'Mobile-First Ergonomics',
    ],
  },
  {
    id: 'motion',
    title: 'Motion & Visual Media',
    shortLabel: 'Motion',
    domains: ['design', 'engineering'],
    items: [
      'GSAP 3 & ScrollTrigger',
      'HTML5 Canvas 2D',
      'Web Audio API',
      'DaVinci Resolve Studio',
      'Premiere Pro & After Effects',
      'Illustrator & Photoshop',
    ],
  },
  {
    id: 'platforms',
    title: 'Delivery & Platforms',
    shortLabel: 'Platforms',
    domains: ['engineering'],
    items: [
      'Git & GitHub',
      'Vercel & Render',
      'Webflow CMS',
      'Wix Studio (Velo)',
      'Lighthouse Optimization',
      'Cross-Browser QA',
    ],
  },
] as const

export const CV_EDUCATION: readonly CvEducationItem[] = [
  {
    degree: 'B.Tech in Computer Science & Engineering',
    period: '2020 — 2024',
    institution: 'University Affiliated Institute · Kolkata, India',
    details:
      'Coursework in Data Structures & Algorithms, Distributed Systems, Database Management (SQL/NoSQL), Computer Architecture, and Human-Computer Interaction.',
    capstone:
      'Capstone (2023): Architected the College Engineering Portal & Safety Platform serving 50,000+ students across 40+ institutions.',
  },
  {
    degree: 'Higher Secondary (10+2 Science & CS)',
    period: '2018 — 2020',
    institution: 'Council for Higher Secondary Education · Kolkata, India',
    details: 'Focus in Computer Science, Mathematics, Physics, and Graphic Design.',
  },
] as const

export const CV_CERTIFICATIONS: readonly string[] = [
  'Fullstack React 19 & Next.js 15 Application Architecture',
  'Enterprise Design Systems & WCAG 2.1 AA Accessibility in Figma',
  'Commercial Colour Grading & Editorial Finishing in DaVinci Resolve',
] as const

export const CV_PRINCIPLES: readonly { title: string; body: string }[] = [
  {
    title: 'Structured 7-Day Sprints',
    body: 'Daily live staging links from Figma architecture to production deployment.',
  },
  {
    title: 'Performance-First Craft',
    body: 'Sub-second loads, lean native browser APIs, and consistent 95+ Lighthouse scores.',
  },
  {
    title: 'Direct Collaboration',
    body: 'Seamless execution alongside founders, product managers, and backend teams.',
  },
] as const

/**
 * Determines whether a CV item matches the active recruiter/client focus lens.
 */
export function matchesCvFocusLens(
  itemDomains: readonly ('engineering' | 'design')[],
  lens: CvFocusLens
): boolean {
  if (lens === 'all') return true
  return itemDomains.includes(lens)
}

/**
 * Filters CV skills by selected category tag, optional active skill ID, and active focus lens.
 */
export function filterCvSkills(
  skills: readonly CvSkillItem[],
  category: CvSkillCategoryId,
  lens: CvFocusLens = 'all'
): CvSkillItem[] {
  return skills.filter((skill) => {
    const matchesCat = category === 'all' || skill.category === category
    const matchesLens = matchesCvFocusLens(skill.domains, lens)
    return matchesCat && matchesLens
  })
}

/**
 * Returns a human-readable proficiency tier label for a skill score.
 */
export function getSkillProficiencyLabel(proficiency: number): 'Expert' | 'Advanced' | 'Proficient' {
  const safe = Number.isFinite(proficiency) ? Math.max(0, Math.min(100, proficiency)) : 0
  if (safe >= 93) return 'Expert'
  if (safe >= 85) return 'Advanced'
  return 'Proficient'
}

/**
 * Determines whether an experience or project entry matches an active clickable skill tag filter.
 */
export function matchesCvSkillTag(
  entryTags: readonly string[],
  activeSkillId: string | null
): boolean {
  if (!activeSkillId) return true
  return entryTags.includes(activeSkillId)
}

/**
 * Computes summary counts for the active focus lens so UI state remains accurate and transparent.
 */
export function countMatchingCvEntries(lens: CvFocusLens): {
  experience: number
  capabilities: number
  projects: number
} {
  return {
    experience: CV_EXPERIENCE.filter((item) => matchesCvFocusLens(item.domains, lens)).length,
    capabilities: CV_CAPABILITIES.filter((item) => matchesCvFocusLens(item.domains, lens)).length,
    projects: CV_SELECTED_WORK.filter((item) => matchesCvFocusLens(item.domains, lens)).length,
  }
}
