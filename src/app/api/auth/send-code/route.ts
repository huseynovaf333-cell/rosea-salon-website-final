import { NextResponse } from "next/server";
import { createOtpCodeInSupabase } from "@/lib/roseaSupabase";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const purpose = String(body?.purpose || "register").trim();

    if (!email || !email.endsWith("@gmail.com")) {
      return NextResponse.json(
        { ok: false, message: "Düzgün @gmail.com ünvanı yazın." },
        { status: 400 }
      );
    }

    const otp = await createOtpCodeInSupabase(email, purpose);
    const code = otp?.code || String(Math.floor(100000 + Math.random() * 900000));

    return NextResponse.json({
      ok: true,
      code,
      fallbackDemo: true,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Kod göndərilə bilmədi." },
      { status: 500 }
    );
  }
}