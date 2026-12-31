export default function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-4xl leading-tight text-ink sm:text-6xl">{title}</h1>
      <div className="mt-5 max-w-xl text-lg leading-relaxed text-stone">{children}</div>
    </div>
  );
}
