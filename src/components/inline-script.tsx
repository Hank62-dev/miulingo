"use client";

/**
 * Runs an inline script during HTML parsing on hard loads, without React's dev warning
 * about rendering <script> on the client (see Next.js "Preventing flash before hydration").
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
