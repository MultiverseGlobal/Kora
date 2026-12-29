import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { LandingPlayground } from "@/components/LandingPlayground";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const mode = isSupabaseServerConfigured() ? "supabase" : "local_demo";

  return (
    <div className="min-h-screen bg-[#F9F8F5] text-[#111110]">
      <Navbar user={user} mode={mode} />
      <LandingPlayground isLoggedIn={Boolean(user)} />
    </div>
  );
}
