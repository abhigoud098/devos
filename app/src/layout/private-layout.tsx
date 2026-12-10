"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Sidebar } from "@/layout/navigation/sidebar";
import { MobileNav } from "@/layout/navigation/mobile-nav";
import { StudyReminderToast } from "@/components/notifications/study-reminder-toast";
import { QueryProvider } from "@/provider/QueryProvider";
import { TopHeader } from "@/layout/navigation/top-header";

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <ProtectedRoute>
      <QueryProvider key={user?.id}>
        <div className="flex min-h-screen bg-background relative overflow-x-hidden">
          {/* Fixed Desktop Sidebar (Locked to 256px / 16rem on large screens) & Mobile Slide-Over */}
          <Sidebar mobileOpen={mobileMenuOpen} setMobileOpen={setMobileMenuOpen} />

          {/* Main Content Area: Offset by 256px on lg screens, takes full width on mobile */}
          <div className="flex flex-1 flex-col min-w-0 lg:pl-64 w-full">
            <TopHeader onOpenMenu={() => setMobileMenuOpen(true)} />
            <main className="min-w-0 flex-1 w-full max-w-full overflow-x-hidden pb-24 md:pb-8">
              {children}
            </main>
          </div>

          {/* Mobile Navigation Bar */}
          <MobileNav onOpenMenu={() => setMobileMenuOpen(true)} />
          <StudyReminderToast />
        </div>
      </QueryProvider>
    </ProtectedRoute>
  );
}
