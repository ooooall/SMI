export default function AuthLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.2),transparent_30%),radial-gradient(circle_at_bottom,rgba(22,163,74,0.14),transparent_28%)]" />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}
