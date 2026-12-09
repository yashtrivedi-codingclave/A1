export const instant = false;

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-6xl font-bold text-[var(--navy-900)]">404</h1>
      <p className="text-lg text-[var(--muted-foreground)]">Page not found.</p>
      <a
        href="/"
        className="mt-2 inline-flex items-center rounded-lg bg-[var(--navy-900)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
      >
        Go home
      </a>
    </div>
  );
}
