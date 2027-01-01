/* The gallery: moments from the field, grouped into the chapters of one story.
   Every caption is taken from what the photo itself shows (banners, slides, the press clipping). */

export type Chapter = 'summit' | 'partners' | 'recognition' | 'campus' | 'ecosystem';

export const CHAPTERS: { id: Chapter; label: string; line: string }[] = [
  { id: 'summit', label: 'Summit', line: 'Neural AI Governance, put before the people who run the State' },
  { id: 'partners', label: 'Partnerships & MoUs', line: 'Institutions that chose to build sovereign AI with us' },
  { id: 'recognition', label: 'Recognition', line: 'Honours earned along the way' },
  { id: 'campus', label: 'Campus & talent', line: 'The next builders, learning on real government problems' },
  { id: 'ecosystem', label: 'Ecosystem', line: 'Stages we shared with the wider technology ecosystem' },
];

export type Moment = {
  id: string;
  /** full image, long edge ≤ 1600 */
  src: string;
  /** 512 × 512 square crop used on the sphere */
  tile: string;
  w: number;
  h: number;
  chapter: Chapter;
  title: string;
  place: string;
  date?: string;
  meaning: string;
};

const m = (id: string, w: number, h: number, chapter: Chapter, title: string, place: string, date: string | undefined, meaning: string): Moment =>
  ({ id, src: `/media/gallery/${id}.webp`, tile: `/media/gallery/t/${id}.webp`, w, h, chapter, title, place, date, meaning });

const SUMMIT = 'Trident Hotel, Hyderabad';

