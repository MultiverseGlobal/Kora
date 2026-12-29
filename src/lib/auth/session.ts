import { cookies } from "next/headers";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getProfileById, upsertProfile } from "@/lib/store/repository";
import { UserProfile } from "@/types/domain";

export const DEMO_SESSION_COOKIE = "pleroma_demo_user";

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) return null;

    const existing = await getProfileById(user.id);
    if (existing) {
      return {
        ...existing,
        accountType:
          existing.accountType ??
          (user.user_metadata?.account_type as UserProfile["accountType"]) ??
          "personal",
        defaultAuthorityLevel:
          existing.defaultAuthorityLevel ??
          (user.user_metadata?.default_authority_level as UserProfile["defaultAuthorityLevel"]) ??
          "ask_before_acting",
        onboardingCompleted: Boolean(
          existing.onboardingCompleted || user.user_metadata?.onboarding_completed
        ),
      };
    }

    const founderEmail = process.env.PLEROMA_FOUNDER_EMAIL?.toLowerCase();
    const role =
      founderEmail && user.email.toLowerCase() === founderEmail ? "founder" : "customer";

    return upsertProfile({
      id: user.id,
      email: user.email,
      fullName: (user.user_metadata?.full_name as string) || user.email.split("@")[0],
      companyName: (user.user_metadata?.company_name as string) || undefined,
      accountType:
        (user.user_metadata?.account_type as UserProfile["accountType"]) || "personal",
      defaultAuthorityLevel:
        (user.user_metadata?.default_authority_level as UserProfile["defaultAuthorityLevel"]) ||
        "ask_before_acting",
      onboardingCompleted: Boolean(user.user_metadata?.onboarding_completed),
      role,
      createdAt: new Date().toISOString(),
    });
  }

  // Local Demo Mode (when Supabase env vars are not yet configured)
  const cookieStore = await cookies();
  const demoUserId = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!demoUserId) return null;
  return getProfileById(demoUserId);
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireFounder(): Promise<UserProfile> {
  const user = await requireUser();
  if (user.role !== "founder" && user.role !== "operator") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
