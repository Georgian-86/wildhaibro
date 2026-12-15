"use client";

import { useEffect } from "react";
import { savePassToken } from "@/lib/saved-pass";

/** Saves this pass on the device so the "My pass" button can find it later. */
export function RememberPass({ token }: { token: string }) {
  useEffect(() => savePassToken(token), [token]);
  return null;
}
