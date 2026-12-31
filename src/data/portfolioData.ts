import type { DeviceRigMode, DeviceScreenInput } from "@/components/three/types";

export type ProjectCategory = "all" | "business" | "products" | "interactive";

export type ProjectImageItem = DeviceScreenInput;

export interface ArchitectureMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  num: string;
  vtName: string;
  title: string;
  shortTitle: string;
  domain: string;
  year: string;
  category: Exclude<ProjectCategory, "all">;
  rigMode: DeviceRigMode;
  rigBadgeLabel: string;
  outcomeLine: string;
  tags: string[];
  summary: string;
  problem: string;
  solution: string;
  capabilities: string[];
  architectureNote: string;
  role: string;
  callouts: string[];
  architectureSummary: ArchitectureMetric[];
  brandIcon?: string;
  liveUrl?: string;
  laptopImage?: DeviceScreenInput;
  phoneImages?: DeviceScreenInput[];
  images: ProjectImageItem[];
}

export interface BusinessSolutionItem {
  num: string;
  title: string;
  hardwareLabel: string;
  painSolved: string;
  whatGetsShipped: string;
  proofLinks: Array<{ projectId: string; label: string }>;
}

export interface EngagementPhaseItem {
  phase: string;
  title: string;
  description: string;
  deliverable: string;
}

export interface CertificationItem {
  id: string;
  issuer: string;
  title: string;
  shortLabel: string;
  issuedDate: string;
  expiryDate?: string;
  certNumber?: string;
  signatory: string;
  institution?: string;
  scope: string;
  previewImage: string;
  badgeImage?: string;
  pdfUrl: string;
}

export interface ExperienceRow {
  year: string;
  role: string;
  org: string;
  detail: string;
}

export interface StackColumnItem {
  id: string;
  index: string;
  title: string;
  focus: string;
  items: string[];
}

export const INQUIRY_PROJECT_TYPES = [
  "Business / Clinic System",
  "Web or Mobile App",
  "Automation / AI Tool",
  "Advisory / Other",
] as const;

export type InquiryProjectType = (typeof INQUIRY_PROJECT_TYPES)[number];

export const PROFILE_DATA = {
  firstName: "Steven Floyd",
  lastName: "Sendrijas",
  displayName: "Steven Sendrijas",
  fullName: "Steven Floyd Sendrijas",
  monogram: "SFS",
  roleLabel: "Systems Engineer",
  positioningTitle: "Independent Software Engineer & Systems Partner",
  school: "STI College",
  campus: "STI College CDO",
  degree: "BS in Information Technology",
  email: "stevensendrijas@gmail.com",
  phone: "09150448104",
  location: "Cagayan de Oro City, Philippines",
  shortLocation: "Cagayan de Oro, PH",
  coordinates: "8.4542° N, 124.6319° E",
  availability: "Accepting client projects",
  facebook: "https://www.facebook.com/steven.sendrijas.5",
  instagram: "https://www.instagram.com/itsme_harutoo/",
  github: "https://github.com/steven23lz",
  avatar: "/assets/graduate.jpg",
} as const;

