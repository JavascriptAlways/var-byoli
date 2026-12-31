"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLogout, useMe } from "@/lib/auth/hooks";
import { useConversations } from "@/lib/api/queries";

const NAV = [
  { href: "/dashboard", label: "Home" },
  { href: "/matches", label: "Matches" },
  { href: "/search", label: "Search" },
  { href: "/interests", label: "Interests" },
  { href: "/messages", label: "Messages" },
  { href: "/shortlist", label: "Shortlist" },
  { href: "/profile", label: "My profile" },
];

export default function MemberHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const me = useMe();
  const logout = useLogout();
  const conversations = useConversations();
  const unread = conversations.data?.reduce((sum, c) => sum + c.unreadCount, 0) ?? 0;

  const signOut = () =>
    logout.mutate(undefined, {
      onSettled: () => {
        router.replace("/login");
        router.refresh();
      },
    });

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const nav = me.data?.role === "admin" ? [...NAV, { href: "/admin", label: "Admin" }] : NAV;

  return (
    <header className="member-header">
      <div className="member-header-top">
        <Link className="brand" href="/dashboard" aria-label="Sona Matrimony home">
          <span className="brand-mark" aria-hidden="true" />
          <span>Sona Matrimony</span>
        </Link>
        <div className="header-actions">
          {me.data && <span className="member-email">{me.data.email}</span>}
          <Button variant="ghost" size="icon" asChild>
            <Link href="/settings" aria-label="Settings" title="Settings">
              <Settings aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" onClick={signOut} disabled={logout.isPending}>
            <LogOut aria-hidden="true" />
            {logout.isPending ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
      <nav className="member-nav" aria-label="Member navigation">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? "active" : undefined}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            {item.label}
            {item.href === "/messages" && unread > 0 && (
              <span className="nav-badge" aria-label={`${unread} unread`}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </header>
  );
}
