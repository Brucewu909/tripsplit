import Image from "next/image";
import { HomeActions } from "@/components/HomeActions";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=2400&q=80"
          alt="Mountain lake at dawn"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a2f2c]/92 via-[#0f4a45]/72 to-[#12352f]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a241f]/80 via-transparent to-[#0a241f]/25" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 sm:py-8">
        <header className="animate-rise flex items-center justify-between text-white">
          <p className="brand-mark text-2xl font-semibold sm:text-3xl">
            TripSplit
          </p>
          <p className="hidden text-sm text-white/75 sm:block">
            Fewer transfers. Clearer balances.
          </p>
        </header>

        <section className="mt-10 grid flex-1 items-center gap-10 lg:mt-0 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="max-w-xl text-white">
            <h1 className="brand-mark animate-rise text-5xl font-semibold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              TripSplit
            </h1>
            <p className="animate-rise-delay mt-5 max-w-md text-lg leading-relaxed text-white/85 sm:text-xl">
              Log shared trip costs, snap a receipt if you want, then settle who
              owes whom in one clean pass.
            </p>
            <div className="animate-rise-delay-2 mt-8 hidden gap-3 text-sm text-white/70 sm:flex">
              <span>Create</span>
              <span aria-hidden>·</span>
              <span>Join</span>
              <span aria-hidden>·</span>
              <span>Calculate</span>
            </div>
          </div>

          <div className="animate-rise-delay-2 animate-drift lg:justify-self-end">
            <HomeActions />
          </div>
        </section>
      </div>
    </main>
  );
}
