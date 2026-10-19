
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import "./landing.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=2400&q=85",
  structure: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1800&q=85",
  residential: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85",
  interior: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85",
};

const phases = [
  {
    id: "01",
    name: "Design",
    eyebrow: "START WITH INTENT",
    description:
      "Review plans, align stakeholders and give every great idea a clear path forward.",
    image: photos.structure,
  },
  {
    id: "02",
    name: "Execute",
    eyebrow: "MAKE PROGRESS VISIBLE",
    description:
      "Coordinate site teams, track milestones and stay close to what is happening on the ground.",
    image: photos.residential,
  },
  {
    id: "03",
    name: "Deliver",
    eyebrow: "FINISH WITH CONFIDENCE",
    description:
      "Bring project history, resources and progress into focus as you approach handover.",
    image: photos.interior,
  },
];

const workspaceTabs = ["Overview", "Milestones", "People"] as const;
type WorkspaceTab = (typeof workspaceTabs)[number];

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {down ? (
        <path d="M12 4v16m-6-6 6 6 6-6" />
      ) : (
        <path d="M5 12h14m-6-6 6 6-6 6" />
      )}
    </svg>
  );
}

function Brand() {
  return (
    <Link href="/" className="a5-brand" aria-label="ARCHIFY home">
      <span className="a5-mark">
        A<span>.</span>
      </span>
      <span>ARCHIFY</span>
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="a5-header">
      <div className="a5-header-inner">
        <Brand />
        <nav className="a5-nav" aria-label="Main navigation">
          <a href="#approach">The approach</a>
          <a href="#journey">The journey</a>
          <a href="#workspace">The platform</a>
        </nav>
        <div className="a5-head-actions">
          <Link href="/login">Sign in</Link>
          <Link className="a5-head-cta" href="/register">
            Get started <Arrow />
          </Link>
        </div>
        <button
          type="button"
          className="a5-menu-button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span />
          <span />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            className="a5-mobile-menu"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <a onClick={() => setOpen(false)} href="#approach">
              The approach
            </a>
            <a onClick={() => setOpen(false)} href="#journey">
              The journey
            </a>
            <a onClick={() => setOpen(false)} href="#workspace">
              The platform
            </a>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Get started</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const imageY = useTransform(
    scrollYProgress,
    [0, 1],
    ["0%", reduced ? "0%" : "21%"],
  );
  const imageScale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, reduced ? 1 : 1.12],
  );
  const wordsY = useTransform(
    scrollYProgress,
    [0, 1],
    ["0%", reduced ? "0%" : "-22%"],
  );
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.85],
    [1, reduced ? 1 : 0],
  );

  return (
    <section className="a5-hero" ref={ref}>
      <motion.div
        className="a5-hero-photo"
        style={{
          backgroundImage: `url("${photos.hero}")`,
          y: imageY,
          scale: imageScale,
        }}
      />
      <div className="a5-hero-shade" />
      <Header />
      <motion.div
        className="a5-hero-content"
        style={{ y: wordsY, opacity }}
      >
        <motion.p
          className="a5-overline a5-hero-overline"
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          A NEW WAY TO BUILD
        </motion.p>
        <h1 className="a5-hero-heading">
          <span className="a5-clip">
            <motion.span
              initial={reduced ? false : { y: "110%" }}
              animate={{ y: 0 }}
              transition={{
                duration: 1,
                delay: 0.15,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              Make room
            </motion.span>
          </span>
          <span className="a5-clip">
            <motion.span
              initial={reduced ? false : { y: "110%" }}
              animate={{ y: 0 }}
              transition={{
                duration: 1,
                delay: 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              for <em>better.</em>
            </motion.span>
          </span>
        </h1>
        <motion.div
          className="a5-hero-sub"
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.75 }}
        >
          <p>
            One connected workspace for the people, plans and
            decisions behind every construction project.
          </p>
          <Link href="/register" className="a5-button a5-button-light">
            Explore ARCHIFY
            <span><Arrow /></span>
          </Link>
        </motion.div>
      </motion.div>
      <div className="a5-hero-bottom">
        <span>ARCHIFY / CONSTRUCTION MANAGEMENT</span>
        <a href="#approach">
          DISCOVER THE DIFFERENCE <Arrow down />
        </a>
        <span>01 — 04</span>
      </div>
    </section>
  );
}

function Approach() {
  const reduced = useReducedMotion();

  return (
    <section className="a5-approach" id="approach">
      <div className="a5-container">
        <div className="a5-section-meta">
          <span>01 / THE IDEA</span>
          <span>DESIGNED AROUND PEOPLE</span>
        </div>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 54 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{
            duration: 0.9,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="a5-approach-layout"
        >
          <h2>
            Construction is complex.
            <br />
            <em>Clarity shouldn&apos;t be.</em>
          </h2>
          <div className="a5-approach-aside">
            <span className="a5-mini-rule" />
            <p>
              Big projects depend on thousands of small decisions.
              ARCHIFY brings the essential details together, so
              teams can stay focused on moving forward.
            </p>
            <a href="#journey" className="a5-inline-link">
              Explore the experience <Arrow />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Journey() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
  });
  const x = useTransform(
    smooth,
    [0, 0.87],
    ["0%", reduced ? "0%" : "-66.6667%"],
  );
  const indicator = useTransform(
    smooth,
    [0, 1],
    ["0%", "100%"],
  );

  return (
    <section
      className={`a5-journey ${reduced ? "a5-journey-static" : ""}`}
      id="journey"
      ref={ref}
    >
      <div className="a5-journey-sticky">
        <div className="a5-journey-heading a5-container">
          <div>
            <span className="a5-overline">
              02 / FROM IDEA TO REALITY
            </span>
            <h2>
              Every stage, <em>in sync.</em>
            </h2>
          </div>
          <span className="a5-journey-note">
            SCROLL TO FOLLOW THE STORY
          </span>
        </div>
        <div className="a5-journey-viewport a5-container">
          <motion.div
            className="a5-journey-track"
            style={{ x: reduced ? "0%" : x }}
          >
            {phases.map((phase) => (
              <article className="a5-journey-card" key={phase.id}>
                <div
                  className="a5-journey-image"
                  style={{
                    backgroundImage: `url("${phase.image}")`,
                  }}
                >
                  <span>{phase.id} / 03</span>
                </div>
                <div className="a5-journey-copy">
                  <span className="a5-overline">
                    {phase.eyebrow}
                  </span>
                  <h3>
                    {phase.name}<span>.</span>
                  </h3>
                  <p>{phase.description}</p>
                  <div className="a5-phase-line">
                    <span>THE ARCHIFY JOURNEY</span>
                    <Arrow />
                  </div>
                </div>
              </article>
            ))}
          </motion.div>
        </div>
        <div className="a5-journey-foot a5-container">
          <div>
            <motion.span style={{ width: indicator }} />
          </div>
          <span>01 / 03</span>
        </div>
      </div>
    </section>
  );
}

function Preview() {
  const [tab, setTab] = useState<WorkspaceTab>("Overview");
  const reduced = useReducedMotion();

  return (
    <div className="a5-preview">
      <div className="a5-preview-toolbar">
        <span className="a5-preview-dots">
          <i /><i /><i />
        </span>
        <span>archify / workspace</span>
        <span className="a5-preview-live">
          <i /> PRODUCT CONCEPT
        </span>
      </div>
      <div className="a5-preview-inner">
        <div className="a5-preview-sidebar">
          <div className="a5-preview-letter">A.</div>
          <span className="a5-side-active">◫</span>
          <span>◷</span>
          <span>▦</span>
          <span>◉</span>
        </div>
        <div className="a5-preview-main">
          <div className="a5-preview-topline">
            <div>
              <span>PROJECT WORKSPACE</span>
              <h3>Good morning, Alex.</h3>
              <p>
                Here&apos;s what&apos;s happening across your site.
              </p>
            </div>
            <span className="a5-preview-date">DEMO PROJECT</span>
          </div>
          <div
            className="a5-preview-tabs"
            role="tablist"
            aria-label="Preview views"
          >
            {workspaceTabs.map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
              >
                {tab === value && (
                  <motion.span
                    layoutId="a5-tab-highlight"
                    className="a5-preview-tab-pill"
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 32,
                    }}
                  />
                )}
                <span>{value}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              role="tabpanel"
              className="a5-preview-panel"
              initial={reduced ? false : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                reduced ? undefined : { opacity: 0, y: -10 }
              }
              transition={{ duration: 0.28 }}
            >
              {tab === "Overview" ? (
                <div className="a5-overview">
                  <div className="a5-progress-card">
                    <span>OVERALL PROGRESS</span>
                    <strong>72<small>%</small></strong>
                    <div className="a5-progress-bar">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: "72%" }}
                        transition={{ duration: 0.85 }}
                      />
                    </div>
                    <p>Illustrative project data</p>
                  </div>
                  <div className="a5-mini-stat">
                    <span>MILESTONES</span>
                    <strong>09 <small>/ 12</small></strong>
                    <p>Planned activities</p>
                  </div>
                  <div className="a5-mini-stat">
                    <span>TEAM</span>
                    <strong>24</strong>
                    <p>People connected</p>
                  </div>
                  <div className="a5-overview-banner">
                    <span>SITE COORDINATION</span>
                    <strong>
                      The right information.
                      <br />
                      Right when it matters.
                    </strong>
                    <p>
                      Progress, plans and people in one view.
                    </p>
                  </div>
                </div>
              ) : tab === "Milestones" ? (
                <div className="a5-preview-list">
                  {[
                    ["01", "Site preparation", "Complete"],
                    ["02", "Structural works", "Complete"],
                    ["03", "Interior finishing", "In progress"],
                    ["04", "Handover", "Upcoming"],
                  ].map((row) => (
                    <div key={row[0]}>
                      <span>{row[0]}</span>
                      <strong>{row[1]}</strong>
                      <em>{row[2]}</em>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="a5-people-grid">
                  {[
                    ["AR", "Architecture", "Design reviews"],
                    ["EN", "Engineering", "Site progress"],
                    ["CO", "Contractors", "Daily execution"],
                    ["CL", "Clients", "Project visibility"],
                  ].map((person) => (
                    <div key={person[0]}>
                      <span>{person[0]}</span>
                      <strong>{person[1]}</strong>
                      <small>{person[2]}</small>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Workspace() {
  const reduced = useReducedMotion();

  return (
    <section className="a5-workspace" id="workspace">
      <div className="a5-container">
        <motion.div
          className="a5-workspace-heading"
          initial={reduced ? false : { opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85 }}
        >
          <span className="a5-overline">
            03 / MEET YOUR WORKSPACE
          </span>
          <h2>
            Powerful underneath.
            <br />
            <em>Effortless on the surface.</em>
          </h2>
          <p>
            Everything your project needs, thoughtfully
            brought together in one place.
          </p>
        </motion.div>
        <motion.div
          className="a5-workspace-preview"
          initial={
            reduced ? false : { opacity: 0, scale: 0.955, y: 45 }
          }
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: 1,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Preview />
        </motion.div>
        <div className="a5-workspace-details">
          <div>
            <span>01 / ORGANIZE</span>
            <h3>Projects & plans</h3>
            <p>
              Keep drawings, approvals and milestones organized.
            </p>
          </div>
          <div>
            <span>02 / COLLABORATE</span>
            <h3>People & progress</h3>
            <p>
              Align everyone involved in getting things built.
            </p>
          </div>
          <div>
            <span>03 / UNDERSTAND</span>
            <h3>Insight & reporting</h3>
            <p>
              See operations clearly, with research tools
              for exploration.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Finish() {
  return (
    <>
      <section className="a5-finish">
        <div className="a5-container">
          <div className="a5-section-meta">
            <span>04 / WHAT COMES NEXT</span>
            <span>YOUR NEXT PROJECT STARTS HERE</span>
          </div>
          <h2>
            Build something
            <br />
            <em>remarkable.</em>
          </h2>
          <div className="a5-finish-row">
            <p>
              Less friction. More perspective.
              <br />
              A better way to bring the work together.
            </p>
            <Link
              href="/register"
              className="a5-button a5-button-dark"
            >
              Start with ARCHIFY <span><Arrow /></span>
            </Link>
          </div>
        </div>
      </section>
      <footer className="a5-footer">
        <div className="a5-container">
          <div className="a5-footer-upper">
            <Brand />
            <nav aria-label="Footer">
              <a href="#approach">Approach</a>
              <a href="#journey">Journey</a>
              <a href="#workspace">Platform</a>
              <Link href="/login">Sign in</Link>
            </nav>
          </div>
          <div className="a5-footer-lower">
            <span>© {new Date().getFullYear()} ARCHIFY</span>
            <span>CONSTRUCTION, CONSIDERED.</span>
            <a href="#top">BACK TO TOP ↑</a>
          </div>
        </div>
      </footer>
    </>
  );
}

export default function Home() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
  });

  return (
    <main id="top" className="a5-home">
      <motion.div
        className="a5-page-progress"
        style={{ scaleX: reduced ? 1 : scaleX }}
      />
      <Hero />
      <Approach />
      <Journey />
      <Workspace />
      <Finish />
    </main>
  );
}
