"use client";

import Link from "next/link";

import { UserRole } from "@/types/auth";

interface SidebarProps {
  role: UserRole;
}

interface NavigationItem {
  label: string;
  href: string;
  roles?: UserRole[];
}

const navigation: NavigationItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
  },
  {
    label: "Projects",
    href: "/dashboard/projects",
  },
  {
    label: "Building Plans",
    href: "/dashboard/plans",
    roles: [
      "client",
      "architect",
      "civil_engineer",
      "contractor",
      "admin",
    ],
  },
  {
    label: "Milestones",
    href: "/dashboard/milestones",
  },
  {
    label: "Workers",
    href: "/dashboard/workers",
    roles: ["contractor", "civil_engineer", "admin"],
  },
  {
    label: "Materials",
    href: "/dashboard/materials",
    roles: ["contractor", "civil_engineer", "admin"],
  },
  {
    label: "Payments",
    href: "/dashboard/payments",
    roles: ["contractor", "worker", "admin"],
  },
  {
    label: "Predictions",
    href: "/dashboard/predictions",
    roles: [
      "client",
      "architect",
      "civil_engineer",
      "contractor",
      "admin",
    ],
  },
  {
    label: "Reports",
    href: "/dashboard/reports",
    roles: ["client", "architect", "civil_engineer", "contractor", "admin"],
  },
];

export default function Sidebar({ role }: SidebarProps) {
  const visibleNavigation = navigation.filter(
    (item) => !item.roles || item.roles.includes(role),
  );

  return (
    <aside className="fixed bottom-0 left-0 top-0 hidden w-64 border-r border-black/5 bg-white px-5 py-7 lg:block">
      <Link
        href="/"
        className="px-3 text-xl font-semibold tracking-tight text-[#1d1d1f]"
      >
        ARCHIFY
      </Link>

      <nav className="mt-10 space-y-1">
        {visibleNavigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#424245] transition hover:bg-[#f5f5f7] hover:text-black"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="absolute bottom-7 left-5 right-5 rounded-2xl bg-[#f5f5f7] p-4">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#86868b]">
          Signed in as
        </p>

        <p className="mt-2 text-sm font-semibold capitalize text-[#1d1d1f]">
          {role.replace("_", " ")}
        </p>
      </div>
    </aside>
  );
}