export default function HeroContent() {
  return (
    <div className="relative z-20 mx-auto flex min-h-screen max-w-7xl items-center px-8">
      <div className="max-w-3xl">
        <div
          data-ripple
          className="hero-badge hero-glow mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2"
        >
          Digital Learning Platform
        </div>

        <h1
          data-ripple
          className="hero-title text-6xl font-bold leading-tight text-white md:text-8xl"
        >
          AthenaLib
        </h1>

        <h2 className="mt-4 text-2xl text-slate-300 md:text-3xl">
          Where Knowledge Becomes Progress.
        </h2>

        <p
          data-ripple
          className="hero-description mt-8 max-w-2xl text-lg text-slate-400"
        >
          A next-generation library platform combining resource discovery,
          learning analytics, gamification, recommendations, and community
          engagement.
        </p>

        <div className="mt-10 flex gap-4">
          <button
            type="button"
            data-ripple
            className="explore-btn rounded-xl bg-amber-500 px-8 py-4 font-semibold text-slate-950"
          >
            Explore Platform
          </button>

          <button
            type="button"
            data-ripple
            className="demo-btn rounded-xl border border-white/15 px-8 py-4 text-white"
          >
            View Demo
          </button>
        </div>
      </div>
    </div>
  );
}