export const BUSINESS_SOLUTIONS: BusinessSolutionItem[] = [
  {
    num: "01",
    title: "Clinic, LGU & Operations Portals",
    hardwareLabel: "PostgreSQL · RBAC · OCR / QR",
    painSolved:
      "Paper intake forms, disconnected spreadsheets, manual permit queues, and unverified end-of-day cashier tallies.",
    whatGetsShipped:
      "Role-based admin, staff, and client portals with live queue management, billing/cashier tills, OCR/PDF/QR document verification, and audit-logged relational SQL databases.",
    proofLinks: [
      { projectId: "enlogada-clinic", label: "Enlogada Clinic System" },
      { projectId: "business-permit", label: "Business Permit System" },
    ],
  },
  {
    num: "02",
    title: "Mobile Apps & Edge AI Products",
    hardwareLabel: "Expo · React Native · Edge AI",
    painSolved:
      "Teams and founders needing offline-capable Android mobile apps, barcode/AI vision workflows, or QR ticketing without rigid off-the-shelf platform fees.",
    whatGetsShipped:
      "Offline-first Expo / React Native mobile apps with local SQLite/Drizzle storage, Health Connect or camera QR flows, and serverless Cloudflare Workers or Laravel APIs.",
    proofLinks: [
      { projectId: "pawik-platform", label: "Pawik Android App" },
      { projectId: "cinebai-mobile", label: "CineBai QR Ticketing" },
    ],
  },
  {
    num: "03",
    title: "Desktop, Audio & Edge AI Tooling",
    hardwareLabel: ".NET 8 · DirectML · Workers D1",
    painSolved:
      "Specialized local-processing workflows, low-latency desktop audio pipelines, and serverless AI endpoints that require strict quota and admin controls.",
    whatGetsShipped:
      "Self-contained .NET 8 / C# desktop utilities (WASAPI DSP, ONNX DirectML GPU inference) and Cloudflare Workers + D1 edge AI backends with multimodal vision routes and admin credit consoles.",
    proofLinks: [
      { projectId: "micmusicmixer", label: "MicMusicMixer Studio" },
      { projectId: "pawik-platform", label: "Pawik Edge AI Backend" },
    ],
  },
  {
    num: "04",
    title: "Interactive Software & Offline PWAs",
    hardwareLabel: "Offline PWA · Unity 6 URP 2D",
    painSolved:
      "Organizations and educators needing zero-install web tools that work without internet, or structured interactive learning software.",
    whatGetsShipped:
      "Offline-first Progressive Web Apps with Service Worker caching and Unity 6 (URP 2D) / C# educational applications built around clean, maintainable data pipelines.",
    proofLinks: [
      { projectId: "mr-impostor", label: "Mr. Impostor PWA" },
      { projectId: "trivia-attack", label: "Trivia Attack RPG" },
    ],
  },
];

const PAWIK_PHONE_SCREENS: DeviceScreenInput[] = [
  {
    src: "/assets/pawik-mobile-1.png",
    label: "Today & Coach Pawik",
    caption:
      "OLED dark-mode Android daily hub featuring Reef Swimmer 3/22 rank progression, Coach Pawik mascot coaching, 3-Min Morning Launch, and emerald readiness ring.",
    deviceTarget: "phone",
  },
  {
    src: "/assets/pawik-mobile-2.png",
    label: "Strength Workout",
    caption:
      "12-week Steady Shell Strength Program & Run/Walk hub with weekly/session/PR counters, Home Bodyweight Foundation routine, and custom 3D Blender exercise demonstrations.",
    deviceTarget: "phone",
  },
  {
    src: "/assets/pawik-mobile-3.png",
    label: "Food & AI Nutrition",
    caption:
      "Barcode scan, Gemini Photo AI meal vision, and Meal Ideas paired with an offline Filipino + USDA SQLite/Drizzle food log, color-coded macros, and +250 ml water tracking.",
    deviceTarget: "phone",
  },
];

const PAWIK_ADMIN_SCREEN: DeviceScreenInput = {
  src: "/assets/pawik-admin.png",
  label: "Cloud Admin Credits SPA",
  caption:
    "Serverless Cloudflare Workers + D1 /admin console powering the Pawik Android app's Unlimited tiers, pre-granted accounts, and daily Coach Pawik AI quotas (sample demo records).",
  deviceTarget: "laptop",
};

