export interface PlacementTrack {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  targetHours: string;
  keyTopics: string[];
  linkedSection: 'academies' | 'coding-lab' | 'project-lab' | 'ai-tutor';
}

export interface CompanyProfile {
  id: string;
  name: string;
  category: string;
  documentedStages: string[];
  roleFocus: string;
  codingEmphasis: string[];
  systemDesignFocus: string;
  resumeExpectations: string;
  officialCareersUrl: string;
  transparencyNote: string;
}

export const PLACEMENT_TRACKS: PlacementTrack[] = [
  {
    id: 'track-dsa',
    number: '01',
    title: 'DSA Master',
    subtitle: 'Pattern-driven problem solving across easy, medium, and hard interview archetypes with timed practice.',
    targetHours: '140 hrs',
    keyTopics: ['Arrays & Sliding Window', 'Trees & Graphs', 'Dynamic Programming', 'Greedy & Backtracking', 'Timed Contests'],
    linkedSection: 'coding-lab',
  },
  {
    id: 'track-core-cs',
    number: '02',
    title: 'Core CS Interviews',
    subtitle: 'High-frequency fundamentals tested in technical screening and panel deep-dives.',
    targetHours: '55 hrs',
    keyTopics: ['DBMS & SQL Joins', 'OS Scheduling & Deadlocks', 'TCP/IP & HTTP', 'OOP Principles', 'Software Engineering'],
    linkedSection: 'academies',
  },
  {
    id: 'track-dev',
    number: '03',
    title: 'Primary Development Stack',
    subtitle: 'Deep mastery in one production ecosystem: Full-Stack TypeScript, Java + Spring Boot, MERN, or Python FastAPI/Django.',
    targetHours: '90 hrs',
    keyTopics: ['REST & Auth Security', 'Database Design', 'Automated Testing', 'Docker & CI/CD', '2–3 Deployed Projects'],
    linkedSection: 'project-lab',
  },
  {
    id: 'track-sd',
    number: '04',
    title: 'System Design (LLD + HLD)',
    subtitle: 'Object-oriented machine coding plus scalable distributed architecture blueprints.',
    targetHours: '45 hrs',
    keyTopics: ['SOLID & Patterns', 'Caching & CDN', 'Rate Limiters', 'Message Queues', 'Sharding & Consistency'],
    linkedSection: 'academies',
  },
  {
    id: 'track-aptitude',
    number: '05',
    title: 'Aptitude & Communication',
    subtitle: 'Quantitative reasoning, logical puzzles, verbal clarity, and structured behavioral storytelling (STAR).',
    targetHours: '30 hrs',
    keyTopics: ['Quantitative Math', 'Data Interpretation', 'Logical Reasoning', 'STAR Method', 'Mock HR Drills'],
    linkedSection: 'ai-tutor',
  },
  {
    id: 'track-ai-modern',
    number: '06',
    title: 'AI & Modern Engineering',
    subtitle: 'Practical LLM integration, RAG pipelines, evaluation harnesses, and safe production AI workflows.',
    targetHours: '40 hrs',
    keyTopics: ['Embeddings & Hybrid Search', 'Structured JSON Outputs', 'RAG Evaluation', 'AI Safety & Rate Limits', 'Agent Workflows'],
    linkedSection: 'project-lab',
  },
];

