
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import type { UserRole } from "@/types/auth";

type SidebarProps = {
  role: UserRole;
};

type IconName =
  | "overview"
  | "projects"
  | "plans"
  | "milestones"
  | "workers"
  | "materials"
  | "payments"
  | "consultations"
  | "notifications"
  | "portfolio"
  | "predictions"
  | "reports"
  | "menu"
  | "close"
  | "arrow";

type NavigationItem = {
  label: string;
  href: string;
  icon: IconName;
  roles?: UserRole[];
  available: boolean;
};

const navigation: NavigationItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: "overview",
    available: true,
  },
  {
    label: "Projects",
    href: "/dashboard/projects",
    icon: "projects",
    available: true,
  },
  {
    label: "Building Plans",
    href: "/dashboard/plans",
    icon: "plans",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Milestones",
    href: "/dashboard/milestones",
    icon: "milestones",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Workers",
    href: "/dashboard/workers",
    icon: "workers",
    roles: ["client", "contractor", "civil_engineer", "admin"],
    available: true,
  },
  {
    label: "Materials",
    href: "/dashboard/materials",
    icon: "materials",
    roles: ["client", "architect", "contractor", "civil_engineer", "admin"],
    available: true,
  },
  {
    label: "Payments",
    href: "/dashboard/payments",
    icon: "payments",
    roles: ["client", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Consultations",
    href: "/dashboard/consultations",
    icon: "consultations",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Notifications",
    href: "/dashboard/notifications",
    icon: "notifications",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Portfolios",
    href: "/dashboard/portfolio",
    icon: "portfolio",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
  {
    label: "Predictions",
    href: "/dashboard/predictions",
    icon: "predictions",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: false,
  },
  {
    label: "Reports",
    href: "/dashboard/reports",
    icon: "reports",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
    available: true,
  },
];

const paths: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  projects: (
    <>
      <rect x="3" y="6" width="18" height="15" rx="2" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12h18" />
    </>
  ),
  plans: (
    <>
      <path d="M5 3h10l4 4v14H5zM15 3v5h4M8 13h8M8 17h6" />
    </>
  ),
  milestones: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  workers: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" />
    </>
  ),
  materials: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 17l9 5 9-5" />
    </>
  ),
  payments: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="3" />
      <path d="M2 10h20M6 15h5" />
    </>
  ),
  consultations: (
    <>
      <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-3 3V10a7.5 7.5 0 0 1 7.5-7.5h3A7.5 7.5 0 0 1 20 10v1.5Z" />
      <path d="M7 9h8M7 13h5" />
    </>
  ),
  notifications: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  portfolio: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m3 18 6-5 4 3 4-5 4 5" />
    </>
  ),
  predictions: (
    <>
      <path d="m3 17 6-6 4 4 8-9M15 6h6v6" />
    </>
  ),
  reports: (
    <>
      <path d="M5 3h14v18H5zM9 15v3M12 11v7M15 8v10" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M5 5 19 19M19 5 5 19" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
};

export function DashboardIcon({
  name,
  size = 19,
}: {
  name: IconName;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export default function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = navigation.filter(
    (item) => !item.roles || item.roles.includes(role),
  );

  function renderContent() {
    return (
      <>
        <div className="db-side-brand-row">
          <Link
            href="/dashboard"
            className="db-side-brand"
            onClick={() => setMobileOpen(false)}
          >
            <span className="db-side-brand-icon">A</span>
            <span>
              ARCHIFY
              <span className="db-brand-period">.</span>
            </span>
          </Link>
          <span className="db-side-brand-tag">WORKSPACE</span>
        </div>

        <div className="db-side-intro">
          <span className="db-side-intro-label">YOUR SPACE</span>
          <strong>Everything in view.</strong>
          <p>Plan, coordinate and move forward.</p>
        </div>

        <div className="db-nav-caption">MAIN NAVIGATION</div>

        <nav className="db-side-nav" aria-label="Dashboard navigation">
          {visibleItems.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            if (!item.available) {
              return (
                <div
                  className="db-nav-item db-nav-unavailable"
                  key={item.href}
                >
                  <DashboardIcon name={item.icon} />
                  <span>{item.label}</span>
                  <small>SOON</small>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`db-nav-item ${
                  active ? "db-nav-active" : ""
                }`}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <DashboardIcon name={item.icon} />
                <span>{item.label}</span>
                {active && <span className="db-nav-active-dot" />}
              </Link>
            );
          })}
        </nav>

        <div className="db-sidebar-bottom">
          <span className="db-side-intro-label">YOUR ACCESS</span>
          <strong>{role.replace(/_/g, " ")}</strong>
          <p>Role-based workspace</p>
          <div className="db-sidebar-system">
            <span className="db-system-dot" />
            ARCHIFY PLATFORM
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <aside className="db-sidebar-desktop">{renderContent()}</aside>

      <button
        type="button"
        className="db-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        aria-label="Open dashboard navigation"
        aria-expanded={mobileOpen}
      >
        <DashboardIcon name="menu" size={22} />
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <div className="db-mobile-navigation">
            <motion.button
              type="button"
              className="db-mobile-backdrop"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            <motion.aside
              className="db-mobile-sidebar"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 34,
              }}
            >
              <button
                type="button"
                className="db-mobile-close"
                aria-label="Close dashboard navigation"
                onClick={() => setMobileOpen(false)}
              >
                <DashboardIcon name="close" size={20} />
              </button>
              {renderContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