export const PROJECTS_DATA: ProjectItem[] = [
  {
    id: "enlogada-clinic",
    num: "01",
    vtName: "project-enlogada-clinic",
    title: "Enlogada Ultrasound & Diagnostic Clinic Management System",
    shortTitle: "Enlogada Clinic",
    domain: "Healthcare Operations",
    year: "2025—2026",
    category: "business",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · 6 Screens",
    outcomeLine:
      "Unified 8-role diagnostic clinic portal with OCR receipt verification, cashier tills & QR results.",
    tags: [
      "React 19",
      "Vite 8",
      "Tailwind v4",
      "Express 5",
      "PostgreSQL",
      "Tesseract.js OCR",
      "PDF-Lib",
      "QRCode",
    ],
    summary:
      "End-to-end diagnostic clinic platform managing Laboratory, Ultrasound, and Digital X-Ray operations from online appointment booking and QR check-in through cashier reconciliation and publicly verifiable digital results.",
    problem:
      "Diagnostic clinics relying on paper logbooks and separate spreadsheets face slow front-desk queues, manual payment proof verification errors, fragmented modality worklists, and no reliable audit trail for cashier tills or released medical reports.",
    solution:
      "Engineered a single PostgreSQL-backed operations system covering 8 staff and patient roles, QR-based walk-in and appointment check-in, Tesseract.js OCR payment receipt verification, itemized cashier billing with OSCA/PWD and HMO handling, per-modality diagnostic worklists, and QR-authenticated PDF report release.",
    capabilities: [
      "130 Express 5 API routes & 30 normalized PostgreSQL tables (48 FKs)",
      "8 role-based access levels across 32 granular permissions",
      "Tesseract.js in-process OCR payment verification & daily cash-up",
      "Per-modality diagnostic worklists with amendment history",
      "Patient self-service portal with multi-dependent family profiles",
      "Public QR & code-based diagnostic report authentication",
    ],
    architectureNote:
      "Built on React 19, Vite 8, Tailwind CSS v4, Express 5, and raw parameterized PostgreSQL (`pg`) with AsyncLocalStorage transaction scoping. Verified by 412 automated tests (318 Playwright E2E, 64 backend unit, and 30 frontend unit tests).",
    role: "Full-stack architecture, PostgreSQL schema design, RBAC security, OCR/PDF/QR pipelines, and automated E2E QA.",
    callouts: ["130 Routes · 30 Tables · 8 Roles", "412 Automated Tests"],
    architectureSummary: [
      { label: "API & Schema", value: "130 Express 5 routes · 30 PostgreSQL tables" },
      { label: "Access Control", value: "8 RBAC roles · 32 scoped permissions" },
      { label: "Document Ops", value: "Tesseract.js OCR · PDF-Lib · Public QR verify" },
      { label: "Verification", value: "412 automated tests (318 E2E + 94 unit)" },
    ],
    images: [
      {
        src: "/assets/enlogada-admin.png",
        label: "Admin Operations",
        caption:
          "Executive operations dashboard showing daily revenue, live patient queue, department turnaround targets, and HMO alerts.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-desk.png",
        label: "Front-Desk Console",
        caption:
          "Receptionist console managing walk-ins, scheduled appointment check-ins, cashier handoffs, and HMO requests.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-worklist.png",
        label: "Diagnostic Worklist",
        caption:
          "Role-scoped modality worklist with wait-time SLA badges, report attachment, and authorized result release controls.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-billing.png",
        label: "Cashier & Till Queue",
        caption:
          "Cashier terminal aggregating Cash, GCash, and Bank collections with itemized exam billing, HMO, and statutory OSCA/PWD discounts.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-portal.png",
        label: "Patient Portal",
        caption:
          "Self-service patient home supporting multi-dependent family profiles, online booking, digital receipts, and released results.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-verify.png",
        label: "QR Verification",
        caption:
          "Public verification endpoint allowing patients and employers to authenticate clinic-issued diagnostic reports via QR code.",
        deviceTarget: "laptop",
      },
    ],
  },
  {
    id: "pawik-platform",
    num: "02",
    vtName: "project-pawik-platform",
    title: "Pawik — Android Fitness, Nutrition & AI Coaching App",
    shortTitle: "Pawik Android",
    domain: "Mobile App & Edge AI",
    year: "2026",
    category: "products",
    rigMode: "phone-trio",
    rigBadgeLabel: "3D Android App Trio",
    outcomeLine:
      "Offline-first Expo / React Native Android fitness & AI nutrition app with 3D Blender exercise demos, backed by Cloudflare Workers + D1.",
    brandIcon: "/assets/pawik-icon.png",
    tags: [
      "Expo 58",
      "React Native",
      "Android",
      "SQLite / Drizzle ORM",
      "Health Connect",
      "3D Blender Demos",
      "Cloudflare Workers + D1",
    ],
    summary:
      "Flagship offline-first Android fitness, strength training, and AI nutrition companion built with Expo and React Native—featuring the Today & Coach Pawik OLED hub, 12-week strength programming with custom 3D Blender exercise demonstrations, barcode & Gemini Photo AI meal logging, local Filipino + USDA SQLite/Drizzle food data, and Android Health Connect sync, all powered by a serverless Cloudflare Workers + D1 Edge AI backend.",
    problem:
      "Everyday lifters and busy users struggle with bloated fitness apps that break without reliable cellular data, gate basic workout and macro logging behind steep subscriptions, and lack local Filipino nutrition records or clear exercise form guidance.",
    solution:
      "Built an OLED dark-mode Expo / React Native Android app centered on three cohesive tabs: Today & Coach Pawik (readiness ring, rank progression, mascot tips), 12-Week Strength Workout (PR tracking, routines, custom 3D Blender exercise demonstrations), and Food & AI Nutrition (barcode scanning, Gemini Photo AI meal vision, offline Filipino + USDA SQLite/Drizzle database, Android Health Connect sync)—powered behind the scenes by a $0-tier Cloudflare Workers + D1 Edge AI & Admin Credits backend.",
    capabilities: [
      "Today & Coach Pawik OLED hub with readiness ring, 3-Min Morning Launch & mascot guidance",
      "12-week Steady Shell Strength Workout tracker with PRs & custom 3D Blender exercise demos",
      "Food & AI Nutrition Log with barcode scanning, Gemini Photo AI meal vision & +250 ml water log",
      "Offline-first Filipino + USDA SQLite / Drizzle ORM food database & Android Health Connect sync",
      "Serverless Cloudflare Workers + D1 Edge AI backend with RS256 Google OIDC JWT & safety gates",
      "Cloud Admin Credits Manager SPA controlling daily AI quotas & unlimited tiers for mobile users",
    ],
    architectureNote:
      "Engineered mobile-first in Expo 58 / React Native 0.88 for Android with on-device SQLite + Drizzle ORM persistence, Health Connect integration, and custom 3D Blender exercise assets—connected to a serverless Cloudflare Workers + D1 Edge AI & Admin Credits backend.",
    role: "Android mobile engineering (Expo / React Native), local SQLite/Drizzle schema, custom 3D Blender exercise demonstrations, and Cloudflare Workers + D1 Edge AI backend.",
    callouts: ["3 Real Android App Captures", "3D Blender Demos · Offline SQLite · Edge AI"],
    architectureSummary: [
      { label: "Android App", value: "Expo 58 · React Native · OLED Hub · Coach Pawik" },
      { label: "Workouts & Demos", value: "12-Week Strength · PRs · 3D Blender Exercise Demos" },
      { label: "Nutrition & Sync", value: "SQLite + Drizzle (PH + USDA) · Barcode · Photo AI · Health Connect" },
      { label: "Cloud Edge Backend", value: "Cloudflare Workers + D1 · Gemini AI · /admin Credits SPA" },
    ],
    laptopImage: PAWIK_ADMIN_SCREEN,
    phoneImages: PAWIK_PHONE_SCREENS,
    images: [...PAWIK_PHONE_SCREENS, PAWIK_ADMIN_SCREEN],
  },
  {
    id: "business-permit",
    num: "03",
    vtName: "project-business-permit",
    title: "Business Permit & Licensing System",
    shortTitle: "Business Permit",
    domain: "GovTech & LGU Workflow",
    year: "2025",
    category: "business",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · GovTech",
    outcomeLine:
      "Digital municipal registration, permit review, and fee tracking replacing paper LGU folders.",
    tags: ["PHP", "Laravel", "MySQL", "Blade"],
    summary:
      "Web-based local government licensing portal digitizing business registration, permit applications, compliance document reviews, payment tracking, and live applicant status updates.",
    problem:
      "Local business owners and licensing staff lose hours navigating paper folders, repetitive counter follow-ups, and unlinked payment receipts across multi-step municipal permit approvals.",
    solution:
      "Structured a clear Laravel and MySQL workflow where applicants register businesses online, submit permit requirements, and monitor approval stages while administrators review dossiers and verify fee payments from one dashboard.",
    capabilities: [
      "Resident & business entity registration",
      "Structured permit application & renewal workflow",
      "Administrative requirement review & approval routing",
      "Integrated payment status tracking",
      "Real-time applicant status visibility",
      "Role-separated authentication for applicants & LGU staff",
    ],
    architectureNote:
      "Server-rendered Laravel MVC architecture with Blade templates and normalized MySQL tables connecting business entities, permit filings, compliance status, and payment records.",
    role: "Full-stack Laravel development, relational workflow schema, and administrative UI.",
    callouts: ["GovTech LGU Portal", "Laravel · MySQL Workflow"],
    architectureSummary: [
      { label: "Application Core", value: "PHP & Laravel MVC + Blade templates" },
      { label: "Data Persistence", value: "Normalized MySQL permit & payment tables" },
      { label: "Primary Flow", value: "Registration → Review → Payment → Permit Release" },
      { label: "Stakeholders", value: "Business applicants & LGU licensing officers" },
    ],
    images: [
      {
        src: "/assets/Business Permit.png",
        label: "LGU Permit Portal",
        caption:
          "GovTech business registration and permit approval dashboard with application tracking and payment status workflows.",
        deviceTarget: "laptop",
      },
    ],
  },
  {
    id: "cinebai-mobile",
    num: "04",
    vtName: "project-cinebai-mobile",
    title: "CineBai — Mobile Cinema Ticketing & Operations",
    shortTitle: "CineBai Mobile",
    domain: "Hospitality & Ticketing",
    year: "2025",
    category: "business",
    rigMode: "phone",
    rigBadgeLabel: "3D Smartphone · Mobile",
    outcomeLine:
      "Mobile cinema seat booking with DB anti-double-booking locks and camera QR gate validation.",
    tags: ["Expo 55", "React Native 0.83", "NativeWind", "Laravel 12", "Sanctum", "MySQL"],
    summary:
      "Mobile cinema storefront and operations suite combining interactive seat booking with database-level anti-double-booking locks, payment proof verification, customer support chat, and admin QR gate scanning.",
    problem:
      "Independent cinemas selling tickets through manual counters or messaging apps risk seat double-booking during peak showtimes, delayed payment verification, and slow ticket checks at theater doors.",
    solution:
      "Built an Expo / React Native mobile app paired with a Laravel 12 + Sanctum API and MySQL backend enforcing transactional seat locks via unique schedule-seat constraints, in-app support chat, and camera-based QR ticket validation for gate staff.",
    capabilities: [
      "Transactional DB seat locking (unique schedule_seat_id constraint)",
      "Interactive cinema seat map & movie discovery with trailers",
      "Payment proof upload & admin approval queue",
      "Customer-to-staff in-app support chat & notifications",
      "Admin camera QR gate scanner with manual code fallback",
      "Admin CRUD & soft-archive management for movies & showtimes",
    ],
    architectureNote:
      "Expo 55, React Native 0.83, Expo Router, and NativeWind on mobile communicating via token-authenticated Laravel Sanctum 4.0 endpoints to a 10-table MySQL ticketing schema.",
    role: "Mobile frontend engineering, Laravel 12 API architecture, transactional seat-locking schema, and QR gate workflow.",
    callouts: ["DB Transactional Seat Locking", "Admin QR Gate Scanning"],
    architectureSummary: [
      { label: "Mobile Client", value: "Expo 55 · React Native 0.83 · NativeWind" },
      { label: "Backend API", value: "Laravel 12 · Sanctum Auth · MySQL" },
      { label: "Inventory Safety", value: "Unique DB constraint seat locking" },
    ],
    phoneImages: [
      {
        src: "/assets/mobilee.png",
        label: "Mobile Ticketing UI",
        caption:
          "React Native mobile cinema storefront and seat-booking flow backed by Laravel 12 transactional seat locking and QR gate scanning.",
        deviceTarget: "phone",
      },
    ],
    images: [
      {
        src: "/assets/mobilee.png",
        label: "Mobile Ticketing UI",
        caption:
          "React Native mobile cinema storefront and seat-booking flow backed by Laravel 12 transactional seat locking and QR gate scanning.",
        deviceTarget: "phone",
      },
    ],
  },
  {
    id: "micmusicmixer",
    num: "05",
    vtName: "project-micmusicmixer",
    title: "MicMusicMixer — Real-Time Audio & GPU AI Voice Studio",
    shortTitle: "MicMusicMixer",
    domain: "Desktop Systems & Local AI",
    year: "2026",
    category: "products",
    rigMode: "audio-hardware",
    rigBadgeLabel: "3D DSP Console · .NET 8",
    outcomeLine:
      "48 kHz WASAPI virtual mixer with 35 zero-latency DSP FX and zero-Python ONNX DirectML GPU voice AI.",
    brandIcon: "/assets/micmusicmixer-icon.png",
    tags: ["C#", ".NET 8 WPF", "NAudio WASAPI", "ONNX DirectML", "LibVLCSharp", "SkiaSharp"],
    summary:
      "Self-contained Windows desktop audio mixer and local GPU AI voice studio routing 48 kHz microphone, per-app loopback, and music tracks through 35 zero-latency DSP effects and RVC v2 neural voice conversion.",
    problem:
      "Streamers, educators, and online presenters typically juggle fragile multi-app audio chains and Python GPU scripts just to mix audio cleanly or run real-time voice processing without clicks or dropouts.",
    solution:
      "Built a single-file .NET 8 WPF application in C# using NAudio WASAPI low-latency capture/render, native ONNX Runtime DirectML GPU acceleration for RVC v2 (zero Python runtime), auto-ducking, click-free monitoring, and fault-tolerant device hot-unplug recovery.",
    capabilities: [
      "48 kHz WASAPI virtual audio mixer into VB-Audio Virtual Cable",
      "Local GPU RVC v2 voice conversion via ONNX Runtime DirectML",
      "35 zero-latency DSP voice FX, auto-tune & harmony studio",
      "Per-app process loopback capture, local audio & karaoke routing",
      "Click-free headphone monitoring, auto-ducking & hot-unplug recovery",
      "Single-file self-contained Windows x64 .exe with unit test suite",
    ],
    architectureNote:
      "Written in C# on .NET 8 WPF with NAudio WASAPI + WDL resampling, Microsoft.ML.OnnxRuntime.DirectML for AMD/NVIDIA/Intel GPUs, LibVLCSharp, and SkiaSharp custom metering.",
    role: "Desktop systems architecture, 48 kHz DSP audio graph, ONNX DirectML integration, and WPF UI.",
    callouts: ["48 kHz WASAPI + 35 DSP FX", "Zero-Python ONNX DirectML GPU"],
    architectureSummary: [
      { label: "Audio Engine", value: "48 kHz NAudio WASAPI · WDL resampling · Virtual Cable" },
      { label: "Local AI Voice", value: "ONNX Runtime DirectML (RVC v2 on AMD/NVIDIA/Intel)" },
      { label: "DSP & Media", value: "35 zero-latency Voice FX · Auto-ducking · LibVLCSharp" },
      { label: "Packaging", value: "C# / .NET 8 WPF · SkiaSharp · Single-file x64 .exe" },
    ],
    images: [],
  },
  {
    id: "mr-impostor",
    num: "06",
    vtName: "project-mr-impostor",
    title: "Mr. Impostor — Offline-First Pass-and-Play PWA",
    shortTitle: "Mr. Impostor",
    domain: "Offline-First Web App",
    year: "2026",
    category: "interactive",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · Live PWA",
    outcomeLine:
      "Zero-dependency offline social deduction PWA live on Netlify with 700 curated word pairs.",
    liveUrl: "https://mr-impostor.netlify.app",
    tags: ["ES Modules JS", "Service Worker PWA", "Web Audio API", "Screen Wake Lock", "Netlify"],
    summary:
      "Zero-dependency, installable social deduction Progressive Web App built to run completely offline on one shared phone for 3–20 players with 700 curated word pairs and synthesized Web Audio sound effects.",
    problem:
      "Group party apps typically require app-store installs, constant cellular connectivity, or bloated frameworks that drain mobile batteries and fail during travel or weak signal.",
    solution:
      "Shipped a fast, 13-module vanilla ES JavaScript PWA with cache-first Service Worker offline persistence, anti-peek hold-to-reveal role cards, custom JSON word pack import/export, and synthesized Web Audio feedback.",
    capabilities: [
      "Zero framework dependencies & instant cache-first offline playback",
      "700 curated word pairs across 14 categories (including Local/Filipino)",
      "3–20 player pass-and-play lobby with saved groups & hidden roles",
      "Anti-peek hold-to-reveal UX & Screen Wake Lock support",
      "Synthesized Web Audio API sound effects (zero audio asset bloat)",
      "Custom word pack editor with JSON import/export, live on Netlify",
    ],
    architectureNote:
      "13 modular ES JavaScript files with a versioned Service Worker update banner, localStorage state persistence, and responsive mobile-first Noir Dossier styling deployed live on Netlify.",
    role: "Creator, PWA offline architecture, Web Audio synthesis, UX design, and Netlify deployment.",
    callouts: ["Live Offline PWA", "700 Word Pairs · 0 Dependencies"],
    architectureSummary: [
      { label: "Runtime", value: "Vanilla ES Modules (13 files) · 0 external libraries" },
      { label: "Offline Engine", value: "Cache-first Service Worker + Screen Wake Lock" },
      { label: "Content & Audio", value: "700 word pairs (14 categories) · Web Audio SFX" },
      { label: "Deployment", value: "Live on Netlify (mr-impostor.netlify.app)" },
    ],
    images: [
      {
        src: "/assets/impostor-home.png",
        label: "Home Screen",
        caption:
          "Offline-first pass-and-play social deduction PWA home screen in dark dossier styling.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/impostor-play.png",
        label: "Lobby & Role Setup",
        caption:
          "Interactive player roster, saved groups, and hidden-role configuration for 3–20 players on one shared device.",
        deviceTarget: "laptop",
      },
    ],
  },
  {
    id: "trivia-attack",
    num: "07",
    vtName: "project-trivia-attack",
    title: "Trivia Attack — 2D Educational RPG",
    shortTitle: "Trivia Attack",
    domain: "Interactive EdTech Game",
    year: "2026",
    category: "interactive",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · Unity 6",
    outcomeLine:
      "Unity 6.5 (URP 2D) educational RPG powered by 1,449 verified curriculum questions across 5 worlds.",
    tags: ["Unity 6.5 (URP 2D)", "C#", "SpriteAnimator", "JSON Data"],
    summary:
      "Turn-based 2D educational RPG in Unity 6.5 (URP 2D) and C# where players progress across 5 academic worlds—from Elementary to Doctorate—by solving timed trivia challenges across 6 subjects.",
    problem:
      "Static quiz sheets struggle to hold learner attention during sustained review across multi-level school curricula.",
    solution:
      "Combined a structured JSON bank of 1,449 verified trivia questions with turn-based RPG combat, speed-bonus combos, 18 tiered power-ups, 22 Honours badges, and programmatic C# Editor scene builders.",
    capabilities: [
      "1,449 verified trivia questions across 6 academic subjects",
      "5 progressive academic worlds (Elementary to Doctorate)",
      "5 game modes including Boss Rush & timed speed combos",
      "18 collectible power-ups & 22 Honours progression badges",
      "Custom frame-accurate 8-frame C# SpriteAnimator",
      "Programmatic Unity C# scene builders & JSON content pipeline",
    ],
    architectureNote:
      "Built in Unity 6.5 (URP 2D) with modular C# state machines, 9-sliced pixel UI, and data-driven JSON curriculum packs.",
    role: "Lead game developer, C# gameplay architecture, custom sprite animation system, and UI engineering.",
    callouts: ["1,449 Verified Questions", "Unity 6.5 (URP 2D) · C#"],
    architectureSummary: [
      { label: "Engine", value: "Unity 6.5 (URP 2D) · C# gameplay systems" },
      { label: "Content Bank", value: "1,449 verified questions · 5 academic worlds" },
      { label: "Systems", value: "Turn-based combat · 18 power-ups · 22 badges" },
      { label: "Tooling", value: "Custom SpriteAnimator & C# scene builders" },
    ],
    images: [
      {
        src: "/assets/trivia-battle.png",
        label: "RPG Battle Scene",
        caption:
          "Turn-based educational RPG combat encounter with speed-bonus timer and equipped power-ups.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/trivia-menu.png",
        label: "Main Menu & Modes",
        caption:
          "Main menu, academic world selection, game mode cards, and Honours badge progression.",
        deviceTarget: "laptop",
      },
    ],
  },
];

