import QRCode from "qrcode";
import { getCollege, formatCollegeDate } from "@/lib/colleges";
import { appBaseUrl } from "@/lib/app-url";

type SendPassEmailParams = {
  toEmail: string;
  fullName: string;
  passCode: string;
  passToken: string;
  collegeId?: string | null;
  collegeOther?: string | null;
  rapName?: string;
};

export async function sendPassEmail({
  toEmail,
  fullName,
  passCode,
  passToken,
  collegeId,
  collegeOther,
  rapName = "MC HYDRA",
}: SendPassEmailParams) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not configured. Skipping email dispatch.");
    return { success: false, skipped: true, error: "Missing RESEND_API_KEY" };
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || "Wild Hai Bro <info@vigorspace.co>";
  const passUrl = `${appBaseUrl()}/pass/${passToken}`;
  // Inline (CID) PNG so the QR shows in Gmail/Outlook without loading remote images.
  const qrPng = await QRCode.toBuffer(passUrl, { type: "png", width: 440, margin: 2, errorCorrectionLevel: "M" });

  const collegeObj = await getCollege(collegeId).catch(() => null);
  const collegeName = collegeObj?.name || collegeOther || "Kolkata Campus";
  const venue = collegeObj?.venue || (collegeOther ? "Any Wild Hai Bro tour stop" : "Venue to be announced");
  const eventDate = collegeObj ? formatCollegeDate(collegeObj) : collegeOther ? "Walk in on any tour date" : "Date to be announced";

  const emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Wild Hai Bro Kolkata Fest Pass</title>
  <style>@media only screen and (max-width:480px){.em-outer{padding:8px 0 !important}.em-card{border-left-width:0 !important;border-right-width:0 !important;border-radius:0 !important}.em-body{padding:20px 16px !important}.em-h1{font-size:21px !important}.em-head{padding:10px 16px !important}}</style>
