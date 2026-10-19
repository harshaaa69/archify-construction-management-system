"use client";

import { useEffect, useRef, useState } from "react";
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
    eyebrow: "PLANS AND APPROVALS",
    description:
      "Keep building drawings, project details and plan reviews organized before work begins.",
    image: photos.structure,
  },
  {
    id: "02",
    name: "Execute",
    eyebrow: "SITE AND TEAM COORDINATION",
    description:
      "Follow milestones, site updates, workforce records and material usage as the work progresses.",
    image: photos.residential,
  },
  {
    id: "03",
    name: "Deliver",
    eyebrow: "REPORTS AND VISIBILITY",
    description:
      "Review project progress, recorded costs and activity history as the build approaches completion.",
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
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <header
      className={`a5-header ${
        scrolled || open ? "a5-header-solid" : ""
      }`}
    >
      <div className="a5-header-inner">
        <Brand />

        <nav className="a5-nav" aria-label="Main navigation">
          <a href="#approach">Why ARCHIFY</a>
          <a href="#journey">How it works</a>
          <a href="#capabilities">Features</a>
          <a href="#workspace">Platform preview</a>
        </nav>

        <div className="a5-head-actions">
          <Link href="/login">Sign in</Link>

          <Link className="a5-head-cta" href="/register">
            Create account <Arrow />
          </Link>
        </div>

        <button
          type="button"
          className="a5-menu-button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-controls="a5-mobile-menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="a5-mobile-menu"
            className="a5-mobile-menu"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <a onClick={() => setOpen(false)} href="#approach">
              Why ARCHIFY
            </a>

            <a onClick={() => setOpen(false)} href="#journey">
              How it works
            </a>

            <a onClick={() => setOpen(false)} href="#capabilities">
              Features
            </a>

            <a onClick={() => setOpen(false)} href="#workspace">
              Platform preview
            </a>

            <Link onClick={() => setOpen(false)} href="/login">
              Sign in
            </Link>

            <Link onClick={() => setOpen(false)} href="/register">
              Create account
            </Link>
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

      <motion.div
        className="a5-hero-content"
        style={{ y: wordsY, opacity }}
      >
        <motion.p
          className="a5-overline a5-hero-overline"
          initial={
            reduced ? false : { opacity: 0, y: 18 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          THE CONSTRUCTION MANAGEMENT PLATFORM
        </motion.p>

        <h1 className="a5-hero-heading">
          <span className="a5-clip">
            <motion.span
              initial={
                reduced ? false : { y: "110%" }
              }
              animate={{ y: 0 }}
              transition={{
                duration: 1,
                delay: 0.15,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              One project.
            </motion.span>
          </span>

          <span className="a5-clip">
            <motion.span
              initial={
                reduced ? false : { y: "110%" }
              }
              animate={{ y: 0 }}
              transition={{
                duration: 1,
                delay: 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <em>One clear view.</em>
            </motion.span>
          </span>
        </h1>

        <motion.div
          className="a5-hero-sub"
          initial={
            reduced ? false : { opacity: 0, y: 24 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.85,
            delay: 0.75,
          }}
        >
          <p>
            ARCHIFY brings project plans, site progress,
            materials and teams into one workspace,
            so everyone can work with better visibility.
          </p>

          <Link
            href="/register"
            className="a5-button a5-button-light"
          >
            Get started
            <span>
              <Arrow />
            </span>
          </Link>
        </motion.div>
      </motion.div>

      <div className="a5-hero-bottom">
        <span>ARCHIFY / CONSTRUCTION MANAGEMENT</span>

        <a href="#approach">
          EXPLORE THE PLATFORM <Arrow down />
        </a>

        <span>01 — 05</span>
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
          initial={
            reduced ? false : { opacity: 0, y: 54 }
          }
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.3,
          }}
          transition={{
            duration: 0.9,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="a5-approach-layout"
        >
          <h2>
            Less chasing updates.
            <br />
            <em>More control on site.</em>
          </h2>

          <div className="a5-approach-aside">
            <span className="a5-mini-rule" />

            <p>
              When drawings, site reports and workforce
              details live in different places, coordination
              slows down. ARCHIFY keeps key project records
              and updates accessible in one place.
            </p>

            <a
              href="#journey"
              className="a5-inline-link"
            >
              Follow the workflow <Arrow />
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
      className={`a5-journey ${
        reduced ? "a5-journey-static" : ""
      }`}
      id="journey"
      ref={ref}
    >
      <div className="a5-journey-sticky">
        <div className="a5-journey-heading a5-container">
          <div>
            <span className="a5-overline">
              02 / FROM PLANS TO PROGRESS
            </span>

            <h2>
              From plans <em>to progress.</em>
            </h2>
          </div>

          <span className="a5-journey-note">
            SCROLL THROUGH THE WORKFLOW
          </span>
        </div>

        <div className="a5-journey-viewport a5-container">
          <motion.div
            className="a5-journey-track"
            style={{
              x: reduced ? "0%" : x,
            }}
          >
            {phases.map((phase) => (
              <article
                className="a5-journey-card"
                key={phase.id}
              >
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
                    {phase.name}
                    <span>.</span>
                  </h3>

                  <p>{phase.description}</p>

                  <div className="a5-phase-line">
                    <span>THE PROJECT WORKFLOW</span>
                    <Arrow />
                  </div>
                </div>
              </article>
            ))}
          </motion.div>
        </div>

        <div className="a5-journey-foot a5-container">
          <div>
            <motion.span
              style={{ width: indicator }}
            />
          </div>

          <span>01 / 03</span>
        </div>
      </div>
    </section>
  );
}

function Preview() {
  const [tab, setTab] =
    useState<WorkspaceTab>("Overview");

  const reduced = useReducedMotion();

  return (
    <div className="a5-preview">
      <div className="a5-preview-toolbar">
        <span className="a5-preview-dots">
          <i />
          <i />
          <i />
        </span>

        <span>archify / workspace</span>

        <span className="a5-preview-live">
          <i /> ILLUSTRATIVE PREVIEW
        </span>
      </div>

      <div className="a5-preview-inner">
        <div className="a5-preview-sidebar">
          <div className="a5-preview-letter">
            A.
          </div>

          <span className="a5-side-active">
            ◫
          </span>

          <span>◷</span>
          <span>▦</span>
          <span>◉</span>
        </div>

        <div className="a5-preview-main">
          <div className="a5-preview-topline">
            <div>
              <span>PROJECT WORKSPACE</span>

              <h3>Sample project overview</h3>

              <p>
                An example of how project information
                is organized.
              </p>
            </div>

            <span className="a5-preview-date">
              SAMPLE DATA
            </span>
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

          <AnimatePresence
            mode="wait"
            initial={false}
          >
            <motion.div
              key={tab}
              role="tabpanel"
              className="a5-preview-panel"
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 15 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={
                reduced
                  ? undefined
                  : { opacity: 0, y: -10 }
              }
              transition={{
                duration: 0.28,
              }}
            >
              {tab === "Overview" ? (
                <div className="a5-overview">
                  <div className="a5-progress-card">
                    <span>
                      OVERALL PROGRESS
                    </span>

                    <strong>
                      72<small>%</small>
                    </strong>

                    <div className="a5-progress-bar">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{
                          width: "72%",
                        }}
                        transition={{
                          duration: 0.85,
                        }}
                      />
                    </div>

                    <p>
                      Sample data, not a live project
                    </p>
                  </div>

                  <div className="a5-mini-stat">
                    <span>MILESTONES</span>

                    <strong>
                      09 <small>/ 12</small>
                    </strong>

                    <p>Illustrative activities</p>
                  </div>

                  <div className="a5-mini-stat">
                    <span>TEAM</span>

                    <strong>24</strong>

                    <p>Illustrative team size</p>
                  </div>

                  <div className="a5-overview-banner">
                    <span>SITE COORDINATION</span>

                    <strong>
                      Plans, progress and people.
                      <br />
                      In one workspace.
                    </strong>

                    <p>
                      Concept preview using sample
                      information.
                    </p>
                  </div>
                </div>
              ) : tab === "Milestones" ? (
                <div className="a5-preview-list">
                  {[
                    [
                      "01",
                      "Site preparation",
                      "Complete",
                    ],
                    [
                      "02",
                      "Structural works",
                      "Complete",
                    ],
                    [
                      "03",
                      "Interior finishing",
                      "In progress",
                    ],
                    [
                      "04",
                      "Handover",
                      "Upcoming",
                    ],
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
                    [
                      "AR",
                      "Architecture",
                      "Design reviews",
                    ],
                    [
                      "EN",
                      "Engineering",
                      "Site progress",
                    ],
                    [
                      "CO",
                      "Contractors",
                      "Daily execution",
                    ],
                    [
                      "CL",
                      "Clients",
                      "Project visibility",
                    ],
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
    <section
      className="a5-workspace"
      id="workspace"
    >
      <div className="a5-container">
        <motion.div
          className="a5-workspace-heading"
          initial={
            reduced
              ? false
              : { opacity: 0, y: 50 }
          }
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.3,
          }}
          transition={{
            duration: 0.85,
          }}
        >
          <span className="a5-overline">
            04 / INSIDE THE PLATFORM
          </span>

          <h2>
            Project information.
            <br />
            <em>Finally connected.</em>
          </h2>

          <p>
            See how plans, milestones and team
            activity can sit together in a
            single project workspace.
          </p>
        </motion.div>

        <motion.div
          className="a5-workspace-preview"
          initial={
            reduced
              ? false
              : {
                  opacity: 0,
                  scale: 0.955,
                  y: 45,
                }
          }
          whileInView={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.15,
          }}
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

            <h3>Projects &amp; plans</h3>

            <p>
              Keep project records, drawings
              and plan reviews accessible.
            </p>
          </div>

          <div>
            <span>02 / COLLABORATE</span>

            <h3>People &amp; progress</h3>

            <p>
              Follow workforce activity,
              site updates and materials.
            </p>
          </div>

          <div>
            <span>03 / UNDERSTAND</span>

            <h3>Insight &amp; reporting</h3>

            <p>
              Review progress, recorded
              costs and project reports.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const capabilities = [
  {
    number: "01",
    title: "Projects & building plans",
    detail:
      "Keep project details, drawings and plan reviews together.",
  },
  {
    number: "02",
    title: "Milestones & site updates",
    detail:
      "Follow work stages, deadlines and recorded site activity.",
  },
  {
    number: "03",
    title: "Materials & workforce",
    detail:
      "Organize materials, usage, workers, attendance and wages.",
  },
  {
    number: "04",
    title: "Estimations & reports",
    detail:
      "Access cost, delay and material estimation tools alongside project reports.",
  },
] as const;

function Capabilities() {
  const reduced = useReducedMotion();

  return (
    <section
      className="a5-capabilities"
      id="capabilities"
    >
      <div className="a5-container">
        <div className="a5-section-meta">
          <span>
            03 / WHAT YOU CAN MANAGE
          </span>

          <span>
            CONNECTED PROJECT OPERATIONS
          </span>
        </div>

        <motion.div
          className="a5-capabilities-heading"
          initial={
            reduced
              ? false
              : { opacity: 0, y: 32 }
          }
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.3,
          }}
          transition={{
            duration: 0.7,
          }}
        >
          <h2>
            One place for the{" "}
            <em>work behind the build.</em>
          </h2>

          <p>
            ARCHIFY connects the information
            used by clients, architects,
            engineers, contractors and project
            teams. Each account sees the work
            available to its role.
          </p>
        </motion.div>

        <div className="a5-capabilities-grid">
          {capabilities.map((item) => (
            <article
              className="a5-capability"
              key={item.number}
            >
              <span>
                {item.number} / CAPABILITY
              </span>

              <h3>{item.title}</h3>

              <p>{item.detail}</p>
            </article>
          ))}
        </div>

        <p className="a5-capabilities-note">
          Available actions depend on your role and
          the projects assigned to your account.
        </p>
      </div>
    </section>
  );
}

function Finish() {
  return (
    <>
      <section
        className="a5-finish"
        id="get-started"
      >
        <div className="a5-container">
          <div className="a5-section-meta">
            <span>
              05 / START YOUR WORKSPACE
            </span>

            <span>
              PLAN. COORDINATE. TRACK.
            </span>
          </div>

          <h2>
            Keep the project moving.
            <br />
            <em>Keep everyone informed.</em>
          </h2>

          <div className="a5-finish-row">
            <p>
              From your first plan to the
              final site update, bring the
              essential work into one place.
            </p>

            <Link
              href="/register"
              className="a5-button a5-button-dark"
            >
              Create your account

              <span>
                <Arrow />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <footer className="a5-footer">
        <div className="a5-container">
          <div className="a5-footer-grid">
            <div className="a5-footer-about">
              <Brand />

              <p>
                A construction management workspace
                for project plans, site coordination,
                people and progress.
              </p>

              <span>
                FROM PLANNING TO HANDOVER
              </span>
            </div>

            <nav
              className="a5-footer-links"
              aria-label="Explore ARCHIFY"
            >
              <h2>Explore</h2>

              <a href="#approach">
                Why ARCHIFY
              </a>

              <a href="#journey">
                How it works
              </a>

              <a href="#capabilities">
                Features
              </a>

              <a href="#workspace">
                Platform preview
              </a>
            </nav>

            <nav
              className="a5-footer-links"
              aria-label="Account links"
            >
              <h2>Your account</h2>

              <Link href="/register">
                Create account
              </Link>

              <Link href="/login">
                Sign in
              </Link>

              <a href="#get-started">
                Getting started
              </a>
            </nav>

            <div className="a5-footer-statement">
              <span>
                BUILT FOR BETTER COORDINATION
              </span>

              <p>
                Less fragmentation.
                <br />
                <em>More clarity.</em>
              </p>
            </div>
          </div>

          <div className="a5-footer-lower">
            <span>
              © {new Date().getFullYear()} ARCHIFY.
              All rights reserved.
            </span>

            <span>
              CONSTRUCTION MANAGEMENT PLATFORM
            </span>

            <a href="#top">
              BACK TO TOP ↑
            </a>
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
        style={{
          scaleX: reduced ? 1 : scaleX,
        }}
      />

      <Header />
      <Hero />
      <Approach />
      <Journey />
      <Capabilities />
      <Workspace />
      <Finish />
    </main>
  );
}