import Link from "next/link";
import type { ReactNode } from "react";
import InstallAppButton from "~/components/pwa/InstallAppButton";

/**
 * Shared warm-cream frame for every profile screen. Sub-pages get a back
 * button to /profile; the profile root points back to /home.
 */
export default function ProfileShell({
  title,
  backHref = "/profile",
  backLabel = "Back to profile",
  children,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="home-screen">
      <div className="home-ambient" aria-hidden="true">
        <span className="home-orb home-orb--one" />
        <span className="home-orb home-orb--two" />
      </div>

      <div className="profile-inner">
        <header className="profile-topbar">
          <Link href={backHref} className="profile-back" aria-label={backLabel}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="profile-topbar-title">{title}</h1>
          <InstallAppButton />
        </header>

        {children}
      </div>
    </div>
  );
}
