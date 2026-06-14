import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { generateEmailUnsubscribeToken } from "@/lib/email/tokens";
import { emailWrapper, emailButton } from "@/lib/email/templates";

const PUBLIC_SITE_URL = "https://zerotoship.app";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: waitlistUsers } = await supabase
    .from("waitlist")
    .select("email");

  if (!waitlistUsers || waitlistUsers.length === 0) {
    return NextResponse.json({ sent: 0 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent = 0;

  for (const user of waitlistUsers) {
    const unsubToken = generateEmailUnsubscribeToken(user.email);
    const unsubUrl = `${PUBLIC_SITE_URL}/api/unsubscribe?token=${unsubToken}&type=email`;

    try {
      await resend.emails.send({
        from: "Ethan Stuart <ethan@prototypestudio.dev>",
        to: user.email,
        subject: "Prototype Studio is live",
        html: emailWrapper(
          `<p>Six months ago I told a handful of people I was going to build a course that teaches non-engineers to ship real software with AI tools. Today that course is live.</p>

            <p><strong>Prototype Studio is open.</strong> → <a href="${PUBLIC_SITE_URL}?utm_source=waitlist&utm_medium=email&utm_campaign=launch" style="color: #6366f1;">zerotoship.app</a></p>

            <p>Here's what you're getting:</p>
            <ul>
              <li>16 modules from setup to shipped capstone</li>
              <li>Hands-on builds, not lectures — every module produces something you can point to</li>
              <li>Role-specific learning paths for PMs, Project Managers, BAs, and BI Engineers</li>
              <li>XP, streaks, badges, and a skill tree</li>
              <li>A certificate of completion when you're done</li>
              <li>Everything published is free during the public launch</li>
            </ul>

            <p>If you want to start right now without committing to anything:</p>

            <p style="text-align: center;">
              ${emailButton("Start Building Free", `${PUBLIC_SITE_URL}/learn/setup-and-first-build?utm_source=waitlist&utm_medium=email&utm_campaign=launch`, { large: true })}
            </p>

            <p>You'll build a working web app from a natural language prompt in the first module. That's how you know the method works before you invest more time.</p>

            <p>I'll keep improving the curriculum from real launch feedback, so if something is confusing or breaks, reply to this email. I read every response personally.</p>

            <p>Thank you for waiting.</p>

            <p>— Ethan</p>

            <p style="font-size: 13px; color: #888;">PS: Launch-day feedback is the most valuable feedback I'll get.</p>`,
          {
            unsubscribeUrl: unsubUrl,
            footerNote: "You're receiving this because you signed up for the Prototype Studio waitlist.",
          }
        ),
      });
      sent++;
    } catch {
      // Continue with remaining emails
    }
  }

  return NextResponse.json({ sent, total: waitlistUsers.length });
}
