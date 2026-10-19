
"use client";

import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { clearSession } from "@/lib/auth-storage";
import type { User } from "@/types/auth";

type TopbarProps = {
  user: User;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function Topbar({ user }: TopbarProps) {
  const router = useRouter();

  function handleLogout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <header className="db-topbar">
      <div className="db-topbar-left">
        <span className="db-topbar-eyebrow">ARCHIFY / WORKSPACE</span>
        <span className="db-topbar-location">
          Your construction command centre
        </span>
      </div>

      <div className="db-topbar-right">
        <div className="db-topbar-user-info">
          <strong>{user.full_name}</strong>
          <span>{user.role.replace(/_/g, " ")}</span>
        </div>

        <div className="db-topbar-avatar" aria-label={user.full_name}>
          {getInitials(user.full_name)}
        </div>

        <motion.button
          type="button"
          className="db-logout-button"
          onClick={handleLogout}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
        >
          Sign out
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
        </motion.button>
      </div>
    </header>
  );
}
