import { supabase } from "./supabaseBrowser";

export async function getMyRole(): Promise<"admin" | "student" | null> {
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr) return null;
  if (!userData.user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  if (error) return null;
  return data.role;
}