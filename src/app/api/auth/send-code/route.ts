import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let insertedId: string | null = null;

  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const purpose = String(body?.purpose || "register").trim();

    if (!email.endsWith("@gmail.com")) {
      return NextResponse.json(
        { ok: false, message: "Düzgün Gmail ünvanı daxil edin." },
        { status: 400 }
      );
    }

    if (!["register", "booking", "reset"].includes(purpose)) {
      return NextResponse.json(
        { ok: false, message: "Təsdiq məqsədi yanlışdır." },
        { status: 400 }
      );
    }

    if (!supabaseAdmin) {
      throw new Error("Supabase server bağlantısı qurulmayıb.");
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !fromEmail) {
      throw new Error("Resend konfiqurasiyası yoxdur.");
    }

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { data, error } = await supabaseAdmin
      .from("otp_verifications")
      .insert({
        email,
        code,
        purpose,
        expires_at: expiresAt,
        verified: false,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "OTP bazaya yazılmadı.");
    }

    insertedId = data.id;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "ROSĒA — Təsdiq kodunuz",
        html: `
          <div style="font-family:Arial,sans-serif;padding:24px;color:#183A32">
            <h2>ROSĒA</h2>
            <p>Gmail ünvanınızı təsdiqləmək üçün kodunuz:</p>
            <h1 style="letter-spacing:8px">${code}</h1>
            <p>Bu kod 10 dəqiqə ərzində etibarlıdır.</p>
            <p>Əgər bu əməliyyatı siz etməmisinizsə, bu məktubu nəzərə almayın.</p>
          </div>
        `,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Email göndərilmədi.");
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (insertedId && supabaseAdmin) {
      await supabaseAdmin
        .from("otp_verifications")
        .delete()
        .eq("id", insertedId);
    }

    console.error("OTP send error:", error);

    return NextResponse.json(
      { ok: false, message: "Təsdiq kodu göndərilə bilmədi." },
      { status: 500 }
    );
  }
}