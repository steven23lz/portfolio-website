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
  "Custom Desktop or AI Tool",
  "Consultation / Other",
] as const;

export type InquiryProjectType = (typeof INQUIRY_PROJECT_TYPES)[number];

export const PROFILE_DATA = {
  firstName: "Steven Floyd",
  lastName: "Sendrijas",
  displayName: "Steven Sendrijas",
  fullName: "Steven Floyd Sendrijas",
  monogram: "SFS",
  roleLabel: "Software Developer",
  positioningTitle: "Independent Software Developer for Businesses & Founders",
  school: "STI College",
  campus: "STI College CDO",
  degree: "BS in Information Technology",
  email: "stevensendrijas@gmail.com",
  phone: "09150448104",
  location: "Cagayan de Oro City, Philippines",
  shortLocation: "Cagayan de Oro, PH",
  coordinates: "8.4542° N, 124.6319° E",
  availability: "Open for client projects",
  facebook: "https://www.facebook.com/steven.sendrijas.5",
  instagram: "https://www.instagram.com/itsme_harutoo/",
  github: "https://github.com/steven23lz",
  avatar: "/assets/graduate.jpg",
} as const;

export const BUSINESS_SOLUTIONS: BusinessSolutionItem[] = [
  {
    num: "01",
    title: "Clinic, Office & Daily Operations Systems",
    hardwareLabel: "Web Portals & Daily Ops",
    painSolved:
      "Paper logbooks, scattered Excel files, slow counter queues, and stressful end-of-day cash counts where mistakes slip through.",
    whatGetsShipped:
      "One clean web portal tailored to your business—with separate views for owners, front desk, staff, and customers, live queues, billing and cashier reports, and QR-verified digital records.",
    proofLinks: [
      { projectId: "enlogada-clinic", label: "Enlogada Clinic System" },
      { projectId: "business-permit", label: "Business Permit System" },
    ],
  },
  {
    num: "02",
    title: "Customer Mobile Apps (Android & iOS)",
    hardwareLabel: "Mobile Apps & Ticketing",
    painSolved:
      "Businesses and founders who need a fast, reliable mobile app—for bookings, QR entry, or everyday tracking—without paying steep third-party app commissions.",
    whatGetsShipped:
      "Smooth mobile apps that even work offline when signal drops, complete with seat or appointment booking, camera barcode/QR scanning, photo AI helpers, and an admin panel for your team.",
    proofLinks: [
      { projectId: "pawik-platform", label: "Pawik Android App" },
      { projectId: "cinebai-mobile", label: "CineBai Ticketing App" },
    ],
  },
  {
    num: "03",
    title: "Custom Desktop & AI Tools",
    hardwareLabel: "Windows Apps & Smart Tools",
    painSolved:
      "Specialized work where off-the-shelf web apps aren't fast enough, or teams that want practical AI helpers (like photo scanning or chat) without runaway monthly API bills.",
    whatGetsShipped:
      "Fast standalone Windows desktop software and lightweight cloud AI features with clear usage limits and simple admin controls so costs stay predictable.",
    proofLinks: [
      { projectId: "micmusicmixer", label: "MicMusicMixer Studio" },
      { projectId: "pawik-platform", label: "Pawik AI & Admin" },
    ],
  },
  {
    num: "04",
    title: "Browser Web Apps & Interactive Learning",
    hardwareLabel: "Instant Web & EdTech",
    painSolved:
      "Schools, events, or communities that want engaging web tools or educational games people can open immediately without heavy installs or reliable Wi-Fi.",
    whatGetsShipped:
      "Lightweight browser apps that work even in Airplane Mode and interactive 2D educational games built to keep students and groups engaged.",
    proofLinks: [
      { projectId: "mr-impostor", label: "Mr. Impostor Web App" },
      { projectId: "trivia-attack", label: "Trivia Attack RPG" },
    ],
  },
];

