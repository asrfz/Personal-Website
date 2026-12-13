import "./App.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { bulletPoints, img } from "./assets.js";
import PortfolioDive from "./PortfolioDive.jsx";
import { prepareNightFlight } from "./TorontoFlightWorld.jsx";
import { flightTitle } from "./nightFlightRoutes.js";

// Repeat the list 5× so the mobile lyrics track can scroll forward indefinitely
// without ever needing to reset. Start position = bulletPoints.length (middle copy).
const EXTENDED_BULLETS = [
  ...bulletPoints, ...bulletPoints, ...bulletPoints,
  ...bulletPoints, ...bulletPoints,
];
const MOBILE_LYRICS_START = bulletPoints.length; // index into EXTENDED where first item lives
import { CursorGlow } from "./CursorGlow.jsx";
import { IconEmail, IconGithub, IconLinkedin, IconResume } from "./SocialNavIcons.jsx";
import { DESIGN_H, DESIGN_W, useViewportScale } from "./useViewportScale.js";
import { Analytics } from "@vercel/analytics/react";

const DEVPOST_PORTFOLIO_URL =
  "https://devpost.com/asarrafz?ref_content=user-portfolio&ref_feature=portfolio&ref_medium=global-nav";

const COOP_LINK_BME =
  "https://uwaterloo.ca/biomedical-engineering/news/bme-student-named-engineerings-2025-co-op-student-year";
const COOP_LINK_RESEARCH =
  "https://uwaterloo.ca/co-operative-education/blog/research-driven-solutions";
const COOP_LINK_ENGINEERING =
  "https://uwaterloo.ca/engineering/news/biomedical-engineering-student-earns-top-co-op-honour";
const COOP_LINK_VIDEO = "https://www.youtube.com/watch?v=VItdp3Ayr1Y";

const FIGMA_DESIGN_FILE_URL =
  "https://www.figma.com/design/pVmwPzL6tI1ZWcKQiLZ56K/AidenSarrafzadeh.com?node-id=0-1&t=G5ItTf6uNyf54wLL-1";

const MOBILE_WARNING_MQ = "(max-width: 896px)";
const MOBILE_WARNING_DISMISS_KEY = "personal-site-mobile-banner-dismiss";

const HOVER_PHOTO_TO_BULLET = {
  waterloo: 0,
  sickkids: 1,
  coop: 2,
  shopify: 3,
  cfes: 4,
  asme: 5,
  cxc: 6,
  wsp: 7,
  womens: 7,
  basketballRight: 8,
  greece: 9,
  physio: 10,
};

/** One slide per `bulletPoints` entry — narrow / mobile hero carousel only. */
const MOBILE_HERO_SLIDES = [
  { detailKey: "waterloo", src: img.waterloo, alt: "Waterloo Engineering" },
  { detailKey: "sickkids", src: img.sickKids, alt: "SickKids" },
  { detailKey: "coop", src: img.coOp, alt: "Co-operative education" },
  { detailKey: "shopify", src: img.shopify, alt: "Shopify" },
  { detailKey: "cfes", src: img.cfes, alt: "CFES" },
  { detailKey: "asme", src: img.asme, alt: "ASME" },
  { detailKey: "cxc", src: img.cxc, alt: "Hackathons" },
  { detailKey: "wsp", src: img.wsp, alt: "WSP" },
  { detailKey: "basketballRight", src: img.mAndR, alt: "Athletics" },
  { detailKey: "greece", src: img.languagesPhoto, alt: "Languages and travel" },
  { detailKey: "physio", src: img.physio, alt: "Clinical volunteering" },
];

const HERO_SCROLL_REVEAL_STEPS = [
  ["waterloo"],
  ["sickkids"],
  ["coop"],
  ["shopify"],
  ["cfes"],
  ["asme"],
  ["cxc"],
  ["wsp", "womens"],
  ["basketballRight"],
  ["greece"],
  ["physio"],
];

