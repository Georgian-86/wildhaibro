import { OptionsClient } from "./OptionsClient";
import { getColleges } from "@/lib/colleges";

export const dynamic = "force-dynamic";

export default async function OptionsPage() {
  const colleges = await getColleges().catch(() => []);
  return <OptionsClient colleges={colleges} />;
}
