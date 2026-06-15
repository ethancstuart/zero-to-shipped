import { describe, expect, it } from "vitest";
import {
  formatSupabaseError,
  isSupabaseTransientError,
} from "@/lib/supabase/errors";

describe("Supabase error helpers", () => {
  it("recognizes Cloudflare 522 HTML responses as transient Supabase errors", () => {
    const error = new Error(`<!DOCTYPE html>
<title>supabase.co | 522: Connection timed out</title>
<span>Cloudflare</span>`);

    expect(isSupabaseTransientError(error)).toBe(true);
    expect(formatSupabaseError(error)).toBe(
      "Supabase upstream returned Cloudflare 522 Connection timed out",
    );
  });

  it("recognizes query timeout errors as transient", () => {
    expect(
      isSupabaseTransientError(
        new Error("weekly digest release query timed out after 4000ms"),
      ),
    ).toBe(true);
  });
});