export default function App() {
  const scale = useViewportScale();
  const heroSectionRef = useRef(null);
  const detailsSectionRef = useRef(null);
  const [diveOpen, setDiveOpen] = useState(false);
  const [showMobileWarning, setShowMobileWarning] = useState(false);
  const [isNarrowForMobileHero, setIsNarrowForMobileHero] = useState(false);
  const [mobileHeroInView, setMobileHeroInView] = useState(true);
  const [detailsInView, setDetailsInView] = useState(false);
  const detailsInViewRef = useRef(false);
  /** When true, unmount the unscaled hero overlay so it cannot paint over detail slides after navigation. */
  const [mobileHeroOverlayDismissed, setMobileHeroOverlayDismissed] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const hasStartedRef = useRef(false);
  const [activeBulletIndex, setActiveBulletIndex] = useState(0);
  const activeBulletIndexRef = useRef(0);
  const [maxHeroRevealStepCount, setMaxHeroRevealStepCount] = useState(0);
  const [birthdayRevealReady, setBirthdayRevealReady] = useState(false);
  const [birthdayHighlighted, setBirthdayHighlighted] = useState(false);
  const birthdayHighlightedRef = useRef(false);
  const [selectedDetailKey, setSelectedDetailKey] = useState("waterloo");
  /** Which photo tile the pointer is currently over (transient). */
  const [hoverFocusKey, setHoverFocusKey] = useState(null);
  const hoverFocusKeyRef = useRef(null);
  /** Last photo tile "selected" by hover — persists until a different tile is hovered. */
  const [stickyPhotoKey, setStickyPhotoKey] = useState(null);
  const stickyPhotoKeyRef = useRef(null);
  // Keep refs in sync with state so keydown handlers always have fresh values.
  hasStartedRef.current = hasStarted;
  activeBulletIndexRef.current = activeBulletIndex;
  hoverFocusKeyRef.current = hoverFocusKey;
  stickyPhotoKeyRef.current = stickyPhotoKey;
  birthdayHighlightedRef.current = birthdayHighlighted;
  /** Resume icon dodges on hover; reset when pointer leaves its hit zone. */
  const [resumeIconOffset, setResumeIconOffset] = useState({ x: 0, y: 0 });
  const [mobileTrackPos, setMobileTrackPos] = useState(MOBILE_LYRICS_START);
  const mobileLyricsTouchStartY = useRef(null);
  const wheelLatchedRef = useRef(false);
  const wheelReadyForNewInputRef = useRef(true);
  const wheelLastAbsDeltaRef = useRef(0);
  const wheelReleaseTimerRef = useRef(null);
  /** Row index in highlightByBullet / bulletGradients; slot 2 is unused (removed WAT.ai). */
  const bulletToHighlightRow = (bulletIdx) =>
    bulletIdx < 2 ? bulletIdx : bulletIdx + 1;
  const highlightByBullet = [
    ["waterloo"],
    ["sickkids"],
    [],
    ["coop"],
    ["shopify"],
    ["cfes"],
    ["asme"],
    ["cxc"],
    ["wsp", "womens"],
    ["basketballRight"],
    ["greece"],
    ["physio"],
  ];
  const bulletGradients = [
    ["#ffffff", "#9dd6ff", "#9af4ff", "#b6a2ff"],
    ["#ffffff", "#7fd8ff", "#6bf0d2", "#8aa4ff"],
    ["#ffffff", "#8fc2ff", "#78a3ff", "#9e8cff"],
    ["#ffffff", "#95d3ff", "#7eb8ff", "#8f96ff"],
    ["#ffffff", "#7fffb2", "#4ddc82", "#a8f5c0"],
    ["#ffffff", "#d7a6ff", "#a3b4ff", "#96f0ff"],
    ["#ffffff", "#ffb8d6", "#c6b1ff", "#8dc2ff"],
    ["#ffffff", "#ffc189", "#ff9ec2", "#9cc2ff"],
    ["#ffffff", "#8be4ff", "#98cfff", "#afb0ff"],
    ["#ffffff", "#86eab7", "#87d9ff", "#b7c0ff"],
    ["#ffffff", "#ffd997", "#a8c9ff", "#87f0ff"],
    ["#ffffff", "#9be5c0", "#9fd8ff", "#b8b8ff"],
  ];
  const baseBulletIndex = hasStarted ? activeBulletIndex : null;
  const isBirthdayActive = hoverFocusKey === "birthday" || (birthdayHighlighted && hoverFocusKey == null);
  const displayBulletIndex = (() => {
    if (isNarrowForMobileHero) {
      return activeBulletIndex;
    }
    const transient = hoverFocusKey;
    if (transient === "birthday") return null;
    if (transient != null) {
      return HOVER_PHOTO_TO_BULLET[transient] ?? baseBulletIndex;
    }
    if (birthdayHighlighted) return null;
    if (stickyPhotoKey != null) {
      return HOVER_PHOTO_TO_BULLET[stickyPhotoKey] ?? baseBulletIndex;
    }
    return baseBulletIndex;
  })();
  const activeHighlights = new Set(
    displayBulletIndex == null
      ? []
      : (highlightByBullet[bulletToHighlightRow(displayBulletIndex)] ?? []),
  );
  const isHighlighted = (key) => activeHighlights.has(key);
  const activeGradientRow =
    displayBulletIndex == null
      ? hasStarted
        ? bulletToHighlightRow(activeBulletIndex)
        : 0
      : bulletToHighlightRow(displayBulletIndex);
  const activeGradient = bulletGradients[activeGradientRow] ?? bulletGradients[0];
  const showIntroHint =
    !isNarrowForMobileHero &&
    !hasStarted &&
    hoverFocusKey == null &&
    stickyPhotoKey == null;
  const currentHeroRevealStepCount =
    isNarrowForMobileHero || !hasStarted
      ? 0
      : Math.min(HERO_SCROLL_REVEAL_STEPS.length, activeBulletIndex + 1);
  const revealedHeroPhotoCount = Math.max(
    currentHeroRevealStepCount,
    maxHeroRevealStepCount,
  );
  const revealedHeroPhotoKeys = new Set(
    HERO_SCROLL_REVEAL_STEPS.slice(0, revealedHeroPhotoCount).flat(),
  );
  if (birthdayRevealReady) {
    revealedHeroPhotoKeys.add("birthday");
  }
  const getHeroRevealClass = (key) =>
    isNarrowForMobileHero || revealedHeroPhotoKeys.has(key) ? "" : " is-scroll-hidden";
  const detailCopyByKey = {
    waterloo: {
      title: "Biomedical Engineering @ Waterloo",
      body: "Coursework, design projects, and systems-level problem solving that shaped my engineering foundation.",
    },
    sickkids: {
      title: "Machine Learning Research @ SickKids",
      body: "Research-focused work applying ML methods to clinically relevant questions in pediatric healthcare.",
    },
    cfes: {
      title: "CFES Corporate Relations",
      body: "Built partnerships and coordinated initiatives connecting students with external organizations.",
    },
    coop: {
      title: "Co-Op Recognition",
      body: "Work and impact recognized through Waterloo Engineering Co-Op Student of the Year.",
    },
    asme: {
      title: "Publishing + Conference Work",
      body: "Technical communication through authored work and conference presentations.",
    },
    cxc: {
      title: "Hackathon / Innovation Projects",
      body: "Fast-moving build cycles, problem framing, and shipping working prototypes under time constraints.",
    },
    wsp: {
      title: "Internship @ WSP",
      body: "Hands-on engineering internship experience across real-world projects and collaborative teams.",
    },
    womens: {
      title: "Internship @ Women's College Hospital",
      body: "Applied technical and operational thinking in a healthcare environment.",
    },
    basketballRight: {
      title: "Athlete",
      body: "Discipline, consistency, and competitive mindset carried into academic and technical work.",
    },
    greece: {
      title: "Polyglot",
      body: "Self-taught language learning across cultures, with a focus on practical communication.",
    },
    physio: {
      title: "Clinical Volunteer & Shadower",
      body: "Direct exposure to patient-centered environments and clinical workflows.",
    },
    shopify: {
      title: "Incoming Machine Learning Engineer @ Shopify",
      body: "Working at Shopify this fall at the Montreal Office.",
    },
    birthday: {
      title: "Personal Moments",
      body: "A reminder to stay grounded, celebrate milestones, and enjoy the journey.",
    },
  };
  const selectedDetail = detailCopyByKey[selectedDetailKey] ?? detailCopyByKey.waterloo;
  const isWaterlooDetail = selectedDetailKey === "waterloo";
  const isSickkidsDetail = selectedDetailKey === "sickkids";
  const isHackathonsDetail = selectedDetailKey === "cxc";
  const isInternshipDetail = selectedDetailKey === "wsp" || selectedDetailKey === "womens";
  const isPolyglotDetail = selectedDetailKey === "greece";
  const isVolunteeringDetail = selectedDetailKey === "physio";
  const isPublicationsDetail = selectedDetailKey === "asme";
  const isCfesDetail = selectedDetailKey === "cfes";
  const isAthleteDetail = selectedDetailKey === "basketballRight";
  const isCoopDetail = selectedDetailKey === "coop";
  const isShopifyDetail = selectedDetailKey === "shopify";
  /** Line breaks match reference layout */
  const wspInternshipLines = [
    "Before entering university, I spent my last summer break working as an intern at WSP.",
    "Here, I wrote a full paper on the implementation of 5G communications into Canadian and global rail networks.",
    "I learned about various 5G optimization techniques, including:",
    "mmWave technology, Edge Computing, Cloud-based virtualization, and Predictive Maintenance.",
    "The paper was published in the 2025 ASME ICEF Rail Symposium Proceedings.",
  ];
  const womensInternshipLines = [
    "During my first official co-op term at the University of Waterloo, I worked as a Research Assistant at WCH.",
    "I worked on quite a few projects. The main one involved evaluating different AI CDS tools for clinical use.",
    "Another was to create an AI tool to bridge the gap between medical research and actual clinical translation.",
    "I learned about clinical knowledge translation, AI CDS development and evaluation, patient-oriented research, etc.",
    "I was awarded Co-Op Student of the Year out of my entire faculty (1/9000 students) after this experience.",
  ];
  const waterlooCoursework = [
    "Circuits + Lab",
    "Systems & Signals",
    "Materials Science",
    "Data Structs & Algorithms",
    "Physiology + Lab",
    "Prototyping & Design",
    "Probability & Stats",
    "Solid Mechanics",
  ];
  const waterlooExtracurriculars = [
    "Engineering Society",
    "CFES",
    "Pre-Medical Society",
    "Venture Group Fellow",
  ];
  const sickkidsSummaryLines = [
    "During my second co-op term, I worked as a Machine Learning Research Assistant at SickKids.",
    "I worked on a project using Boltz-2, MIT's protein-ligand affinity-predicting AI model.",
    "My job was to create a new affinity head for predicting these affinities.",
    "I gained experience creating large datasets (millions of protein-peptide pairs),",
    "creating & training & evaluating ML models, using high-performance computing, and many more.",
  ];
  const hackathonsSummaryLines = [
    "I did my first hackathon in the summer of 2025, and it was so fun that I just kept doing them.",
    "To this day, I've won at three hackathons.",
    "I'm also flying out to Los Angeles for a hackathon this April.",
  ];
  const polyglotSummaryLines = [
    "At age 6 I was trilingual, speaking English, Persian, and French.",
    "At age 9, I realized learning Spanish was my calling. So I taught myself Spanish.",
    "My best tips for learning a language are:",
    "Learn the 1000 most common words first.",
    "The best practice is speaking. If you have nobody to practice with...talk to yourself!",
    "Travel to the countries where you can fully immerse yourself in the language you're learning.",
    "That last tip helped me a lot. I love travelling. Here's a map of the 19 countries (and US states) I've been to:",
  ];
  /** Line breaks match reference slide (three stanzas, eight visual lines). */
  const volunteeringStanzas = [
    `Before Grade 11, I worked as a physiotherapy assistant.
I learned how to perform Ultrasounds and electrotherapy, and learned lots about these devices.

Before Grade 12, I worked as a pharmacy assistant and learned a lot about drugs, which is funny now
that I'm working in research for drug discovery. Full circle moment!`,
    `These 2 experiences made me realize that I really want to work in healthcare
and work towards improving health outcomes.`,
    `During my co-op term at Women's College Hospital, I was able to shadow 2 primary care physicians.
It was a surreal experience, and I learned about the behind-the-scenes of clinical care.`,
  ];
  /** Line breaks match reference slide (seven lines). */
  const publicationsSummaryLines = [
    "After finishing my paper on 5G communications at WSP, my team decided to submit the paper to",
    "present at the 2025 ASME ICE Forward Conference and Rail Symposium in Milwaukee, WI.",
    "We got accepted, and my co-authors and I were able to present our paper at the conference.",
    "I made tons of connections within the American Society of Mechanical Engineers (ASME) and",
    "became an official member of the society as well.",
    "I am currently working on 2 other publications as well:",
    "A scoping review for digital health solutions, and a conference submission discussing AI clinical tools.",
  ];
  /** Paragraph spacing + line break after “potential” match reference slide. */
  const cfesSummaryLines = [
    "In March 2026, I attended my first Canadian Federation of Engineering Students conference.",
    "I enjoyed it so much, that I decided to join the CFES as a commissioner.",
    "In my role as Corporate Relations Commissioner, I am expected to reach out to various sponsors and potential\nfuture sponsors for the CFES to expand engineering students' opportunities in the engineering industry.",
  ];
  const athleteSummaryLines = [
    "Sports are my life.",
    "And not just one sport. In fact, I played 7 varsity sports in high school.",
    "Sports taught me leadership and communication.",
    "I have won several awards for leadership in various different sports (Leadership, MVP, Most Influential Player) and won various regional tournaments as well.",
    "I played high-level rep basketball from age 13 and on.",
    "My other favourite sports are table tennis and tennis. I actually met Karen Khachanov last year.",
  ];
  const sickkidsTools = [
    "Python",
    "PyTorch",
    "Pandas",
    "PyTorch Lightning",
    "Slurm",
    "Linux",
    "Conda",
    "Bash",
    "Git",
    "Matplotlib",
    "RDkit",
    "NumPy",
  ];
  const resetResumeIconOffset = useCallback(() => {
    setResumeIconOffset({ x: 0, y: 0 });
  }, []);

  const dodgeResumeIcon = useCallback(() => {
    const min = 56;
    const max = 128;
    const dist = min + Math.random() * (max - min);
    const angle = Math.random() * Math.PI * 2;
    setResumeIconOffset({
      x: Math.round(Math.cos(angle) * dist),
      y: Math.round(Math.sin(angle) * dist),
    });
  }, []);

  const handleImageClick = useCallback((key) => {
    setSelectedDetailKey(key);
    const narrow =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia(MOBILE_WARNING_MQ).matches;
    const coarse =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches;
    if (narrow) {
      setMobileHeroOverlayDismissed(true);
      if (heroSectionRef.current) {
        heroSectionRef.current.scrollTop = 0;
      }
    }
    detailsSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      /* Narrow: align details to top so the hero fully leaves the viewport (nearest often leaves it peeking). */
      block: narrow ? "start" : coarse ? "nearest" : "start",
    });
  }, []);
  const onDetailsWheel = useCallback((event) => {
    if (event.ctrlKey || event.metaKey) return;
    if (event.deltaY < 0) {
      const narrow =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia(MOBILE_WARNING_MQ).matches;
      if (narrow) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      if (narrow) {
        setMobileHeroOverlayDismissed(false);
      }
      heroSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  /** Shared with wheel + ArrowUp/ArrowDown: one index step. */
  const stepHeroBullet = useCallback(
    (direction) => {
      if (direction !== 1 && direction !== -1) return;

      if (hoverFocusKey != null) setHoverFocusKey(null);
      if (stickyPhotoKey != null) setStickyPhotoKey(null);

      if (!hasStarted) {
        setHasStarted(true);
        return;
      }

      if (direction === 1 && activeBulletIndexRef.current >= bulletPoints.length - 1) {
        // Extra press past last bullet: highlight + reveal birthday together
        setBirthdayHighlighted(true);
        setBirthdayRevealReady(true);
        return;
      }

      if (direction === -1 && birthdayHighlightedRef.current) {
        // Arrow up from birthday: step back to last regular bullet
        setBirthdayHighlighted(false);
        return;
      }

      setActiveBulletIndex((current) =>
        Math.min(bulletPoints.length - 1, Math.max(0, current + direction)),
      );
    },
    [hasStarted, hoverFocusKey, stickyPhotoKey],
  );

  const onViewportWheel = useCallback((event) => {
    if (event.ctrlKey || event.metaKey) return;
    let delta = event.deltaY;
    if (delta === 0) return;

    event.preventDefault();

    if (event.deltaMode === 1) delta *= 16;
    if (event.deltaMode === 2) delta *= window.innerHeight;

    const direction = Math.sign(delta);
    const absDelta = Math.abs(delta);

    const triggerThreshold = 55;
    const settleThreshold = 10;
    const reflickThreshold = 38;
    const releaseDelayMs = 85;

    if (wheelReleaseTimerRef.current) {
      clearTimeout(wheelReleaseTimerRef.current);
    }
    wheelReleaseTimerRef.current = setTimeout(() => {
      wheelLatchedRef.current = false;
      wheelReadyForNewInputRef.current = true;
    }, releaseDelayMs);

    if (wheelLatchedRef.current) {
      if (absDelta <= settleThreshold) {
        wheelReadyForNewInputRef.current = true;
        wheelLastAbsDeltaRef.current = absDelta;
        return;
      }

      if (
        wheelReadyForNewInputRef.current &&
        absDelta >= reflickThreshold &&
        absDelta > wheelLastAbsDeltaRef.current
      ) {
        wheelLatchedRef.current = false;
        wheelReadyForNewInputRef.current = false;
      } else {
        wheelLastAbsDeltaRef.current = absDelta;
        return;
      }
    }

    if (absDelta >= triggerThreshold) {
      wheelLatchedRef.current = true;
      wheelReadyForNewInputRef.current = false;
      wheelLastAbsDeltaRef.current = absDelta;
      stepHeroBullet(direction);
      return;
    }

    wheelLastAbsDeltaRef.current = absDelta;
  }, [stepHeroBullet]);

  /**
   * Firefox/Safari can leak trackpad momentum to page scroll despite React's onWheel
   * preventDefault. A native non-passive listener on the hero viewport keeps wheel
   * handling contained to bullet stepping.
   */
  useEffect(() => {
    if (isNarrowForMobileHero) return;
    const root = heroSectionRef.current;
    if (!root) return;

    const handleNativeWheel = (event) => {
      /* Always block zoom (Ctrl+scroll / pinch) on the hero. */
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      onViewportWheel(event);
    };

    root.addEventListener("wheel", handleNativeWheel, {
      passive: false,
      capture: true,
    });

    return () => {
      root.removeEventListener("wheel", handleNativeWheel, {
        capture: true,
      });
    };
  }, [isNarrowForMobileHero, onViewportWheel]);

  useEffect(() => {
    return () => {
      if (wheelReleaseTimerRef.current) {
        clearTimeout(wheelReleaseTimerRef.current);
      }
    };
  }, []);

  const heroKeyboardNavActiveRef = useRef(true);
  useEffect(() => {
    const root = heroSectionRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        heroKeyboardNavActiveRef.current = Boolean(
          entry?.isIntersecting && (entry.intersectionRatio ?? 0) >= 0.12,
        );
      },
      { threshold: [0, 0.05, 0.1, 0.12, 0.2, 0.35, 0.5, 1] },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll(
        [
          ".photo",
          ".lang-switch",
          ".education-panel__pill",
          ".sickkids-panel__pill",
          ".coop-panel__pill",
          ".coop-panel__feature",
          ".hackathons-panel__photo",
          ".athlete-panel__photo",
        ].join(", "),
      ),
    );
    if (targets.length === 0) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    targets.forEach((node) => node.classList.add("reveal-on-scroll-box"));

    if (reduce) {
      targets.forEach((node) => node.classList.add("is-revealed"));
      return () => {
        targets.forEach((node) =>
          node.classList.remove("reveal-on-scroll-box", "is-revealed"),
        );
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.22,
        root: null,
        rootMargin: "0px 0px -10% 0px",
      },
    );

    targets.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
      targets.forEach((node) =>
        node.classList.remove("reveal-on-scroll-box", "is-revealed"),
      );
    };
  }, [selectedDetailKey]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (diveOpen || event.defaultPrevented) return;
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      if (typeof window !== "undefined" && window.matchMedia(MOBILE_WARNING_MQ).matches) {
        return;
      }
      const target = event.target;
      if (target instanceof Element) {
        if (target.closest("input, textarea, select, [contenteditable='true']")) {
          return;
        }
      }
      if (heroKeyboardNavActiveRef.current) {
        event.preventDefault();
        stepHeroBullet(event.key === "ArrowDown" ? 1 : -1);
        return;
      }
      if (event.key === "ArrowUp" && detailsInViewRef.current) {
        event.preventDefault();
        heroSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepHeroBullet, diveOpen]);

  /* Block Ctrl+± / Ctrl+0 keyboard zoom on the hero page only. */
  useEffect(() => {
    const onKeyDown = (e) => {
      if (diveOpen) return;
      if (!heroKeyboardNavActiveRef.current) return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "+" || e.key === "-" || e.key === "=" || e.key === "0") {
          e.preventDefault();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [diveOpen]);

  /* Enter = click whichever photo is highlighted (hover takes priority over arrow-key selection). */
  useEffect(() => {
    const onKeyDown = (e) => {
      if (diveOpen || e.defaultPrevented) return;
      if (e.key !== "Enter") return;
      if (e.target instanceof Element && e.target.closest(".portfolio-dive-launch")) return;
      if (!heroKeyboardNavActiveRef.current) return;
      if (window.matchMedia(MOBILE_WARNING_MQ).matches) return;

      let key = null;

      const hover = hoverFocusKeyRef.current;
      if (hover != null && hover !== "birthday") {
        key = hover;
      } else {
        const sticky = stickyPhotoKeyRef.current;
        if (sticky != null && sticky !== "birthday") {
          key = sticky;
        } else if (hasStartedRef.current) {
          const idx = activeBulletIndexRef.current;
          const row = idx < 2 ? idx : idx + 1;
          key = (highlightByBullet[row] ?? [])[0] ?? null;
        }
      }

      if (key) {
        e.preventDefault();
        handleImageClick(key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleImageClick, diveOpen]);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_WARNING_MQ);
    const sync = () => {
      const narrow = mq.matches;
      setIsNarrowForMobileHero(narrow);
      if (!narrow) {
        setShowMobileWarning(false);
        return;
      }
      if (sessionStorage.getItem(MOBILE_WARNING_DISMISS_KEY) === "1") {
        setShowMobileWarning(false);
        return;
      }
      setShowMobileWarning(true);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!isNarrowForMobileHero) return;
    setHasStarted(true);
    setHoverFocusKey(null);
    setStickyPhotoKey(null);
  }, [isNarrowForMobileHero]);

  useEffect(() => {
    if (!isNarrowForMobileHero) {
      setMobileHeroInView(true);
      setMobileHeroOverlayDismissed(false);
      return;
    }
    const root = heroSectionRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const ratio = entry?.intersectionRatio ?? 0;
        setMobileHeroInView(Boolean(entry?.isIntersecting && ratio >= 0.12));
      },
      { threshold: [0, 0.05, 0.1, 0.12, 0.18, 0.22, 0.35, 0.5, 1] },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [isNarrowForMobileHero]);

  useEffect(() => {
    const root = detailsSectionRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const inView = Boolean(entry?.isIntersecting && (entry?.intersectionRatio ?? 0) >= 0.2);
        setDetailsInView(inView);
        detailsInViewRef.current = inView;
      },
      { threshold: [0, 0.08, 0.2, 0.35, 0.55, 1] },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  /** Narrow: hide hero overlay + collage while details dominate the screen; restore when user scrolls back to hero. */
  useEffect(() => {
    if (!isNarrowForMobileHero) return;
    const sync = () => {
      const hero = heroSectionRef.current;
      const details = detailsSectionRef.current;
      if (!hero || !details) return;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const hr = hero.getBoundingClientRect();
      const dr = details.getBoundingClientRect();
      const detailsDominant = dr.top < vh * 0.9 && dr.bottom > 80;
      if (detailsDominant) {
        setMobileHeroOverlayDismissed(true);
        return;
      }
      const detailsMostlyBelow = dr.top > vh * 0.88 || dr.bottom < 64;
      if (!detailsMostlyBelow) return;
      /* Hero viewport collapses to 0 when details are open — rect height is ~0, so do not require hr.bottom > 110 */
      const heroCollapsed = hr.height < 48;
      if (heroCollapsed) {
        if (dr.top > vh * 0.78) setMobileHeroOverlayDismissed(false);
      } else if (hr.top < vh * 0.62 && hr.bottom > 110) {
        setMobileHeroOverlayDismissed(false);
      }
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.visualViewport?.addEventListener("scroll", sync, { passive: true });
    window.visualViewport?.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.visualViewport?.removeEventListener("resize", sync);
    };
  }, [isNarrowForMobileHero]);

  useEffect(() => {
    if (!isNarrowForMobileHero || !mobileHeroInView) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intervalMs = reduce ? 8000 : 2000;
    const id = window.setInterval(() => {
      setActiveBulletIndex((i) => (i + 1) % bulletPoints.length);
      setMobileTrackPos((p) => Math.min(EXTENDED_BULLETS.length - 5, p + 1));
    }, intervalMs);
    return () => clearInterval(id);
  }, [isNarrowForMobileHero, mobileHeroInView]);

  useEffect(() => {
    if (isNarrowForMobileHero) {
      setBirthdayRevealReady(true);
    }
  }, [isNarrowForMobileHero]);

  useEffect(() => {
    if (isNarrowForMobileHero) return;
    if (!hasStarted) return;
    setMaxHeroRevealStepCount((currentMax) =>
      Math.max(currentMax, currentHeroRevealStepCount),
    );
  }, [isNarrowForMobileHero, hasStarted, currentHeroRevealStepCount]);

  const dismissMobileWarning = useCallback(() => {
    try {
      sessionStorage.setItem(MOBILE_WARNING_DISMISS_KEY, "1");
    } catch {
      /* private mode / quota */
    }
    setShowMobileWarning(false);
  }, []);

  const returnToMainPage = useCallback(() => {
    const narrow =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia(MOBILE_WARNING_MQ).matches;
    if (narrow) {
      setMobileHeroOverlayDismissed(false);
    }
    heroSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const mobileHeroSlide =
    MOBILE_HERO_SLIDES[
      Math.max(0, Math.min(activeBulletIndex, MOBILE_HERO_SLIDES.length - 1))
    ] ?? MOBILE_HERO_SLIDES[0];
  const backToMainButton = (
    <button
      type="button"
      className="details-section__back-to-main"
      onClick={returnToMainPage}
      aria-label="Back to main page"
    >
      ↑ Back to main
    </button>
  );
  const diveLauncher = (
    <button
      type="button"
      className="portfolio-dive-launch"
      aria-haspopup="dialog"
      aria-controls="portfolio-dive"
      onPointerEnter={prepareNightFlight}
      onFocus={prepareNightFlight}
      onClick={() => setDiveOpen(true)}
    >
      Play {flightTitle}
    </button>
  );

  return (
    <div className="page-shell">
      {showMobileWarning ? (
        <div
          className="mobile-view-warning"
          role="region"
          aria-label="Screen size notice"
        >
          <p className="mobile-view-warning__text">
            This portfolio is laid out for <strong>larger screens</strong>. You can still
            explore on mobile, but for the intended layout try a desktop or tablet in
            landscape.
          </p>
          <button
            type="button"
            className="mobile-view-warning__dismiss"
            onClick={dismissMobileWarning}
          >
            Dismiss
          </button>
        </div>
      ) : null}
      <div
        ref={heroSectionRef}
        className={`viewport${isNarrowForMobileHero && mobileHeroOverlayDismissed ? " viewport--mobile-details-open" : ""}`}
      >
      {!isNarrowForMobileHero && diveLauncher}
      <div
        className="viewport-fill"
        style={{ backgroundImage: `url(${img.gradient})` }}
        aria-hidden="true"
      />
      <div
        className="scale-shell"
        style={{
          width: DESIGN_W * scale,
          height: DESIGN_H * scale,
        }}
      >
        <div className="canvas-hero-nudge">
          <main
            className={`canvas${isNarrowForMobileHero ? " canvas--mobile-hero" : ""}`}
            data-node-id="111:88"
            style={{ transform: `scale(${scale})` }}
            onMouseLeave={() => setHoverFocusKey(null)}
          >
          <nav className="socials" aria-label="Links" aria-hidden={isNarrowForMobileHero || undefined}>
            <span
              className="socials__resume-dodge-wrap"
              onMouseLeave={resetResumeIconOffset}
            >
              <a
                className="icon-link icon-link--resume"
                href="#"
                aria-label="Resume"
                style={{
                  transform: `translate(${resumeIconOffset.x}px, ${resumeIconOffset.y}px)`,
                }}
                onMouseEnter={dodgeResumeIcon}
                tabIndex={-1}
                onClick={(e) => e.preventDefault()}
              >
                <IconResume />
              </a>
            </span>
            <a
              className="icon-link"
              href="mailto:asarrafz@uwaterloo.ca"
              aria-label="Email"
            >
              <IconEmail />
            </a>
            <a
              className="icon-link"
              href="https://www.linkedin.com/in/aiden-sarrafzadeh"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
            >
              <IconLinkedin />
            </a>
            <a
              className="icon-link icon-link--github"
              href="https://github.com/asrfz"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
            >
              <span className="github-wrap">
                <IconGithub />
              </span>
            </a>
          </nav>

        <figure
          className={`photo photo--5${isHighlighted("wsp") ? " is-highlighted" : ""}${getHeroRevealClass("wsp")}`}
          onMouseEnter={() => {
            setHoverFocusKey("wsp");
            setStickyPhotoKey("wsp");
          }}
          onClick={() => handleImageClick("wsp")}
        >
          <img
            className="photo--5__layer photo--5__layer--idle"
            src={img.wspIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--5__layer photo--5__layer--bright"
            src={img.wspHighlight}
            alt="WSP"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--1${isHighlighted("basketballRight") ? " is-highlighted" : ""}${getHeroRevealClass("basketballRight")}`}
          onMouseEnter={() => {
            setHoverFocusKey("basketballRight");
            setStickyPhotoKey("basketballRight");
          }}
          onClick={() => handleImageClick("basketballRight")}
        >
          <img
            className="photo--1__layer photo--1__layer--idle"
            src={img.mAndRIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--1__layer photo--1__layer--bright"
            src={img.mAndRHighlight}
            alt="Athletics"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--10${isHighlighted("cxc") ? " is-highlighted" : ""}${getHeroRevealClass("cxc")}`}
          onMouseEnter={() => {
            setHoverFocusKey("cxc");
            setStickyPhotoKey("cxc");
          }}
          onClick={() => handleImageClick("cxc")}
        >
          <img
            className="photo--10__layer photo--10__layer--idle"
            src={img.cxcIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--10__layer photo--10__layer--bright"
            src={img.cxcHighlight}
            alt="CXC"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--8${isHighlighted("physio") ? " is-highlighted" : ""}${getHeroRevealClass("physio")}`}
          onMouseEnter={() => {
            setHoverFocusKey("physio");
            setStickyPhotoKey("physio");
          }}
          onClick={() => handleImageClick("physio")}
        >
          <img
            className="photo--8__layer photo--8__layer--idle"
            src={img.physioIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--8__layer photo--8__layer--bright"
            src={img.physioHighlight}
            alt="Clinical volunteering"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--11${isHighlighted("womens") ? " is-highlighted" : ""}${getHeroRevealClass("womens")}`}
          onMouseEnter={() => {
            setHoverFocusKey("womens");
            setStickyPhotoKey("womens");
          }}
          onClick={() => handleImageClick("womens")}
        >
          <img
            className="photo--11__layer photo--11__layer--idle"
            src={img.womensIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--11__layer photo--11__layer--bright"
            src={img.womensHighlight}
            alt="Women's College Hospital"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--2${isHighlighted("waterloo") ? " is-highlighted" : ""}${getHeroRevealClass("waterloo")}`}
          onMouseEnter={() => {
            setHoverFocusKey("waterloo");
            setStickyPhotoKey("waterloo");
          }}
          onClick={() => handleImageClick("waterloo")}
        >
          <img
            className="photo--2__layer photo--2__layer--idle"
            src={img.waterlooIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--2__layer photo--2__layer--bright"
            src={img.waterlooHighlight}
            alt="Waterloo Engineering"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--sickkids${isHighlighted("sickkids") ? " is-highlighted" : ""}${getHeroRevealClass("sickkids")}`}
          onMouseEnter={() => {
            setHoverFocusKey("sickkids");
            setStickyPhotoKey("sickkids");
          }}
          onClick={() => handleImageClick("sickkids")}
        >
          <img src={img.sickKids} alt="SickKids" />
        </figure>
        <figure
          className={`photo photo--asme${isHighlighted("asme") ? " is-highlighted" : ""}${getHeroRevealClass("asme")}`}
          onMouseEnter={() => {
            setHoverFocusKey("asme");
            setStickyPhotoKey("asme");
          }}
          onClick={() => handleImageClick("asme")}
        >
          <img
            className="photo--asme__layer photo--asme__layer--idle"
            src={img.asmeIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--asme__layer photo--asme__layer--bright"
            src={img.asmeHighlight}
            alt="ASME"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--9${isHighlighted("coop") ? " is-highlighted" : ""}${getHeroRevealClass("coop")}`}
          onMouseEnter={() => {
            setHoverFocusKey("coop");
            setStickyPhotoKey("coop");
          }}
          onClick={() => handleImageClick("coop")}
        >
          <img
            className="photo--9__layer photo--9__layer--idle"
            src={img.coOpIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--9__layer photo--9__layer--bright"
            src={img.coOpHighlight}
            alt="Co-Op"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--shopify${isHighlighted("shopify") ? " is-highlighted" : ""}${getHeroRevealClass("shopify")}`}
          onMouseEnter={() => {
            setHoverFocusKey("shopify");
            setStickyPhotoKey("shopify");
          }}
          onClick={() => handleImageClick("shopify")}
        >
          <img
            src={img.shopify}
            alt="Shopify"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--12 photo--12--hover-only${isBirthdayActive ? " is-highlighted" : ""}${getHeroRevealClass("birthday")}`}
          aria-label="Birthday — hover to read message"
          onMouseEnter={() => setHoverFocusKey("birthday")}
          onMouseLeave={() =>
            setHoverFocusKey((h) => (h === "birthday" ? null : h))
          }
        >
          <img
            className="photo--12__layer photo--12__layer--idle"
            src={img.birthdayIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--12__layer photo--12__layer--bright"
            src={img.birthdayHighlight}
            alt="Birthday party"
            decoding="async"
          />
        </figure>
        <figure
          className={`photo photo--13${isHighlighted("cfes") ? " is-highlighted" : ""}${getHeroRevealClass("cfes")}`}
          onMouseEnter={() => {
            setHoverFocusKey("cfes");
            setStickyPhotoKey("cfes");
          }}
          onClick={() => handleImageClick("cfes")}
        >
          <img
            className="photo--13__layer photo--13__layer--idle"
            src={img.cfesIdle}
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          <img
            className="photo--13__layer photo--13__layer--bright"
            src={img.cfesHighlight}
            alt="CFES"
            decoding="async"
          />
        </figure>

        <div className="bullets" data-node-id="113:39" aria-hidden={isNarrowForMobileHero || undefined}>
          <ul>
            <li
              key={
                isBirthdayActive
                  ? "birthday-hover"
                  : displayBulletIndex == null
                    ? "initial-hint"
                    : bulletPoints[displayBulletIndex]
              }
              className="bullet-line"
            >
              {isBirthdayActive ? (
                <span
                  style={{
                    "--bullet-grad-1": activeGradient[0],
                    "--bullet-grad-2": activeGradient[1],
                    "--bullet-grad-3": activeGradient[2],
                    "--bullet-grad-4": activeGradient[3],
                  }}
                >
                  My amazing friends
                </span>
              ) : showIntroHint ? (
                <span className="interaction-hint-text">
                  <span className="arrow-key-cluster" aria-hidden="true">
                    <span className="arrow-key-row">
                      <span className="arrow-key arrow-key--up">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M6 1.5L11.5 10H0.5L6 1.5Z"/></svg>
                      </span>
                      <span className="arrow-key arrow-key--down">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M6 10.5L0.5 2H11.5L6 10.5Z"/></svg>
                      </span>
                    </span>
                  </span>
                  <span>Arrow keys to explore</span>
                  <span>Click images for more details</span>
                </span>
              ) : null}
              {!showIntroHint && !isBirthdayActive && displayBulletIndex != null ? (
                <span
                  style={{
                    "--bullet-grad-1": activeGradient[0],
                    "--bullet-grad-2": activeGradient[1],
                    "--bullet-grad-3": activeGradient[2],
                    "--bullet-grad-4": activeGradient[3],
                  }}
                >
                  {bulletPoints[displayBulletIndex]}
                </span>
              ) : null}
            </li>
          </ul>
        </div>

        <figure
          className={`lang-switch${isHighlighted("greece") ? " is-highlighted" : ""}${getHeroRevealClass("greece")}`}
          data-node-id="111:204"
          aria-label="Language photo"
          onMouseEnter={() => {
            setHoverFocusKey("greece");
            setStickyPhotoKey("greece");
          }}
          onClick={() => handleImageClick("greece")}
        >
          <img className="lang-switch__photo" src={img.languagesPhoto} alt="Street in Greece at dusk" />
        </figure>

        <h1 tabIndex={-1} className="name" data-node-id="111:89" aria-hidden={isNarrowForMobileHero || undefined}>
          Aiden Sarrafzadeh
        </h1>
        <a
          className="figma-made-badge"
          href={FIGMA_DESIGN_FILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open full site design in Figma (Made with Figma)"
        >
          <span className="figma-made-badge__label">Made with</span>
          <img src={img.figmaMadeBadge} alt="Figma" width={1000} height={478} decoding="async" />
        </a>
          </main>
        </div>
      </div>
      {isNarrowForMobileHero && !mobileHeroOverlayDismissed ? (
        <div className="mobile-hero-viewport-layer">
          <div className="mobile-hero-viewport-layer__stack">
            <h1 tabIndex={-1} className="mobile-hero-viewport-layer__name">Aiden Sarrafzadeh</h1>
            <nav className="mobile-hero-viewport-layer__socials" aria-label="Links">
              <span
                className="socials__resume-dodge-wrap"
                onMouseLeave={resetResumeIconOffset}
              >
                <a
                  className="icon-link icon-link--resume"
                  href="#"
                  aria-label="Resume"
                  style={{
                    transform: `translate(${resumeIconOffset.x}px, ${resumeIconOffset.y}px)`,
                  }}
                  onMouseEnter={dodgeResumeIcon}
                  tabIndex={-1}
                  onClick={(e) => e.preventDefault()}
                >
                  <IconResume />
                </a>
              </span>
              <a
                className="icon-link"
                href="mailto:asarrafz@uwaterloo.ca"
                aria-label="Email"
              >
                <IconEmail />
              </a>
              <a
                className="icon-link"
                href="https://www.linkedin.com/in/aiden-sarrafzadeh"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <IconLinkedin />
              </a>
              <a
                className="icon-link icon-link--github"
                href="https://github.com/asrfz"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <span className="github-wrap">
                  <IconGithub />
                </span>
              </a>
            </nav>
            {diveLauncher}
            <div
              className="mobile-lyrics-scroll"
              role="region"
              aria-label="About me"
              onTouchStart={(e) => { mobileLyricsTouchStartY.current = e.touches[0].clientY; }}
              onTouchEnd={(e) => {
                if (mobileLyricsTouchStartY.current == null) return;
                const dy = mobileLyricsTouchStartY.current - e.changedTouches[0].clientY;
                mobileLyricsTouchStartY.current = null;
                if (Math.abs(dy) < 36) return;
                if (dy > 0) {
                  // Swipe up → advance
                  setActiveBulletIndex((i) => (i + 1) % bulletPoints.length);
                  setMobileTrackPos((p) => Math.min(EXTENDED_BULLETS.length - 5, p + 1));
                } else {
                  // Swipe down → go back
                  setActiveBulletIndex((i) => (i - 1 + bulletPoints.length) % bulletPoints.length);
                  setMobileTrackPos((p) => Math.max(0, p - 1));
                }
              }}
            >
              <div
                className="mobile-lyrics-track"
                style={{ "--active-idx": mobileTrackPos }}
                aria-live="polite"
                aria-atomic="true"
              >
                {EXTENDED_BULLETS.map((text, i) => {
                  const diff = i - mobileTrackPos;
                  const isActive = diff === 0;
                  const clampedRel = Math.max(-2, Math.min(5, diff));
                  return (
                    <p
                      key={i}
                      className={`mobile-lyrics-item${isActive ? " mobile-lyrics-item--active" : ""}`}
                      data-rel={clampedRel}
                      style={isActive ? {
                        "--bullet-grad-1": activeGradient[0],
                        "--bullet-grad-2": activeGradient[1],
                        "--bullet-grad-3": activeGradient[2],
                        "--bullet-grad-4": activeGradient[3],
                      } : undefined}
                      aria-hidden={!isActive || undefined}
                    >
                      {text}
                    </p>
                  );
                })}
              </div>
            </div>
            <p className="mobile-lyrics-desktop-hint">
              Open on a computer to explore each section
            </p>
          </div>
        </div>
      ) : null}
      <CursorGlow />
      </div>
      <section
        ref={detailsSectionRef}
        tabIndex={-1}
        className={`details-section${isWaterlooDetail ? " details-section--waterloo" : ""}${isSickkidsDetail ? " details-section--sickkids" : ""}${isHackathonsDetail ? " details-section--hackathons" : ""}${isInternshipDetail ? " details-section--internship" : ""}${isPolyglotDetail ? " details-section--polyglot" : ""}${isPublicationsDetail ? " details-section--publications" : ""}${isCfesDetail ? " details-section--cfes" : ""}${isAthleteDetail ? " details-section--athlete" : ""}${isCoopDetail ? " details-section--coop" : ""}${isVolunteeringDetail ? " details-section--volunteering" : ""}${isShopifyDetail ? " details-section--shopify" : ""}`}
        style={{ "--details-bg": `url(${img.gradient})` }}
        onWheel={onDetailsWheel}
      >
        <div className="details-section__inner">
          {isWaterlooDetail ? (
            <div className="education-panel" aria-label="Waterloo education details">
              <h2 className="education-panel__title">Education</h2>
              {backToMainButton}
              <div className="education-panel__school-block">
                <p className="education-panel__line">
                  University of Waterloo - Bachelor of Applied Science
                </p>
                <p className="education-panel__line education-panel__line--program">
                  Biomedical Engineering
                </p>
                <p className="education-panel__year">2024-2029</p>
              </div>
              <p className="education-panel__line education-panel__line--avg">
                Cumulative Average: 90%
              </p>

              <p className="education-panel__tag">Relevant Coursework</p>
              <div
                className={`education-panel__pill-grid pill-launch-grid${isWaterlooDetail && detailsInView ? " is-spread" : ""}`}
                role="list"
                aria-label="Relevant coursework"
              >
                {waterlooCoursework.map((course, index) => (
                  <span
                    key={course}
                    className="education-panel__pill pill-launch-item"
                    role="listitem"
                    style={{
                      "--pill-col": index % 4,
                      "--pill-row": Math.floor(index / 4),
                      "--pill-order": index,
                    }}
                  >
                    {course}
                  </span>
                ))}
              </div>

              <p className="education-panel__tag education-panel__tag--secondary">Extracurriculars</p>
              <div
                className={`education-panel__pill-grid pill-launch-grid${isWaterlooDetail && detailsInView ? " is-spread" : ""}`}
                role="list"
                aria-label="Extracurriculars"
              >
                {waterlooExtracurriculars.map((item, index) => (
                  <span
                    key={item}
                    className="education-panel__pill pill-launch-item"
                    role="listitem"
                    style={{
                      "--pill-col": index % 4,
                      "--pill-row": Math.floor(index / 4),
                      "--pill-order": index,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ) : isSickkidsDetail ? (
            <div className="sickkids-panel" aria-label="SickKids details">
              <h2 className="sickkids-panel__title">SICKKIDS</h2>
              {backToMainButton}
              <div className="sickkids-panel__copy" aria-label="SickKids summary">
                {sickkidsSummaryLines.map((line) => (
                  <p key={line} className="sickkids-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <p className="sickkids-panel__tag">Stack &amp; Tools</p>
              <div
                className={`sickkids-panel__pill-grid pill-launch-grid${isSickkidsDetail && detailsInView ? " is-spread" : ""}`}
                role="list"
                aria-label="SickKids stack and tools"
              >
                {sickkidsTools.map((tool, index) => (
                  <span
                    key={tool}
                    className="sickkids-panel__pill pill-launch-item"
                    role="listitem"
                    style={{
                      "--pill-col": index % 4,
                      "--pill-row": Math.floor(index / 4),
                      "--pill-order": index,
                    }}
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          ) : isHackathonsDetail ? (
            <div className="hackathons-panel" aria-label="Hackathons">
              <h2 className="hackathons-panel__title">HACKATHONS</h2>
              {backToMainButton}
              <div className="hackathons-panel__copy" aria-label="Hackathons summary">
                {hackathonsSummaryLines.map((line, i) => (
                  <p key={`hack-${i}`} className="hackathons-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <a
                className="hackathons-panel__cta"
                href={DEVPOST_PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="My Hackathon Projects on Devpost (opens in new tab)"
              >
                My Hackathon Projects
              </a>
              <div className="hackathons-panel__photos" aria-label="Hackathon photos">
                <figure className="hackathons-panel__photo hackathons-panel__photo--left">
                  <img src={img.hackathonPhotoLeft} alt="Hackathon team with prizes" />
                </figure>
                <figure className="hackathons-panel__photo hackathons-panel__photo--right">
                  <img src={img.hackathonPhotoRight} alt="At a hackathon workshop" />
                </figure>
              </div>
            </div>
          ) : isInternshipDetail ? (
            <div className="internship-panel" aria-label="WSP and Women's College Hospital">
              <section className="internship-panel__block" aria-labelledby="internship-wsp-heading">
                <h2 id="internship-wsp-heading" className="internship-panel__title">
                  WSP
                </h2>
                {backToMainButton}
                <div className="internship-panel__copy" aria-label="WSP summary">
                  {wspInternshipLines.map((line, i) => (
                    <p key={`wsp-${i}`} className="internship-panel__line">
                      {line}
                    </p>
                  ))}
                </div>
              </section>
              <section className="internship-panel__block" aria-labelledby="internship-wch-heading">
                <h2 id="internship-wch-heading" className="internship-panel__title">
                  {"Women's College Hospital"}
                </h2>
                <div className="internship-panel__copy" aria-label="Women's College Hospital summary">
                  {womensInternshipLines.map((line, i) => (
                    <p key={`wch-${i}`} className="internship-panel__line">
                      {line}
                    </p>
                  ))}
                </div>
              </section>
            </div>
          ) : isPolyglotDetail ? (
            <div className="polyglot-panel" aria-label="Polyglot">
              <h2 className="polyglot-panel__title">POLYGLOT</h2>
              {backToMainButton}
              <div className="polyglot-panel__copy" aria-label="Polyglot summary">
                {polyglotSummaryLines.map((line, i) => (
                  <p key={`polyglot-${i}`} className="polyglot-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <figure className="polyglot-panel__map" aria-label="Countries and regions visited">
                <img src={img.polyglotMap} alt="World map highlighting countries and US states visited" />
              </figure>
            </div>
          ) : isPublicationsDetail ? (
            <div className="publications-panel" aria-label="Publications">
              <h2 className="publications-panel__title">PUBLICATIONS</h2>
              {backToMainButton}
              <div className="publications-panel__copy" aria-label="Publications summary">
                {publicationsSummaryLines.map((line, i) => (
                  <p key={`pub-${i}`} className="publications-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <figure className="publications-panel__badge" aria-label="Conference author badge">
                <img
                  src={img.publicationsBadge}
                  alt="ICEF RTS 2025 conference badge with Student and Author ribbons"
                />
              </figure>
            </div>
          ) : isCfesDetail ? (
            <div className="cfes-panel" aria-label="CFES">
              <h2 className="cfes-panel__title">CFES</h2>
              {backToMainButton}
              <div className="cfes-panel__copy" aria-label="CFES summary">
                {cfesSummaryLines.map((line, i) => (
                  <p key={`cfes-${i}`} className="cfes-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <figure className="cfes-panel__photo" aria-label="CFES conference photo">
                <img
                  src={img.cfesPanelPhoto}
                  alt="Three people at a CFES event holding a large ceremonial wrench"
                />
              </figure>
            </div>
          ) : isAthleteDetail ? (
            <div className="athlete-panel" aria-label="Athlete">
              <h2 className="athlete-panel__title">ATHLETE</h2>
              {backToMainButton}
              <div className="athlete-panel__copy" aria-label="Athlete summary">
                {athleteSummaryLines.map((line, i) => (
                  <p key={`athlete-${i}`} className="athlete-panel__line">
                    {line}
                  </p>
                ))}
              </div>
              <div className="athlete-panel__photos" aria-label="Tennis and basketball photos">
                <figure className="athlete-panel__photo athlete-panel__photo--left">
                  <img src={img.athletePhotoTennis} alt="On a tennis court with a friend" />
                </figure>
                <figure className="athlete-panel__photo athlete-panel__photo--right">
                  <img src={img.athletePhotoBasketball} alt="Jumping for a rebound in a basketball game" />
                </figure>
              </div>
            </div>
          ) : isShopifyDetail ? (
            <div className="shopify-panel" aria-label="Shopify">
              <h2 className="shopify-panel__title">SHOPIFY</h2>
              {backToMainButton}
              <p className="shopify-panel__body">
                Working at Shopify this fall at the Montreal Office.
              </p>
            </div>
          ) : isCoopDetail ? (
            <div className="coop-panel" aria-label="Co-op Student of the Year">
              <h2 className="coop-panel__title">CO-OP STUDENT OF THE YEAR</h2>
              {backToMainButton}
              <p className="coop-panel__intro">
                In March 2026, I was honoured to be named the University of Waterloo&apos;s
                <br />
                Faculty of Engineering Co-Op Student of the year, chosen out of my entire faculty (9000 students).
              </p>
              <div className="coop-panel__grid" aria-label="News and video links">
                <a
                  className="coop-panel__pill coop-panel__pill--bme"
                  href={COOP_LINK_BME}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="BME student named Engineering's 2025 Co-op Student of the Year (opens in new tab)"
                >
                  <img src={img.coopLinkBme} alt="" width={892} height={208} decoding="async" />
                </a>
                <a
                  className="coop-panel__pill coop-panel__pill--research"
                  href={COOP_LINK_RESEARCH}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Turning clinical gaps into research-driven solutions (opens in new tab)"
                >
                  <img src={img.coopLinkResearch} alt="" width={1024} height={89} decoding="async" />
                </a>
                <a
                  className="coop-panel__feature"
                  href={COOP_LINK_VIDEO}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Watch Meet Faculty of Engineering Co-op Student of the Year, Aiden Sarrafzadeh on YouTube (opens in new tab)"
                >
                  <img src={img.coopYoutubeCard} alt="" width={1024} height={457} decoding="async" />
                </a>
                <a
                  className="coop-panel__pill coop-panel__pill--honour"
                  href={COOP_LINK_ENGINEERING}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Biomedical engineering student earns top co-op honour (opens in new tab)"
                >
                  <img src={img.coopLinkHonour} alt="" width={1024} height={86} decoding="async" />
                </a>
              </div>
            </div>
          ) : isVolunteeringDetail ? (
            <div className="volunteering-panel" aria-label="Volunteering">
              <h2 className="volunteering-panel__title">VOLUNTEERING</h2>
              {backToMainButton}
              <div className="volunteering-panel__copy" aria-label="Volunteering summary">
                {volunteeringStanzas.map((stanza, i) => (
                  <p key={`volunteering-stanza-${i}`} className="volunteering-panel__stanza">
                    {stanza}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <>
              <p className="details-section__kicker">See More</p>
              <h2>{selectedDetail.title}</h2>
              {backToMainButton}
              <p>{selectedDetail.body}</p>
            </>
          )}
        </div>
      </section>
      <PortfolioDive
        open={diveOpen}
        onClose={() => {
          setDiveOpen(false);
          if (!document.activeElement?.closest(".portfolio-dive-launch")) {
            const heading = heroSectionRef.current?.querySelector(
              isNarrowForMobileHero ? ".mobile-hero-viewport-layer__name" : ".name",
            );
            heading?.focus({ preventScroll: true });
          }
        }}
        onOpenSection={(key) => {
          handleImageClick(key);
          detailsSectionRef.current?.focus({ preventScroll: true });
        }}
      />
      <Analytics />
    </div>
  );
}
