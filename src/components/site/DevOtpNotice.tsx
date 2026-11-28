/** Local-only preview so testers don't need access to the API console. */
export function DevOtpNotice({ code }: { code?: string }) {
  if (!import.meta.env.DEV || !code) return null;

  return (
    <p className="rounded-2xl border border-dashed border-lilac bg-secondary/60 p-3 text-xs text-muted-foreground">
      Local dev only — your verification code is{" "}
      <strong className="font-mono text-sm tracking-[0.25em] text-foreground">{code}</strong>
    </p>
  );
}
