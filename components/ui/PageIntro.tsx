export default function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-5xl font-semibold leading-[0.98] text-snow sm:text-7xl">{title}</h1>
      <div className="mt-5 max-w-xl text-lg leading-relaxed text-ash">{children}</div>
    </div>
  );
}