</head>
<body style="margin: 0; padding: 0; background-color: #0F0E0C; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #E4E1D8;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="em-outer" style="background-color: #0F0E0C; padding: 20px 10px;">
    <tr>
      <td align="center">
        <!-- Main Container Card -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="em-card" style="max-width: 540px; background-color: #171614; border: 2px solid #F0410C; border-radius: 4px; overflow: hidden; box-shadow: 0 4px 24px rgba(240,65,12,0.25);">
          
          <!-- Top Orange Banner -->
          <tr>
            <td class="em-head" style="background-color: #F0410C; padding: 12px 20px; text-align: left;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="color: #0F0E0C; font-weight: 900; font-size: 14px; letter-spacing: 2px; text-transform: uppercase;">
                    WILD HAI BRO &times; VIGOR LAUNCHPAD
                  </td>
                  <td align="right" style="color: #0F0E0C; font-weight: 700; font-size: 11px; letter-spacing: 1px;">
                    KOLKATA TOUR 2027
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Ticket Body -->
          <tr>
            <td class="em-body" style="padding: 24px 22px;">
              <p style="margin: 0 0 6px 0; color: #F0410C; font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;">
                OFFICIAL ENTRY PASS CONFIRMATION
              </p>
              
              <h1 class="em-h1" style="margin: 0 0 16px 0; color: #E4E1D8; font-size: 24px; font-weight: 900; text-transform: uppercase; line-height: 1.2;">
                YO ${fullName.toUpperCase()}, YOU&apos;RE IN THE CYPHER.
              </h1>

              <p style="margin: 0 0 20px 0; color: #A6A39D; font-size: 13px; line-height: 1.5;">
                Your campus fest pass for <strong style="color: #E4E1D8;">${collegeName}</strong> has been confirmed. Keep this email or save your ticket link. Show the QR on your pass at the Wild Hai Bro stall on event day to check in &mdash; that unlocks Phase 2 and your free sample.
              </p>

              <!-- Stub Details Box -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0F0E0C; border: 1px dashed #3D3A34; border-radius: 4px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-bottom: 8px; color: #737069; font-size: 11px; text-transform: uppercase; font-weight: 700;">PASS CODE</td>
                        <td style="padding-bottom: 8px; text-align: right; color: #F0410C; font-size: 16px; font-family: monospace; font-weight: 900; letter-spacing: 1px;">
                          ${passCode}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-bottom: 8px; color: #737069; font-size: 11px; text-transform: uppercase; font-weight: 700;">RAP PERSONA</td>
                        <td style="padding-bottom: 8px; text-align: right; color: #E4E1D8; font-size: 12px; font-weight: 700;">
                          ${rapName}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-bottom: 8px; color: #737069; font-size: 11px; text-transform: uppercase; font-weight: 700;">CAMPUS VENUE</td>
                        <td style="padding-bottom: 8px; text-align: right; color: #E4E1D8; font-size: 12px; font-weight: 600;">
                          ${venue}
                        </td>
                      </tr>
                      <tr>
                        <td style="color: #737069; font-size: 11px; text-transform: uppercase; font-weight: 700;">EVENT TIMING</td>
                        <td style="text-align: right; color: #E4E1D8; font-size: 12px; font-weight: 600;">
                          ${eventDate}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Pass QR -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="background-color: #E4E1D8; padding: 16px; border-radius: 4px;">
                    <img src="cid:pass-qr" width="200" height="200" alt="Your pass QR code" style="display: block; width: 200px; height: 200px; margin: 0 auto;">
                    <div style="margin-top: 8px; color: #0F0E0C; font-family: monospace; font-size: 12px; font-weight: 700; letter-spacing: 2px;">SHOW THIS AT THE STALL &bull; ${passCode}</div>
                  </td>
                </tr>
              </table>

              <!-- Big Orange CTA Button -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="${passUrl}" target="_blank" style="display: block; background-color: #F0410C; color: #0F0E0C; font-weight: 900; font-size: 14px; text-transform: uppercase; letter-spacing: 1.5px; text-decoration: none; padding: 14px 28px; border-radius: 2px; text-align: center; box-shadow: 0 2px 8px rgba(240,65,12,0.4);">
                      OPEN MY PASS &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Instructions / 3-Step Guide -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #211F1C; border-left: 3px solid #F0410C; padding: 12px 16px; margin-bottom: 20px;">
                <tr>
                  <td>
                    <p style="margin: 0 0 6px 0; color: #E4E1D8; font-size: 12px; font-weight: 700;">WHAT TO DO ON CAMPUS DAY:</p>
                    <p style="margin: 0 0 4px 0; color: #A6A39D; font-size: 11px; line-height: 1.4;">
                      1. Phase 1: show your pass QR at the Wild Hai Bro stall to get checked in.
                    </p>
                    <p style="margin: 0 0 4px 0; color: #A6A39D; font-size: 11px; line-height: 1.4;">
                      2. Phase 2 unlocks on your pass: share a story tagging <strong>@wildhaibro</strong> and upload the screenshot.
                    </p>
                    <p style="margin: 0; color: #A6A39D; font-size: 11px; line-height: 1.4;">
                      3. Pick your favourite Wild Stone variant, get your gift code, and collect your free sample at the counter.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Footer info -->
              <p style="margin: 0; color: #737069; font-size: 11px; text-align: center; line-height: 1.4;">
                Wild Stone &bull; Wild Hai Bro &times; Vigor Launchpad Kolkata Tour<br>
                Token: <span style="font-family: monospace;">${passToken}</span>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "WildHaiBroApp/1.0",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Your Wild Hai Bro Pass is Confirmed! [${passCode}]`,
        html: emailHtml,
        attachments: [
          { filename: "pass-qr.png", content: qrPng.toString("base64"), content_id: "pass-qr" },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Resend API error:", data);
      return { success: false, error: data.message || "Failed to dispatch email via Resend" };
    }

    return { success: true, id: data.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown email error";
    console.error("Error sending pass email:", msg);
    return { success: false, error: msg };
  }
}
