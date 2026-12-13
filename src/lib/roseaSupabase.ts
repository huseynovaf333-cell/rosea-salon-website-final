import { supabase, isSupabaseConfigured } from "./supabase";

export { isSupabaseConfigured };

export interface BookingRow {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  branch: string;
  guests_count: number;
  guests_details: unknown;
  final_price: number;
  earned_points: number;
  discounts_applied: unknown;
  student_doc_name: string;
  student_card_image: string;
  student_card_status: string;
  student_card_note: string;
  status: string;
  cancel_reason: string;
  reminder_24h_sent: boolean;
  created_at?: string;
}

export interface ProfileRow {
  id: string;
auth_user_id?: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string;
  bonus_points: number;
  vip_tier: string;
  avatar_url: string;
  preset_id: string;
  bio_note: string;
  student_doc_name: string;
  student_verified_photo: string;
  student_card_status: string;
  student_card_note: string;
}

export async function uploadPublicFile(
  bucket: "avatars" | "student-cards",
  filePath: string,
  fileOrBlob: File | Blob
): Promise<string | null> {
  if (!supabase) return null;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, fileOrBlob, {
      upsert: true,
      contentType: fileOrBlob.type,
    });

  if (error) {
    console.error(`Storage upload error (${bucket}):`, error.message);
    return null;
  }

  // Avatar Public, tələbə kartı Private saxlanılır.
  if (bucket === "student-cards") {
    return filePath;
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
  return data.publicUrl ?? null;
}

export async function fetchBookingsFromSupabase(): Promise<BookingRow[] | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching bookings:", error.message);
    return null;
  }

  return (data as BookingRow[]) ?? [];
}

export async function upsertBookingToSupabase(row: BookingRow): Promise<boolean> {
  if (!supabase) return false;

  const { error } = await supabase
    .from("bookings")
    .insert(row);

  if (error) {
    console.error("Error inserting booking:", error.message);
    return false;
  }

  return true;
}

export async function fetchProfileByEmailFromSupabase(
  email: string
): Promise<ProfileRow | null> {
  if (!supabase || !email.trim()) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) {
    console.error("Error fetching profile:", error.message);
    return null;
  }

  return (data as ProfileRow) ?? null;
}

export async function upsertProfileToSupabase(row: ProfileRow): Promise<boolean> {
  if (!supabase) return false;

  const normalized: ProfileRow = {
    ...row,
    email: row.email.trim().toLowerCase(),
  };

  const { error } = await supabase
    .from("profiles")
    .upsert(normalized, { onConflict: "id" });

  if (error) {
    console.error("Error upserting profile:", error.message);
    return false;
  }

  return true;
}
export interface NotificationRow {
  id: string;
  recipient_email: string;
  title: string;
  message: string;
  channel: string;
  status: string;
  created_at?: string;
}

export async function createOtpCodeInSupabase(
  email: string,
  purpose = "booking"
): Promise<{ code: string; expiresAt: string } | null> {
  if (!supabase || !email.trim()) return null;

  const normalizedEmail = email.trim().toLowerCase();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { error } = await supabase.from("otp_verifications").insert({
    email: normalizedEmail,
    code,
    purpose,
    expires_at: expiresAt,
    verified: false,
  });

  if (error) {
    console.error("OTP create error:", error.message);
    return null;
  }

  return { code, expiresAt };
}

export async function verifyOtpCodeInSupabase(
  email: string,
  code: string
): Promise<boolean> {
  if (!supabase || !email.trim() || !code.trim()) return false;

  const normalizedEmail = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("otp_verifications")
    .select("id, expires_at")
    .eq("email", normalizedEmail)
    .eq("code", code.trim())
    .eq("verified", false)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return false;

  const { error: updateError } = await supabase
    .from("otp_verifications")
    .update({ verified: true })
    .eq("id", data.id);

  return !updateError;
}

export async function createNotificationInSupabase(
  row: Omit<NotificationRow, "created_at">
): Promise<boolean> {
  if (!supabase) return false;

  const { error } = await supabase.from("notifications").insert({
    ...row,
    recipient_email: row.recipient_email.trim().toLowerCase(),
  });

  if (error) {
    console.error("Notification insert error:", error.message);
    return false;
  }

  return true;
}

export async function fetchNotificationsFromSupabase(
  email?: string
): Promise<NotificationRow[]> {
  if (!supabase) return [];

  let query = supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (email && email.trim()) {
    query = query.eq("recipient_email", email.trim().toLowerCase());
  }

  const { data, error } = await query;
  if (error) {
    console.error("Notifications fetch error:", error.message);
    return [];
  }

  return (data as NotificationRow[]) ?? [];
}
export interface AdminLogRow {
  id: string;
  type: string;
  title: string;
  detail: string;
  timestamp_label: string;
  created_at?: string;
}

export async function createAdminLogInSupabase(
  row: Omit<AdminLogRow, "created_at">
): Promise<boolean> {
  if (!supabase) return false;

  const { error } = await supabase.from("admin_logs").insert(row);
  if (error) {
    console.error("Admin log insert error:", error.message);
    return false;
  }

  return true;
}

export async function fetchAdminLogsFromSupabase(): Promise<AdminLogRow[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("admin_logs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin logs fetch error:", error.message);
    return [];
  }

  return (data as AdminLogRow[]) ?? [];
}

export function parseBookingDateTime(
  dateStr?: string,
  timeStr?: string
): Date | null {
  if (!dateStr) return null;
  const cleanDate = dateStr.trim();
  const cleanTime = (timeStr || "09:00").trim();
  const combined = new Date(`${cleanDate}T${cleanTime}:00`);
  if (!Number.isNaN(combined.getTime())) return combined;

  const fallback = new Date(`${cleanDate} ${cleanTime}`);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function isWithinNext24Hours(targetDate: Date | null): boolean {
  if (!targetDate) return false;
  const diffMs = targetDate.getTime() - Date.now();
  return diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000;
}
export async function deleteBookingFromSupabase(id: string): Promise<boolean> {
  if (!supabase || !id.trim()) return false;

  const { error } = await supabase.from("bookings").delete().eq("id", id);
  if (error) {
    console.error("Error deleting booking:", error.message);
    return false;
  }

  return true;
}