export const ENGAGEMENT_PHASES: EngagementPhaseItem[] = [
  {
    phase: "PHASE 01",
    title: "Workflow Audit & Scope",
    description:
      "Map your current manual workflow, staff roles, compliance needs, and bottlenecks so we build only what directly solves the operational problem.",
    deliverable: "Written feature scope, milestones & data plan",
  },
  {
    phase: "PHASE 02",
    title: "Schema & Interface Blueprint",
    description:
      "Design normalized relational tables, role permissions, and interactive screen layouts before heavy engineering begins—preventing costly rewrites.",
    deliverable: "Database schema & clickable interface sign-off",
  },
  {
    phase: "PHASE 03",
    title: "Iterative Engineering & QA",
    description:
      "Build APIs, business rules, and frontend or mobile interfaces in reviewable increments backed by automated tests and real-device verification.",
    deliverable: "Live staging builds tested on your devices",
  },
  {
    phase: "PHASE 04",
    title: "Launch, Training & Handover",
    description:
      "Deploy cleanly to production, onboard your staff on day-to-day workflows, and provide full source ownership with a clear support path.",
    deliverable: "Deployed system, documentation & source handover",
  },
];

export const CERTIFICATIONS_DATA: CertificationItem[] = [
  {
    id: "cert-ecc-ehe",
    issuer: "EC-Council",
    title: "Ethical Hacking Essentials (E|HE)",
    shortLabel: "EC-Council E|HE",
    issuedDate: "14 December 2026",
    expiryDate: "13 December 2029",
    certNumber: "ECC9386571420",
    signatory: "Jay Bavisi · CEO & President",
    scope:
      "Awarded upon passing the EC-Council E|HE examination, validating foundational ethical hacking principles and penetration testing concepts across network, web application, and social engineering security scenarios.",
    previewImage: "/assets/ecc-ehe-preview.png",
    badgeImage: "/assets/ecc-ehe-badge.png",
    pdfUrl: "/assets/ecc-ehe-certificate.pdf",
  },
  {
    id: "cert-oracle-java",
    issuer: "Oracle Academy",
    title: "Java Fundamentals — Award of Course Completion",
    shortLabel: "Oracle Academy Java",
    issuedDate: "19 June 2024",
    signatory: "Beronika Peña · Oracle Academy Instructor",
    institution: "STI College",
    scope:
      "Official Oracle Academy Award of Course Completion recognizing foundational mastery of object-oriented Java programming, data structures, and structured algorithmic design.",
    previewImage: "/assets/certificate-preview.png",
    pdfUrl: "/assets/certificate.pdf",
  },
];

