import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const {
      toEmail,
      customerName,
      bookingId,
      branch,
      finalPrice,
      earnedPoints,
      summaryText,
    } = await req.json();

    if (!toEmail || !toEmail.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "E-poçt ünvanı yanlışdır." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !fromEmail) {
      return NextResponse.json(
        { ok: false, error: "E-poçt xidməti konfiqurasiya edilməyib." },
        { status: 500 }
      );
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: "ROSĒA — Rezervasiya təsdiqi",
        html: `
          <h2>Rezervasiyanız təsdiqləndi!</h2>
          <p>Salam, ${customerName}!</p>
          <p>${summaryText}</p>
          <p>Filial: ${branch}</p>
          <p>Yekun qiymət: ${finalPrice} AZN</p>
          <p>Bonus xallar: +${earnedPoints}</p>
          <p>Rezervasiya nömrəsi: ${bookingId}</p>
          <p>ROSĒA-ya xoş gəlmisiniz!</p>
        `,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { ok: false, error: result.message || "E-poçt göndərilmədi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Server xətası." },
      { status: 500 }
    );
  }
}