const PAWIK_PHONE_SCREENS: DeviceScreenInput[] = [
  {
    src: "/assets/pawik-mobile-1.png",
    label: "Today & Coach Pawik",
    caption:
      "Daily home screen with quick morning check-in, readiness ring, rank progress, and bite-sized tips from Coach Pawik.",
    deviceTarget: "phone",
  },
  {
    src: "/assets/pawik-mobile-2.png",
    label: "Strength Workout",
    caption:
      "12-week guided strength and running tracker with personal-record counts, home routines, and built-in 3D exercise demos.",
    deviceTarget: "phone",
  },
  {
    src: "/assets/pawik-mobile-3.png",
    label: "Food & AI Nutrition",
    caption:
      "Snap a meal photo or scan a barcode to log Filipino and everyday foods, track daily calories and protein, and log water in one tap.",
    deviceTarget: "phone",
  },
];

const PAWIK_ADMIN_SCREEN: DeviceScreenInput = {
  src: "/assets/pawik-admin.png",
  label: "Admin Quota Dashboard",
  caption:
    "Simple companion admin dashboard for managing member access, unlimited tiers, and daily AI photo/chat limits (sample demo data).",
  deviceTarget: "laptop",
};

export const PROJECTS_DATA: ProjectItem[] = [
  {
    id: "enlogada-clinic",
    num: "01",
    vtName: "project-enlogada-clinic",
    title: "Enlogada Ultrasound & Diagnostic Clinic System",
    shortTitle: "Enlogada Clinic",
    domain: "Healthcare & Clinic Ops",
    year: "2025—2026",
    category: "business",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · 6 Screens",
    outcomeLine:
      "All-in-one clinic portal—from online booking and QR check-in to cashiering and verified digital lab results.",
    tags: ["React", "TypeScript", "Node.js", "PostgreSQL", "Receipt Scanner", "QR Reports"],
    summary:
      "Complete daily operations system for a diagnostic clinic offering Laboratory, Ultrasound, and X-Ray services—connecting online patient booking, front-desk queues, cashiering, and verified digital medical results.",
    problem:
      "Clinics running on paper logbooks and separate spreadsheets deal with slow front-desk lines, manual payment slip mistakes, misplaced lab results, and stressful end-of-day cash counts.",
    solution:
      "Built one connected system for the entire clinic: patients book online and check in by scanning a QR code, cashiers verify GCash and bank slips faster with built-in receipt scanning and Senior/PWD/HMO discounts, lab and ultrasound staff release digital reports, and owners track daily income from one screen.",
    capabilities: [
      "Dedicated screens for owners, receptionists, doctors, lab staff, cashiers, and patients",
      "Fast QR check-in for online appointments plus walk-in queue ticketing",
      "Built-in receipt reader to speed up GCash and bank transfer payment checks",
      "Cashier billing with Senior/PWD discounts, HMO tracking, and daily cash-up summaries",
      "Family-friendly patient portal for booking appointments and downloading results",
      "Public QR scan so patients or employers can verify a clinic report is authentic",
    ],
    architectureNote:
      "Under the hood: React 19, Vite, Tailwind CSS, Express, and PostgreSQL with built-in Tesseract OCR receipt reading, automated PDF report generation, QR verification, and full end-to-end automated testing.",
    role: "End-to-end design, full-stack development, database setup, and staff workflow testing.",
    callouts: ["Booking to Cashier in One System", "QR Check-In & Digital Results"],
    architectureSummary: [
      { label: "Who Uses It", value: "Clinic owners, front desk, lab/ultrasound staff, cashiers & patients" },
      { label: "Payments & Billing", value: "Cash, GCash & Bank · Receipt OCR · Senior/PWD & HMO" },
      { label: "Medical Results", value: "Digital PDF reports with public QR authenticity check" },
      { label: "Tech Stack", value: "React 19 · Express · PostgreSQL · Playwright tested" },
    ],
    images: [
      {
        src: "/assets/enlogada-admin.png",
        label: "Owner Dashboard",
        caption:
          "At-a-glance clinic overview showing daily collections, live waiting queue, department speed, and pending HMO approvals.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-desk.png",
        label: "Front-Desk Console",
        caption:
          "Reception view for checking in walk-ins and online bookings, routing patients to cashier, and handling HMO requests.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-worklist.png",
        label: "Lab & Ultrasound Queue",
        caption:
          "Clean queue for lab, ultrasound, and X-ray staff showing wait times, file uploads, and result release controls.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-billing.png",
        label: "Cashier & Billing",
        caption:
          "Cashier counter tracking Cash, GCash, and Bank payments with itemized tests, HMO coverage, and Senior/PWD discounts.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-portal.png",
        label: "Patient Portal",
        caption:
          "Self-service portal where patients can manage family profiles, book visits online, and view released results anytime.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/enlogada-verify.png",
        label: "QR Result Check",
        caption:
          "Public QR verification page so patients, schools, or employers can instantly confirm a clinic report is real.",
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
    domain: "Mobile App & Consumer AI",
    year: "2026",
    category: "products",
    rigMode: "phone-trio",
    rigBadgeLabel: "3D Android App Trio",
    outcomeLine:
      "Fast offline Android fitness & nutrition app with photo meal scanning, guided workouts, and 3D exercise demos.",
    brandIcon: "/assets/pawik-icon.png",
    tags: ["React Native", "Android", "Offline Storage", "Photo Meal AI", "3D Exercise Demos", "Cloudflare"],
    summary:
      "Offline-friendly Android fitness and nutrition app featuring daily coaching, guided 12-week strength workouts with custom 3D exercise animations, barcode and photo-based meal logging with Filipino foods, and Health Connect sync.",
    problem:
      "Most fitness apps lock basic meal and workout tracking behind pricey subscriptions, stop working smoothly without mobile data, and rarely include everyday Filipino food entries.",
    solution:
      "Built a fast, clean dark-mode Android app organized around three clear tabs: Today & Coach Pawik (daily readiness, streaks, and quick tips), Strength Workout (12-week programs, personal records, and custom 3D exercise demos), and Food & AI Nutrition (barcode scanner, snap-a-photo meal logging, local Filipino foods, and Health Connect sync)—paired with a lightweight admin panel to control AI usage costs.",
    capabilities: [
      "Daily home hub with readiness ring, rank progress, and Coach Pawik guidance",
      "12-week guided strength and running programs with personal-record tracking",
      "Custom 3D exercise demonstration videos so users can check proper form anytime",
      "Snap-a-photo AI meal scanner, barcode lookup, and built-in Filipino food database",
      "Works offline on the phone and syncs activity with Android Health Connect",
      "Simple admin panel to grant accounts and cap daily AI usage so hosting stays low-cost",
    ],
    architectureNote:
      "Under the hood: Expo / React Native for Android with on-device SQLite (Drizzle ORM) for instant offline speed, Health Connect, custom Blender 3D exercise clips, and a low-cost Cloudflare Workers + D1 backend for Gemini AI.",
    role: "Mobile app design & engineering, 3D exercise animations, nutrition database, and cloud AI backend.",
    callouts: ["Real Android App Captures", "Works Offline · Photo Meal AI · 3D Demos"],
    architectureSummary: [
      { label: "Mobile Experience", value: "Android dark-mode app · Instant offline logging" },
      { label: "Workouts", value: "12-week strength plans · PR tracking · 3D form demos" },
      { label: "Food & Coaching", value: "Filipino + standard foods · Barcode & Photo AI · Health Connect" },
      { label: "Backend & Cost", value: "Low-cost Cloudflare Workers cloud + Admin quota controls" },
    ],
    laptopImage: PAWIK_ADMIN_SCREEN,
    phoneImages: PAWIK_PHONE_SCREENS,
    images: [...PAWIK_PHONE_SCREENS, PAWIK_ADMIN_SCREEN],
  },
  {
    id: "business-permit",
    num: "03",
    vtName: "project-business-permit",
    title: "Business Permit & Licensing Portal",
    shortTitle: "Business Permit",
    domain: "Local Government & Licensing",
    year: "2025",
    category: "business",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · Licensing",
    outcomeLine:
      "Online business registration, document review, and permit tracking—replacing paper office folders.",
    tags: ["PHP", "Laravel", "MySQL", "Web Portal"],
    summary:
      "Online licensing portal that lets local business owners apply for permits, upload requirements, and check approval progress while helping office staff review applications and payments in one place.",
    problem:
      "Business owners and office staff lose hours dealing with thick paper folders, repeated counter follow-ups, and hard-to-track payment receipts across multi-step permit approvals.",
    solution:
      "Built a clear web portal where owners register their business and submit requirements online, track every approval step without lining up, and let staff review dossiers and confirm payments from one organized dashboard.",
    capabilities: [
      "Online resident and business registration",
      "Step-by-step permit application and renewal submission",
      "Staff review queue for checking uploaded requirements",
      "Clear fee and payment status tracking",
      "Live status updates so applicants stop calling for follow-ups",
      "Separate accounts for business applicants and licensing staff",
    ],
    architectureNote:
      "Under the hood: Laravel MVC web application with Blade views and MySQL linking business registrations, submitted requirements, staff approvals, and payment records.",
    role: "Full-stack web development, approval workflow setup, and staff dashboard UI.",
    callouts: ["Paperless Permit Workflow", "Live Applicant Tracking"],
    architectureSummary: [
      { label: "Built For", value: "Local business owners & municipal licensing staff" },
      { label: "Core Flow", value: "Register → Upload Docs → Staff Review → Payment → Permit" },
      { label: "Tech Stack", value: "PHP · Laravel · MySQL" },
    ],
    images: [
      {
        src: "/assets/Business Permit.png",
        label: "Permit Dashboard",
        caption:
          "Online business registration and licensing dashboard with document review and payment status tracking.",
        deviceTarget: "laptop",
      },
    ],
  },
  {
    id: "cinebai-mobile",
    num: "04",
    vtName: "project-cinebai-mobile",
    title: "CineBai — Mobile Cinema Ticketing App",
    shortTitle: "CineBai Mobile",
    domain: "Cinema & Event Ticketing",
    year: "2025",
    category: "business",
    rigMode: "phone",
    rigBadgeLabel: "3D Smartphone · Mobile",
    outcomeLine:
      "Mobile seat booking with automatic double-booking protection and fast QR ticket scanning at the door.",
    tags: ["React Native", "Expo", "Laravel", "MySQL", "QR Entry"],
    summary:
      "Mobile cinema app and staff control panel letting moviegoers browse showtimes, pick exact seats, pay, chat with support, and enter the theater with a quick QR scan—with zero third-party ticketing fees.",
    problem:
      "Independent cinemas taking bookings through manual counters or chat messages risk accidentally selling the same seat twice during peak hours and dealing with slow lines at theater doors.",
    solution:
      "Built a mobile ticketing app connected to a secure booking backend that locks selected seats immediately so double-booking can't happen, lets staff approve payments and answer customer chat in-app, and turns any staff phone camera into a fast QR gate scanner.",
    capabilities: [
      "Automatic seat locking so two customers can never book the same seat",
      "Interactive movie catalog, trailers, and visual seat picker",
      "Payment proof upload with quick staff approval queue",
      "Built-in customer support chat and booking notifications",
      "Phone-camera QR ticket scanner at theater doors (plus manual code lookup)",
      "Simple admin controls to update movies, schedules, and prices",
    ],
    architectureNote:
      "Under the hood: Expo / React Native mobile app connected to a Laravel 12 + Sanctum API and MySQL with strict seat-reservation locking.",
    role: "Mobile app development, booking backend, anti-double-booking logic, and QR door scanning.",
    callouts: ["Zero Double-Booked Seats", "Phone-Camera QR Door Entry"],
    architectureSummary: [
      { label: "For Customers", value: "Browse movies, pick exact seats, pay & get QR ticket" },
      { label: "For Staff", value: "Approve payments, reply to support chat & scan QR at door" },
      { label: "Tech Stack", value: "Expo · React Native · Laravel 12 · MySQL" },
    ],
    phoneImages: [
      {
        src: "/assets/mobilee.png",
        label: "Mobile Booking Flow",
        caption:
          "Mobile cinema app for browsing showtimes, picking seats, and generating QR tickets for fast theater entry.",
        deviceTarget: "phone",
      },
    ],
    images: [
      {
        src: "/assets/mobilee.png",
        label: "Mobile Booking Flow",
        caption:
          "Mobile cinema app for browsing showtimes, picking seats, and generating QR tickets for fast theater entry.",
        deviceTarget: "phone",
      },
    ],
  },
  {
    id: "micmusicmixer",
    num: "05",
    vtName: "project-micmusicmixer",
    title: "MicMusicMixer — Windows Audio & Voice Studio",
    shortTitle: "MicMusicMixer",
    domain: "Desktop Audio & Creator Tool",
    year: "2026",
    category: "products",
    rigMode: "audio-hardware",
    rigBadgeLabel: "3D Audio Console · Windows",
    outcomeLine:
      "One clean Windows app to mix microphone, background music, and studio voice effects into live calls or streams.",
    brandIcon: "/assets/micmusicmixer-icon.png",
    tags: ["C#", ".NET 8", "Windows Desktop", "Real-Time Audio", "Local GPU Voice AI"],
    summary:
      "Standalone Windows desktop mixer that combines microphone input, music tracks, and live voice effects into Zoom, Discord, or OBS—with zero lag, auto-ducking, and local GPU voice processing that needs no extra setup.",
    problem:
      "Streamers, teachers, and presenters usually have to juggle three or four fragile apps and manual scripts just to blend their mic, music, and clean voice effects without audio glitches.",
    solution:
      "Built a single self-contained Windows app that routes mic, local music, and app sound smoothly into any call or stream—automatically lowering music when you speak, offering 35 instant voice effects, and running local GPU voice tools directly on your PC.",
    capabilities: [
      "Mix microphone, music tracks, and individual app audio into Discord, Zoom, or OBS",
      "Auto-ducking gently lowers background music whenever you speak",
      "35 instant zero-lag voice effects, vocal tuning, and clean headphone monitoring",
      "Local GPU AI voice changer that runs directly on AMD, NVIDIA, or Intel PCs",
      "Recovers automatically if a USB mic or headset gets unplugged mid-session",
      "Ships as one simple Windows .exe with no Python or complex installs",
    ],
    architectureNote:
      "Under the hood: C# on .NET 8 WPF using NAudio WASAPI for low-latency 48 kHz audio, ONNX Runtime DirectML for native GPU acceleration, LibVLCSharp, and SkiaSharp metering.",
    role: "Desktop app engineering, real-time audio pipeline, local GPU AI integration, and UI design.",
    callouts: ["Single-App Live Audio Mixing", "Runs Locally on Your PC GPU"],
    architectureSummary: [
      { label: "Best For", value: "Streamers, podcasters, online educators & presenters" },
      { label: "Audio Features", value: "Live mic + music mixing · Auto-ducking · 35 instant FX" },
      { label: "Local AI", value: "Built-in GPU voice studio with zero cloud fees or Python" },
      { label: "Tech Stack", value: "C# · .NET 8 WPF · NAudio · ONNX DirectML" },
    ],
    images: [],
  },
  {
    id: "mr-impostor",
    num: "06",
    vtName: "project-mr-impostor",
    title: "Mr. Impostor — Offline Party Game Web App",
    shortTitle: "Mr. Impostor",
    domain: "Offline Browser App",
    year: "2026",
    category: "interactive",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · Live Web App",
    outcomeLine:
      "Pass-and-play social party game that opens instantly in any phone browser—even in Airplane Mode.",
    liveUrl: "https://mr-impostor.netlify.app",
    tags: ["JavaScript", "Offline Web App", "Mobile-First", "Netlify"],
    summary:
      "Instant pass-and-play word deduction game for 3–20 players on a single shared phone—works completely offline after opening once, with 700 word pairs and hold-to-reveal role cards.",
    problem:
      "Group party games usually force everyone to download an app and rely on mobile data, which breaks during road trips or indoor hangouts with weak signal.",
    solution:
      "Built a fast, lightweight web app that opens straight in Safari or Chrome, keeps working even in Airplane Mode, includes 700 word pairs (including Filipino categories), prevents peeking with hold-to-reveal cards, and lets groups create and share custom word packs.",
    capabilities: [
      "Opens instantly in any phone browser and works fully offline",
      "700 curated word pairs across 14 categories including local Filipino topics",
      "Supports 3–20 players on one shared phone with saved friend groups",
      "Hold-to-reveal secret role cards so nobody accidentally peeks",
      "Built-in crisp sound effects without heavy downloads",
      "Custom word pack creator with easy shareable export/import",
    ],
    architectureNote:
      "Under the hood: Lightweight modular JavaScript (zero heavy frameworks) with offline Service Worker caching, Web Audio sound effects, and Screen Wake Lock deployed live on Netlify.",
    role: "Creator, mobile UX design, offline web engineering, and live deployment.",
    callouts: ["Live at mr-impostor.netlify.app", "Works Fully Offline · 700 Word Pairs"],
    architectureSummary: [
      { label: "Play Style", value: "3–20 players passing one phone · Instant browser launch" },
      { label: "Offline Ready", value: "Works in Airplane Mode after opening once" },
      { label: "Live Link", value: "mr-impostor.netlify.app" },
    ],
    images: [
      {
        src: "/assets/impostor-home.png",
        label: "Home Screen",
        caption: "Clean dark home screen ready to start a round in seconds—even offline.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/impostor-play.png",
        label: "Lobby & Setup",
        caption: "Quick player roster, saved groups, and round settings for 3–20 players on one phone.",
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
    domain: "Educational Game",
    year: "2026",
    category: "interactive",
    rigMode: "laptop",
    rigBadgeLabel: "3D Laptop · Unity 2D",
    outcomeLine:
      "2D educational RPG that turns school review across 6 subjects into timed boss battles and progression.",
    tags: ["Unity 2D", "C#", "Game Design", "EdTech"],
    summary:
      "Turn-based 2D pixel-art educational RPG where students battle through 5 school stages—from Elementary to Doctorate—by answering timed questions across 6 subjects.",
    problem:
      "Plain paper worksheets and static quiz apps quickly feel repetitive, making it hard for students to stay engaged during long review sessions.",
    solution:
      "Turned 1,449 verified school questions into a full 2D RPG with speed-bonus combos, 5 game modes including Boss Rush, 18 collectible power-ups, and 22 unlockable honours badges.",
    capabilities: [
      "1,449 verified review questions covering 6 core academic subjects",
      "5 progressive worlds taking players from Elementary to Doctorate",
      "5 replayable modes including Boss Rush and speed-bonus combos",
      "18 collectible power-ups and 22 unlockable honours badges",
      "Custom pixel-art character animations and retro chiptune soundtrack",
    ],
    architectureNote:
      "Under the hood: Unity 6.5 (URP 2D) and C# with custom sprite animation tooling and structured JSON question banks for easy curriculum updates.",
    role: "Lead game developer, C# gameplay systems, animation tooling, and UI design.",
    callouts: ["1,449 Verified Questions", "5 Academic Worlds · Boss Rush"],
    architectureSummary: [
      { label: "Goal", value: "Make multi-subject school review genuinely fun to replay" },
      { label: "Content", value: "1,449 questions · 6 subjects · 5 worlds · 22 badges" },
      { label: "Tech Stack", value: "Unity 6.5 (URP 2D) · C# · JSON data" },
    ],
    images: [
      {
        src: "/assets/trivia-battle.png",
        label: "Battle Mode",
        caption: "Timed turn-based quiz battle with speed-bonus combos and equipped power-ups.",
        deviceTarget: "laptop",
      },
      {
        src: "/assets/trivia-menu.png",
        label: "Worlds & Modes",
        caption: "Main menu showing world progression, 6 game modes, and unlocked honours badges.",
        deviceTarget: "laptop",
      },
    ],
  },
];

export const ENGAGEMENT_PHASES: EngagementPhaseItem[] = [
  {
    phase: "STEP 01",
    title: "Talk Through the Workflow",
    description:
      "We walk through how your team works today, where things slow down, and what you actually need—so we don't waste budget on features nobody will use.",
    deliverable: "Clear project scope, timeline & plan",
  },
  {
    phase: "STEP 02",
    title: "Preview the Screens First",
    description:
      "Before full development starts, I lay out the key screens and user flows so you can review and request changes early—when changes are fast and cheap.",
    deliverable: "Approved screen layouts & user flow",
  },
  {
    phase: "STEP 03",
    title: "Build & Test Together",
    description:
      "You get working progress builds along the way so you and your staff can click through on real laptops or phones and catch real-world edge cases early.",
    deliverable: "Working demo builds tested on real devices",
  },
  {
    phase: "STEP 04",
    title: "Launch, Train & Hand Over",
    description:
      "I handle deployment, walk your staff through daily use, and hand over full ownership of your code and system with ongoing support if you need it.",
    deliverable: "Live system, staff guide & full code ownership",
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
      "Earned by passing the EC-Council E|HE exam—backing up how I protect client logins, customer records, and business web apps against common security threats.",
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
      "Official Oracle Academy certificate recognizing strong foundations in object-oriented software design and structured problem solving.",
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
      "Passed the EC-Council E|HE certification (valid through Dec 2029), strengthening how I secure client business portals, accounts, and customer data.",
  },
  {
    year: "2025—2026",
    role: "Independent Software & App Developer",
    org: "Enlogada Clinic · Pawik · MicMusicMixer · Mr. Impostor",
    detail:
      "Built a complete diagnostic clinic management portal from online booking to digital lab results, the Pawik offline Android fitness & AI coaching app, a Windows live audio mixer, and a live offline web party game.",
  },
  {
    year: "2025",
    role: "Web & Mobile Systems Developer",
    org: "Business Permits · CineBai Mobile · Trivia Attack",
    detail:
      "Built a paperless local business permit portal, a mobile cinema seat-booking and QR door-scanning app, and a 2D educational quiz RPG.",
  },
  {
    year: "Jun 2024",
    role: "Java Fundamentals — Award of Course Completion",
    org: "Oracle Academy · STI College",
    detail:
      "Completed Oracle Academy Java Fundamentals (signed by Beronika Peña, Oracle Academy Instructor) covering clean software design and problem solving.",
  },
  {
    year: "2022—Now",
    role: "BS in Information Technology (BSIT)",
    org: "STI College · Cagayan de Oro",
    detail:
      "Focused on building dependable business software, web and mobile apps, clean data management, and security fundamentals.",
  },
];

export const STACK_MATRIX: StackColumnItem[] = [
  {
    id: "frontend-mobile",
    index: "01",
    title: "Websites & Mobile Apps",
    focus: "Fast, clean interfaces for laptops, tablets, and phones",
    items: [
      "React & TypeScript",
      "Tailwind CSS",
      "Expo & React Native (Android / iOS)",
      "Offline-Ready Web Apps (PWA)",
      "Mobile-First & Accessible UI",
      "Interactive 3D (Three.js)",
    ],
  },
  {
    id: "backend-apis",
    index: "02",
    title: "Backends & Integrations",
    focus: "User accounts, business rules, payments & smart AI features",
    items: [
      "Node.js & Express",
      "PHP & Laravel",
      "Secure Login & Staff Roles",
      "Cloudflare Workers (Low-Cost Cloud)",
      "AI Photo Vision & Chat",
      "Receipt OCR & QR Scanning",
    ],
  },
  {
    id: "databases-data",
    index: "03",
    title: "Data, Reports & Documents",
    focus: "Safe record-keeping, printable reports & offline phone storage",
    items: [
      "PostgreSQL",
      "MySQL",
      "SQLite (On-Device & Cloud D1)",
      "Automated PDF Reports",
      "QR Authenticity Verification",
      "Excel / CSV Exports",
    ],
  },
  {
    id: "desktop-security-qa",
    index: "04",
    title: "Desktop, Security & Quality",
    focus: "Windows apps, automated checks & security fundamentals",
    items: [
      "C# / .NET 8 Windows Apps",
      "Real-Time Audio & Local GPU AI",
      "Unity 2D & Blender 3D Assets",
      "End-to-End Automated Testing",
      "EC-Council E|HE Security",
      "Java · Git · Cloud Deployment",
    ],
  },
];