export const EXPERIENCE_TIMELINE: ExperienceRow[] = [
  {
    year: "Dec 2026",
    role: "Ethical Hacking Essentials (E|HE) Certified",
    org: "EC-Council · Cert #ECC9386571420",
    detail:
      "Passed the EC-Council E|HE credential (valid through Dec 2029), reinforcing security-first web application, RBAC, and network engineering practices.",
  },
  {
    year: "2025—2026",
    role: "Independent Systems & Product Engineer",
    org: "Enlogada Clinic · Pawik · MicMusicMixer · Mr. Impostor",
    detail:
      "Architected full clinic operations software (130 routes, 30 PostgreSQL tables, 412 automated tests), the Pawik Android fitness & AI coaching app backed by Cloudflare Workers + D1, a .NET 8 GPU audio studio, and an offline-first PWA.",
  },
  {
    year: "2025",
    role: "Full-Stack Web & Mobile Systems Developer",
    org: "LGU Business Permits · CineBai Mobile · Trivia Attack",
    detail:
      "Shipped GovTech business licensing workflows in Laravel/MySQL, transactional mobile cinema QR ticketing in Expo + Laravel 12, and a 1,449-question Unity 6 educational RPG.",
  },
  {
    year: "Jun 2024",
    role: "Java Fundamentals — Award of Course Completion",
    org: "Oracle Academy · STI College",
    detail:
      "Completed Oracle Academy Java Fundamentals (signed by Beronika Peña, Oracle Academy Instructor) covering OOP architecture and algorithmic problem solving.",
  },
  {
    year: "2022—Now",
    role: "BS in Information Technology (BSIT)",
    org: "STI College · Cagayan de Oro",
    detail:
      "Focused on software engineering, relational database architecture, full-stack web & mobile systems, and security-conscious delivery.",
  },
];

