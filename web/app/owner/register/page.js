export default function OwnerRegisterPlaceholder() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-6">
      <section className="max-w-md rounded-3xl bg-white p-10 text-center shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Venue owners</p>
        <h1 className="mt-4 font-display text-4xl text-emerald">A place for your venue.</h1>
        <p className="mt-4 text-sm leading-6 text-muted">
          Owner registration is available through the owner option on the account creation page.
          Venue setup will arrive in a later module.
        </p>
        <a
          href="/register"
          className="mt-7 inline-flex rounded-xl bg-emerald px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-light"
        >
          Create an owner account
        </a>
      </section>
    </main>
  );
}
