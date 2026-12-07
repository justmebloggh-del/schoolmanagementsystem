"use client";

// Catches errors thrown by the root layout itself (fonts, ThemeProvider,
// etc.) — this replaces the whole root layout when active, so it can't
// depend on anything the root layout provides. Inline styles only, no
// Tailwind/Toaster/ThemeProvider dependency, on purpose.
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
          padding: "24px",
          background: "#f4f3ee",
          color: "#1c211d",
        }}
      >
        <div style={{ maxWidth: "28rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "8px" }}>
            Gaffer hit an unexpected error
          </h1>
          <p style={{ color: "#52594f", marginBottom: "16px" }}>
            Your data is safe. Try again, or reload the page.
          </p>
          {error.digest ? (
            <p style={{ fontFamily: "monospace", fontSize: "0.75rem", color: "#7d8276", marginBottom: "16px" }}>
              Ref: {error.digest}
            </p>
          ) : null}
          <button
            onClick={unstable_retry}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #c4c2b3",
              background: "#ffffff",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