export const STACK_MATRIX: StackColumnItem[] = [
  {
    id: "frontend-mobile",
    index: "01",
    title: "Frontend & Mobile",
    focus: "Responsive portals, offline PWAs & cross-platform apps",
    items: [
      "React 19 / TypeScript",
      "Vite & Tailwind CSS",
      "Expo & React Native",
      "NativeWind & Expo Router",
      "Service Worker PWAs",
      "Accessible UI & WCAG AA",
    ],
  },
  {
    id: "backend-apis",
    index: "02",
    title: "Backend & Edge APIs",
    focus: "RBAC workflows, transactional locks & serverless AI",
    items: [
      "Node.js & Express 5",
      "PHP & Laravel 12",
      "Laravel Sanctum & JWT",
      "Cloudflare Workers",
      "Gemini Multimodal API",
      "REST Architecture & OCR",
    ],
  },
  {
    id: "databases-data",
    index: "03",
    title: "Databases & Data",
    focus: "Normalized schemas, audit trails & local-first storage",
    items: [
      "PostgreSQL (pg SQL)",
      "MySQL & Transactions",
      "Cloudflare D1 SQLite",
      "Expo SQLite & Drizzle ORM",
      "PDF-Lib & QR Verification",
      "CSV Reporting & Exports",
    ],
  },
  {
    id: "desktop-security-qa",
    index: "04",
    title: "Desktop, Security & QA",
    focus: "Native systems, automated tests & security fundamentals",
    items: [
      "C# / .NET 8 WPF",
      "NAudio WASAPI & ONNX DirectML",
      "Unity 6.5 (URP 2D)",
      "Playwright E2E & Vitest",
      "EC-Council E|HE Security",
      "Java · Git · Netlify",
    ],
  },
];
