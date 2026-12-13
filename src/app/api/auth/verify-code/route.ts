import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const email = String(body?.email || "").trim().toLowerCase();
    const code = String(body?.code || "").trim();
    const purpose = String(body?.purpose || "register").trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { ok: false, message: "Email və 6 rəqəmli kodu düzgün daxil edin." },
        { status: 400 }
      );
    }

    if (!supabaseAdmin) {
      throw new Error("Supabase server bağlantısı yoxdur.");
    }

    const { data, error } = await supabaseAdmin
      .from("otp_verifications")
      .select("id")
      .eq("email", email)
      .eq("code", code)
      .eq("purpose", purpose)
      .eq("verified", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { ok: false, message: "Kod yanlışdır və ya vaxtı bitib." },
        { status: 400 }
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("otp_verifications")
      .update({ verified: true })
      .eq("id", data.id);

    if (updateError) throw updateError;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("OTP verification error:", error);

    return NextResponse.json(
      { ok: false, message: "Kod təsdiqlənə bilmədi." },
      { status: 500 }
    );
  }
}