export const MOMENTS: Moment[] = [
  m('summit-keynote', 800, 1200, 'summit', 'The framework, on stage', SUMMIT, 'March 2025',
    'Founder & CEO Mohan Kumar K R presents Neural AI Governance at the summit Bharath Lighthouse hosted.'),
  m('mou-vkit', 800, 450, 'partners', 'An MoU to implement Neural AI Governance', 'Vivekananda Institute of Technology', undefined,
    'A collaboration to build AI capability and put it to work in the public sector.'),
  m('campus-fellowship', 480, 600, 'campus', 'Neural AI Governance Fellowship · Cohort 01', 'Alliance University', 'December 2026',
    'Orientation day, led by Mohan Kumar K R, architect of Neural AI Governance, on sovereign AI and how government can apply it.'),
  m('rec-raj-bhavan-goa', 480, 320, 'recognition', 'Honoured at Raj Bhavan, Goa', 'Darbar Hall, Raj Bhavan, Goa', '25 March 2025',
    'Recognition at a ceremony with the Hon’ble Governor of Goa, Shri P. S. Sreedharan Pillai, as chief guest.'),
  m('summit-mission', 1537, 1024, 'summit', 'Mission and vision, before policymakers', SUMMIT, 'March 2025',
    'The summit brought bureaucrats, policymakers, AI leaders and entrepreneurs together to discuss what Neural AI Governance could change in public administration.'),
  m('gov-ready-signing', 800, 450, 'partners', 'Signing for Government Ready', 'Government Ready', undefined,
    'Sovereign models, state intelligence, agentic governance: agreements signed with Bharath Lighthouse as implementation partner.'),
  m('eco-who-we-are', 480, 320, 'ecosystem', 'We understand government before we architect AI', 'Kompact AI · AI for All', undefined,
    'Introducing Bharath Lighthouse to the ecosystem, starting from the departments and the way they work.'),
  m('campus-inauguration', 1280, 854, 'campus', 'Opening KrupaNuspark 2025', 'Krupanidhi, Bengaluru', 'September 2025',
    'Inaugurating the ideathon at the Orion Hall and Research Incubation Centre.'),
  m('summit-maa', 1537, 895, 'summit', 'Maa.ai, introduced', SUMMIT, 'March 2025',
    'Bharath Lighthouse’s Neural AI-powered assistant for government interactions, shown live to the room.'),
  m('rec-buddha-peace-award', 800, 933, 'recognition', 'International Buddha Peace Award 2025', 'Award ceremony', '2025',
    'The International Buddha Peace Award 2025, presented on stage.'),
  m('mou-alliance', 800, 276, 'partners', 'Alliance University signs an MoU', 'Alliance University', undefined,
    'An MoU with Bharath Lighthouse Software Solutions to develop young AI talent on real government use cases.'),
  m('summit-womens-day', 387, 241, 'summit', 'Honouring women, innovating the future', SUMMIT, '8 March 2025',
    'The summit was held to mark International Women’s Day.'),
  m('campus-commercialisation', 480, 360, 'campus', 'Innovation has no meaning without commercialisation', 'Krupanidhi School of Management, Bengaluru', '18 September 2025',
    'A session with students on turning ideas into systems that are used.'),
  m('eco-karnataka', 480, 320, 'ecosystem', 'Built with Karnataka', 'Kompact AI · AI for All', undefined,
    'Walking through the work delivered for the Government of Karnataka.'),
  m('summit-maa-team', 1537, 1210, 'summit', 'Say hello to Maa.ai', SUMMIT, '8 March 2025',
    'Maa.ai, the Modern Administrative Assistant: an AI assistant built around the people who use it.'),
  m('gov-ready-group', 800, 344, 'partners', 'Government Ready', 'Government Ready', undefined,
    'Partners and student teams together, with Bharath Lighthouse as implementation partner and Alliance University as institutional partner.'),
  m('rec-peenya', 694, 853, 'recognition', 'Felicitated by the Peenya Industries Association', 'Peenya, Bengaluru', undefined,
    'Honoured by the industry association of Peenya, one of the largest industrial areas in the country.'),
  m('campus-review', 1280, 720, 'campus', 'Reviewing student innovations', 'Krupanidhi, Bengaluru', 'September 2025',
    'At KrupaNuspark 2025, students walk the jury through what they built.'),
  m('summit-agreement', 1537, 960, 'summit', 'Commitments, signed on stage', SUMMIT, 'March 2025',
    'A signed agreement presented during the Neural AI Governance Summit 2025.'),
  m('eco-iti-bts', 800, 1251, 'ecosystem', 'With ITI Limited at Bengaluru Tech Summit', 'Bengaluru Tech Summit', undefined,
    'On the ITI Limited stand, showing AI built for public-sector work.'),
  m('press-south-india-times', 800, 688, 'summit', 'Bharath Lighthouse unveils Neural AI for a smarter public administration', 'The South India Times · Hyderabad edition', '10 March 2025',
    'Press coverage of the summit: AI that works with data kept inside government-controlled infrastructure.'),
  m('gov-ready-partners', 480, 370, 'partners', 'Implementation partner', 'Government Ready', undefined,
    'Bharath Lighthouse joins Government Ready, with Kompact AI and Ziroh Labs, as implementation partner.'),
  m('campus-cohort', 480, 600, 'campus', 'A cohort learning to build for government', 'Alliance University', 'December 2026',
    'Fellows of the Neural AI Governance Fellowship, in session.'),
  m('summit-hosts', 1537, 959, 'summit', 'Hosts and speakers', SUMMIT, 'March 2025',
    'Speakers of the Neural AI Governance Summit 2025, hosted by Bharath Lighthouse.'),
  m('campus-felicitation', 480, 719, 'campus', 'Mentors at KrupaNuspark 2025', 'Krupanidhi, Bengaluru', 'September 2025',
    'Welcomed as mentors at an ideathon on healthcare.'),
  m('summit-stage', 387, 241, 'summit', 'The future of AI in governance', SUMMIT, 'March 2025',
    'On stage at Neural AI Governance 2025, hosted by Bharath Lighthouse.'),
  m('campus-certificate', 1280, 960, 'campus', 'Certificate of appreciation', 'Krupanidhi College of Nursing, Bengaluru', 'September 2025',
    'For KrupaNuspark 2025, held with the Bangalore Bioinnovation Centre.'),
  m('summit-guests', 1537, 710, 'summit', 'Policymakers, officers and builders, on one stage', SUMMIT, 'March 2025',
    'Guests of the Neural AI Governance Summit 2025.'),
];

export const chapterOf = (c: Chapter) => CHAPTERS.find((x) => x.id === c)!;

/** The moments shown in the Recognition section of the About page. */
export const RECOGNITION_IDS = ['rec-raj-bhavan-goa', 'rec-buddha-peace-award', 'rec-peenya', 'press-south-india-times'];