// Clearly grounded in publicly documented hiring processes; no fabricated salary numbers or leaked questions.
export const COMPANY_PROFILES: CompanyProfile[] = [
  {
    id: 'google',
    name: 'Google',
    category: 'Global Product',
    documentedStages: ['Resume Screen / OA', 'Technical Phone Interview', '4–5 Onsite Loops (DSA + Role + Behavioral)', 'Hiring Committee Review'],
    roleFocus: 'Software Engineer (University Grad / Intern)',
    codingEmphasis: ['Graphs & Shortest Paths', 'Dynamic Programming', 'String Parsing', 'Complexity Proofs'],
    systemDesignFocus: 'Primarily DSA for entry-level; HLD/distributed scalability for experienced roles.',
    resumeExpectations: 'Clear CS fundamentals, measurable open-source or project impact, concise 1-page layout.',
    officialCareersUrl: 'https://careers.google.com/',
    transparencyNote: 'Stages reflect publicly documented hiring guides; actual loops vary by team and location.',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    category: 'Global Product',
    documentedStages: ['Online Coding Assessment', '2–3 Technical Interviews', 'As-Appropriate (AA) / Hiring Manager Round'],
    roleFocus: 'Software Engineer (SDE)',
    codingEmphasis: ['Trees & BSTs', 'Linked Lists', 'Arrays & Two Pointers', 'Clean Modular Code'],
    systemDesignFocus: 'Basic LLD/OOP modeling and practical API design questions.',
    resumeExpectations: 'Strong coding fundamentals plus end-to-end shipped software projects.',
    officialCareersUrl: 'https://careers.microsoft.com/',
    transparencyNote: 'Based on publicly shared campus/early-career hiring structure (historical overview).',
  },
  {
    id: 'amazon',
    name: 'Amazon',
    category: 'Cloud & Commerce',
    documentedStages: ['Online Assessment (Coding + Work Simulation)', '3–4 Interview Loops (Coding + Leadership Principles)', 'Bar Raiser Round'],
    roleFocus: 'Software Development Engineer (SDE-1)',
    codingEmphasis: ['BFS/DFS & Graphs', 'Heaps / Priority Queues', 'Hash Maps', 'Sliding Window'],
    systemDesignFocus: 'Object-Oriented Design / LLD for SDE-1; scalability discussions for higher levels.',
    resumeExpectations: 'Concrete ownership stories aligned to Leadership Principles using the STAR format.',
    officialCareersUrl: 'https://www.amazon.jobs/',
    transparencyNote: 'Publicly documented Leadership Principles form a central evaluation pillar.',
  },
  {
    id: 'adobe',
    name: 'Adobe',
    category: 'Creative & Cloud Software',
    documentedStages: ['Online Test (Aptitude + Coding)', '2 Technical Rounds', 'Hiring Manager / Director Round'],
    roleFocus: 'Member of Technical Staff / SDE',
    codingEmphasis: ['Arrays & DP', 'OS & Memory Concepts', 'Core CS Fundamentals', 'C++/Java Depth'],
    systemDesignFocus: 'Foundational OOP, design patterns, and performance trade-offs.',
    resumeExpectations: 'Solid CS core coursework and clean project demos.',
    officialCareersUrl: 'https://careers.adobe.com/',
    transparencyNote: 'Historical community-reported and publicly shared campus interview stages.',
  },
  {
    id: 'atlassian',
    name: 'Atlassian',
    category: 'Developer & Collaboration',
    documentedStages: ['Online Coding Screen', 'Code Design & Data Structures', 'System Design (role-dependent)', 'Values & Management Round'],
    roleFocus: 'Software Engineer',
    codingEmphasis: ['Readable Modular Production Code', 'Hash Maps & Heaps', 'Rate Limiters', 'Unit Testing Mindset'],
    systemDesignFocus: 'Practical LLD and clean maintainability over trick puzzles.',
    resumeExpectations: 'Collaborative engineering projects, clean PR/testing discipline, and strong documentation.',
    officialCareersUrl: 'https://www.atlassian.com/company/careers',
    transparencyNote: 'Atlassian publishes official interview preparation guides on its careers portal.',
  },
  {
    id: 'oracle',
    name: 'Oracle',
    category: 'Enterprise & Database',
    documentedStages: ['Online Assessment (MCQs + Coding)', '2–3 Technical Rounds', 'Managerial / HR Round'],
    roleFocus: 'Applications Engineer / Member of Technical Staff',
    codingEmphasis: ['SQL & DBMS Internals', 'Java / C++ OOP', 'Trees & Sorting', 'Networking Basics'],
    systemDesignFocus: 'Relational schema normalization, indexing, and transaction integrity.',
    resumeExpectations: 'Strong DBMS, SQL, and backend development coursework/projects.',
    officialCareersUrl: 'https://www.oracle.com/careers/',
    transparencyNote: 'Publicly reported campus process; exact rounds depend on business unit (OCI vs Apps).',
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    category: 'Enterprise Cloud',
    documentedStages: ['HackerRank Online Assessment', '2 Technical Interviews', 'Hiring Manager Round'],
    roleFocus: 'Associate Member of Technical Staff (AMTS)',
    codingEmphasis: ['Algorithms & Strings', 'OOP Design', 'REST APIs', 'Problem Solving'],
    systemDesignFocus: 'Multi-tenant architecture awareness and modular code design.',
    resumeExpectations: 'Full-stack or cloud projects with clear technical ownership.',
    officialCareersUrl: 'https://careers.salesforce.com/',
    transparencyNote: 'Historical overview of publicly documented campus hiring stages.',
  },
  {
    id: 'walmart',
    name: 'Walmart Global Tech',
    category: 'Retail Technology',
    documentedStages: ['Online Assessment (MCQs + Coding)', '2 Technical Rounds', 'Hiring Manager Round'],
    roleFocus: 'Software Engineer II / Grad',
    codingEmphasis: ['Data Structures', 'Java / Spring / SQL', 'Core CS (OS/DBMS)', 'Concurrency Basics'],
    systemDesignFocus: 'Practical e-commerce API, caching, and database modeling.',
    resumeExpectations: 'Backend reliability projects, API design, and database understanding.',
    officialCareersUrl: 'https://careers.walmart.com/',
    transparencyNote: 'Reflects commonly documented campus and off-campus stages.',
  },
  {
    id: 'flipkart',
    name: 'Flipkart',
    category: 'Commerce Platform',
    documentedStages: ['Online Coding Round', 'Machine Coding / LLD Round', 'PS/DS Round', 'Hiring Manager Round'],
    roleFocus: 'Software Development Engineer (SDE-1)',
    codingEmphasis: ['Graphs & DP', 'Clean Machine Coding', 'Design Patterns', 'Extensibility'],
    systemDesignFocus: 'Strong emphasis on modular, runnable Low-Level Design (LLD) within 90 minutes.',
    resumeExpectations: 'Well-structured repositories demonstrating OOP and testability.',
    officialCareersUrl: 'https://www.flipkartcareers.com/',
    transparencyNote: 'Community-reported historical process highlighting Machine Coding rounds.',
  },
  {
    id: 'uber',
    name: 'Uber',
    category: 'Mobility & Logistics',
    documentedStages: ['Online Coding Screen', '2–3 Technical Rounds (DS/Algo + LLD/HLD)', 'Hiring Manager Round'],
    roleFocus: 'Software Engineer',
    codingEmphasis: ['Graphs & Intervals', 'Heaps', 'Concurrency', 'Edge-Case Rigor'],
    systemDesignFocus: 'Real-time dispatch, geospatial indexing intuition, and high availability.',
    resumeExpectations: 'Strong algorithmic rigor and scalable backend projects.',
    officialCareersUrl: 'https://www.uber.com/us/en/careers/',
    transparencyNote: 'Stages vary by region and seniority; verify current role listings on official portal.',
  },
];
