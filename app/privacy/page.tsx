import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy Notice | Wild Hai Bro" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Notice" updated="2 December 2026">
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Registration details: name, email, phone/WhatsApp number, college, year of study and Instagram handle.</li>
          <li>Your fragrance preference and generated rap name.</li>
          <li>Story screenshots you upload for verification.</li>
        </ul>
      </section>
      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To issue and email your event pass.</li>
          <li>To verify story submissions and distribute rewards.</li>
          <li>To send event updates, only if you opted in.</li>
        </ul>
      </section>
      <section>
        <h2>Who handles it</h2>
        <p>Your data is stored with our infrastructure providers (Supabase for the database and file storage, Vercel for hosting, Resend for email). We do not sell your data.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>You can ask us to access, correct or delete your data, or withdraw marketing consent, at any time by writing to <a href="mailto:info@vigorspace.co">info@vigorspace.co</a>.</p>
      </section>
    </LegalPage>
  );
}
