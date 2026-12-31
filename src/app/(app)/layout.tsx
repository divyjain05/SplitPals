import { BottomNav } from "@/features/nav/bottom-nav";

// Wraps every signed-in page (home, analytics, members, settings, groups) with
// the bottom tab bar. pb-20 keeps content clear of the fixed bar. Auth pages
// live in the (auth) group and are intentionally excluded.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pb-20">
      {children}
      <BottomNav />
    </div>
  );
}
