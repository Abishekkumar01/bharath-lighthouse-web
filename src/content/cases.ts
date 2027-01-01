/* Case studies: digital platforms built with government departments and public bodies.
   Source: the previous bharathlighthouse.com case-study pages, rewritten and corrected.
   Figures are exactly as reported there. Each case is illustrated by its own vignette
   (components/cases/CaseVisual.tsx), not by a stock render. */

export type CaseStudy = {
  slug: string;
  title: string;
  client: string;
  clientShort: string;
  logo: string;
  sector: string;
  offering: string;
  lede: string;
  challenge: string[];
  built: { title: string; body: string }[];
  outcomes: { title: string; body: string }[];
  stats: { v: string; l: string }[];
  closing: string;
};

export const CASES: CaseStudy[] = [
  {
    slug: 'utility-mis',
    title: 'One view of power-distribution operations',
    client: 'Bangalore Electricity Supply Company (BESCOM)',
    clientShort: 'BESCOM',
    logo: '/media/clients/bescom.jpg',
    sector: 'Power distribution',
    offering: 'Management information system',
    lede: 'A central management information system that brings BESCOM’s operational data on distribution, unauthorised loads, theft, streetlights and accidents into one place.',
    challenge: [
      'BESCOM had no single way to manage and analyse its power-distribution data. Decisions were delayed, unauthorised loads were tracked inaccurately, and theft cases, streetlight operations and accident reports were hard to monitor. Service quality and consumer satisfaction suffered as a result.',
      'The organisation needed one system that could gather, analyse and present this data in a structured way, so that government bodies, policy makers and internal management could decide quickly and on evidence.',
    ],
    built: [
      { title: 'Real-time monitoring', body: 'Tracking of power distribution, detection of unauthorised loads and monitoring of streetlight operations.' },
      { title: 'Reports and analytics', body: 'Data from across operations, aggregated into more than 75 detailed reports.' },
      { title: 'Alerts and notifications', body: 'Automatic alerts for faster response to theft cases and system failures.' },
      { title: 'Dashboards for every user', body: 'Structured, easy-to-read dashboards for more than 500 users.' },
    ],
    outcomes: [
      { title: 'Faster decisions', body: 'Management works from real-time reports instead of waiting for compiled ones.' },
      { title: 'Less manual work', body: 'A significant reduction in manual data handling and the errors that come with it.' },
      { title: 'Transparency', body: 'Distribution, theft detection and accident records can be tracked instantly.' },
      { title: 'Better planning', body: 'Analytics that improve distribution planning and resource allocation.' },
    ],
    stats: [
      { v: '75+', l: 'Detailed operational reports' },
      { v: '500+', l: 'Users across the organisation' },
      { v: '1,000+', l: 'Transactions processed every month' },
    ],
    closing: 'Operational data that once sat in separate registers now reaches decision-makers as it happens.',
  },
  {
    slug: 'solar-rooftop',
    title: 'Solar rooftop applications, fully online',
    client: 'Bangalore Electricity Supply Company (BESCOM)',
    clientShort: 'BESCOM',
    logo: '/media/clients/bescom.jpg',
    sector: 'Renewable energy · Power distribution',
    offering: 'Solar rooftop application system',
    lede: 'An end-to-end digital system for registering, processing, paying for and tracking solar rooftop applications, supporting the government’s push for solar energy.',
    challenge: [
      'BESCOM needed a digital way to register, process and monitor solar rooftop installation applications. The manual process delayed approvals, made application status hard to track and left applicants without timely communication.',
      'The government’s programme to promote solar energy called for an integrated, easy-to-use application process: one that could work with third-party software, track every application in real time and accept payments online.',
    ],
    built: [
      { title: 'End-to-end digital processing', body: 'Applications move online from registration to approval, with far less paperwork and shorter approval times.' },
      { title: 'Tracking and notifications', body: 'Applicants receive timely updates by SMS and email at every stage.' },
      { title: 'Secure online payments', body: 'Integration with payment gateways lets applicants complete transactions online.' },
      { title: 'Dashboards and workflow automation', body: 'Staff monitor and manage applications from one view, with automated workflows behind it.' },
    ],
    outcomes: [
      { title: 'Faster processing', body: 'Online applications have sped up approvals and reduced manual intervention.' },
      { title: 'More solar adoption', body: 'A simpler application encourages more citizens to choose rooftop solar.' },
      { title: 'Transparency', body: 'Applicants can follow the progress of their application in real time.' },
      { title: 'Higher collection', body: 'Digital payments have improved the efficiency of revenue collection.' },
    ],
    stats: [
      { v: '800+', l: 'Registrations every month' },
      { v: '₹18 lakh', l: 'Revenue collected every month' },
      { v: '10 million', l: 'Consumers across Karnataka who can apply online' },
    ],
    closing: 'Rooftop solar became easier to choose because applying for it became simple.',
  },
  {
    slug: 'msme-erp',
    title: 'An accounts ERP for small industries',
    client: 'Karnataka State Small Industries Development Corporation (KSSIDC)',
    clientShort: 'KSSIDC',
    logo: '/media/clients/kssidc.jpg',
    sector: 'Industrial development · MSME',
    offering: 'Accounts ERP',
    lede: 'One integrated platform for KSSIDC’s finance, payroll, inventory and industrial-estate management, replacing manual processes with real-time reporting.',
    challenge: [
      'KSSIDC needed one central system for financial transactions, personnel management, industrial estates and commercial raw materials. Manual processes delayed financial reporting, made inventory hard to track and limited visibility into day-to-day operations.',
      'To improve financial transparency and automate its work, the corporation needed an ERP that would bring finance, personnel and inventory onto a single digital platform.',
    ],
    built: [
      { title: 'Financial accounting', body: 'Automated payment management, journal tracking and bank reconciliation.' },
      { title: 'Payroll', body: 'Salary calculation, service history and attendance, administered in one place.' },
      { title: 'Inventory and raw materials', body: 'Better stock tracking, order fulfilment and invoicing.' },
      { title: 'Industrial estates', body: 'Accurate tracking of shed allotments, demand forecasting and analytical reporting, with more than 100 reports on live dashboards.' },
    ],
    outcomes: [
      { title: 'Operational efficiency', body: 'More than 1,000 transactions a month, with far less manual work.' },
      { title: 'Financial oversight', body: 'Real-time reports have simplified audits and reconciliations.' },
      { title: 'Inventory control', body: 'Allotments and customer records are managed digitally.' },
      { title: 'Commercial growth', body: 'The platform supports ₹3,000 lakh of commercial transactions a year.' },
    ],
    stats: [
      { v: '1,000+', l: 'Transactions processed every month' },
      { v: '6,000+', l: 'Allotments managed digitally' },
      { v: '3,500+', l: 'Customer records' },
      { v: '₹3,000 lakh', l: 'Annual commercial transactions supported' },
    ],
    closing: 'Finance and operations at KSSIDC now run on one accurate, transparent record.',
  },
  {
    slug: 'power-kpi',
    title: 'Performance indicators across a distribution network',
    client: 'Bangalore Electricity Supply Company (BESCOM)',
    clientShort: 'BESCOM',
    logo: '/media/clients/bescom.jpg',
    sector: 'Power distribution',
    offering: 'KPI monitoring system',
    lede: 'A central key-performance-indicator system that measures every subdivision of BESCOM on the same parameters, automatically and in real time.',
    challenge: [
      'BESCOM needed a central system to monitor and assess the performance of its subdivisions. Performance was tracked manually, reports arrived late and nothing was visible in real time, which made it hard to measure efficiency across the organisation’s many levels.',
      'The organisation needed a custom monitoring system that could combine many parameters, collect data automatically and give leadership real-time performance analysis across divisions.',
    ],
    built: [
      { title: 'Seventeen parameters', body: 'Performance tracked and analysed across 17 critical parameters.' },
      { title: 'Real-time data', body: 'Live updates replace manual performance reporting.' },
      { title: 'Automated ranking', body: 'Transparent, objective evaluation and ranking of subdivisions.' },
      { title: 'Dashboards and alerts', body: 'Interactive dashboards measure achievement against goals, with alerts, visual analysis and automated reports.' },
    ],
    outcomes: [
      { title: 'Network-wide tracking', body: 'Every subdivision, division, circle and zone is monitored in one system.' },
      { title: 'Real-time insight', body: 'Leadership sees performance indicators as they change and responds sooner.' },
      { title: 'No manual tracking', body: 'Automated analysis has replaced manual performance tracking.' },
      { title: 'Accountability', body: 'Data-driven policy and operational improvements, with clear accountability.' },
    ],
    stats: [
      { v: '17', l: 'Performance parameters' },
      { v: '121', l: 'Subdivisions monitored' },
      { v: '28', l: 'Divisions' },
      { v: '9 · 3', l: 'Circles and zones' },
    ],
    closing: 'Performance across the network is now measured the same way, everywhere, all the time.',
  },
  {
    slug: 'msme-job-portal',
    title: 'Connecting MSMEs with the right talent',
    client: 'MSME Development Institute, Chennai (Ministry of MSME, Government of India)',
    clientShort: 'Ministry of MSME',
    logo: '/media/clients/msme.jpg',
    sector: 'Employment · MSME',
    offering: 'msme.jobs employment platform',
    lede: 'msme.jobs, a dedicated employment platform that links micro, small and medium enterprises with verified job seekers.',
    challenge: [
      'Hiring was hard on both sides of India’s MSME sector. Job seekers struggled to find relevant openings, while businesses faced high hiring costs and slow recruitment.',
      'MSME Development Institute, Chennai, needed a central job-matching platform that would connect MSMEs with skilled people efficiently, covering talent sourcing, verification and workforce development.',
    ],
    built: [
      { title: 'A sourcing hub for MSMEs', body: 'Enterprises find skilled professionals quickly, from one place.' },
      { title: 'Faster, cheaper hiring', body: 'Digital job listings and online applications cut the time and cost of hiring.' },
      { title: 'Jobs that fit', body: 'Job seekers see opportunities matched to their skills and preferred locations, with career guidance to help them upskill.' },
      { title: 'Verified candidates', body: 'Standardised verification, so businesses hire pre-screened, qualified professionals.' },
    ],
    outcomes: [
      { title: 'Efficient recruitment', body: 'MSMEs reach verified talent pools and spend less on hiring.' },
      { title: 'Job seekers informed', body: 'Thousands of candidates registered and receive job alerts by SMS and email.' },
      { title: 'Lower attrition', body: 'Local hiring has improved retention and job satisfaction.' },
      { title: 'Faster matching', body: 'Employers find skilled candidates sooner, shortening recruitment timelines.' },
    ],
    stats: [
      { v: 'Thousands', l: 'Of candidates registered on the platform' },
      { v: 'SMS · Email', l: 'Alerts keep applicants updated on every application' },
      { v: 'Verified', l: 'Pre-screened candidates for every enterprise' },
    ],
    closing: 'Small enterprises and job seekers now meet on one trusted platform.',
  },
  {
    slug: 'gis-project-tracking',
    title: 'Mapping water from barrage to village tank',
    client: 'Cauvery Neeravari Nigam Limited (CNNL)',
    clientShort: 'CNNL',
    logo: '/media/clients/cnnl.jpg',
    sector: 'Water resources · Irrigation',
    offering: 'GIS project-monitoring system',
    lede: 'A GIS-based system that gives irrigation authorities real-time visibility of water movement and project progress across their network.',
    challenge: [
      'Irrigation sustains agriculture and water supply in rural areas, but Cauvery Neeravari Nigam Limited, Bengaluru, found its irrigation projects hard to track across so many locations.',
      'Water flow, project progress and infrastructure were monitored manually, which led to delays, inefficiency and no real-time picture. The authority needed a GIS-based monitoring tool to see its projects as they happen and plan from data.',
    ],
    built: [
      { title: 'Digital project tracking', body: 'Water-supply infrastructure projects, tracked digitally from one system.' },
      { title: 'Water movement, live', body: 'Real-time monitoring of water as it moves from barrages to reservoirs and village tanks.' },
      { title: 'Mapped networks', body: 'Geographic mapping of the irrigation network, with automated alerts so issues are caught in time.' },
      { title: 'One shared view', body: 'Dashboards and analysis in a central system that government agencies use for reporting.' },
    ],
    outcomes: [
      { title: 'Villages served', body: 'More efficient water supply across many locations.' },
      { title: 'People reached', body: 'Better access to water for rural communities.' },
      { title: 'Infrastructure tracked', body: 'Rising mains monitored effectively along their length.' },
      { title: 'Water managed', body: 'Better use and conservation of water resources.' },
    ],
    stats: [
      { v: '115', l: 'Villages benefiting' },
      { v: '2.57 lakh', l: 'People reached' },
      { v: '14 km', l: 'Of rising mains monitored' },
      { v: '0.903 TMC', l: 'Of water managed' },
    ],
    closing: 'Irrigation authorities can now see how water is distributed, plan better and reduce wastage.',
  },
];

export const getCase = (slug: string) => CASES.find((c) => c.slug === slug);
