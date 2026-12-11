import { Mascot } from "@/components/mascot/mascot";

export function ComingSoon({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="card mx-auto flex max-w-xl flex-col items-center p-10 text-center">
      <Mascot mood="thinking" size={140} />
      <h1 className="mt-4 font-display text-3xl font-extrabold">{title}</h1>
      <p className="mt-2 text-ink-soft">{desc}</p>
      <span className="chip mt-5 bg-gold-soft">Sắp ra mắt</span>
    </div>
  );
}
