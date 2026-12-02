import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms & Conditions | Wild Hai Bro" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated="2 December 2026">
      <section>
        <h2>1. The activation</h2>
        <p>Wild Hai Bro is a college campus activation organised by Wild Stone in partnership with Vigor Launchpad across selected Kolkata campuses. By registering you agree to these terms.</p>
      </section>
      <section>
        <h2>2. Eligibility</h2>
        <ul>
          <li>You must be 18 or older and currently studying at a participating Kolkata campus.</li>
          <li>One pass per person. Duplicate or false registrations may be cancelled.</li>
        </ul>
      </section>
      <section>
        <h2>3. Passes and entry</h2>
        <p>Your digital pass is personal and non-transferable. Show the QR code at the gate. Dates, venues and timings are subject to campus approvals and may change.</p>
      </section>
      <section>
        <h2>4. Story submissions and rewards</h2>
        <ul>
          <li>To qualify for rewards, post an Instagram story during the event tagging @wildhaibro and submit screenshots through your pass link.</li>
          <li>Submissions are reviewed by the organisers. Rewards are limited, subject to availability and awarded at the organisers&apos; discretion.</li>
          <li>Fake, edited or reused screenshots will be disqualified.</li>
        </ul>
      </section>
      <section>
        <h2>5. Content</h2>
        <p>By submitting a story you allow the organisers to display it, with your Instagram handle, on campaign channels. Do not submit content you do not own or that is offensive or unlawful.</p>
      </section>
      <section>
        <h2>6. Changes and contact</h2>
        <p>The organisers may modify or cancel the activation. Questions: <a href="mailto:info@vigorspace.co">info@vigorspace.co</a>.</p>
      </section>
    </LegalPage>
  );
}
