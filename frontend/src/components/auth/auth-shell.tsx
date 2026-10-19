
"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
  mode: "login" | "register";
};

export function AuthShell({ children, mode }: AuthShellProps) {
  const reducedMotion = useReducedMotion();

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-image" />
        <div className="auth-visual-overlay" />

        <Link href="/" className="auth-visual-brand">
          <span className="auth-brand-icon">A.</span>
          <span>ARCHIFY</span>
        </Link>

        <div className="auth-visual-content">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 38 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <span className="auth-visual-eyebrow">
              CONSTRUCTION, CONSIDERED.
            </span>
            <h2>
              Better spaces.
              <br />
              <em>Better ways.</em>
            </h2>
            <p>
              Every project begins with a vision.
              We help bring the people, plans and progress together.
            </p>
          </motion.div>
        </div>

        <div className="auth-visual-footer">
          <span>THE ARCHIFY EXPERIENCE</span>
          <span>EST. 2026</span>
        </div>
      </section>

      <section className="auth-content">
        <div className="auth-mobile-brand">
          <Link href="/" className="auth-mobile-logo">
            <span className="auth-brand-icon">A.</span>
            ARCHIFY
          </Link>
        </div>

        <div className="auth-content-header">
          <Link href="/" className="auth-back-link">
            <span aria-hidden="true">←</span>
            Back to home
          </Link>

          <div className="auth-page-switch">
            <span>
              {mode === "login" ? "New to ARCHIFY?" : "Already a member?"}
            </span>
            <Link href={mode === "login" ? "/register" : "/login"}>
              {mode === "login" ? "Create account" : "Sign in"}
            </Link>
          </div>
        </div>

        <motion.div
          className="auth-form-container"
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.75,
            delay: 0.12,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {children}
        </motion.div>

        <div className="auth-content-footer">
          <span>© ARCHIFY</span>
          <span>Built for what&apos;s next.</span>
        </div>
      </section>
    </main>
  );
}
