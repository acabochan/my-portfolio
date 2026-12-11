import ArtFrame from "@/app/art/ArtFrame";

export default function RootedPage() {
  return (
    <ArtFrame category="designs">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#d55555]">
        First-place winner at the Tufts Producthon.
      </p>
      <h1
        className="mb-5 text-2xl font-semibold sm:text-3xl"
        style={{ fontFamily: '"Maragsa", Georgia, serif' }}
      >
        Rooted
      </h1>

      <section className="mb-8 max-w-3xl leading-relaxed">
        <p>
          Built in just 36 hours, Rooted is a platform designed to make it
          easier to find volunteer opportunities while supporting local,
          community-centered organizations. It helps people take meaningful
          action without endless scrolling by creating real connections that
          strengthen the communities they are already part of. Our team used
          competitive analysis, in-depth user interviews, and market
          validation to guide our design decisions.
        </p>
      </section>

      <video
        className="block w-full"
        controls
        preload="metadata"
        playsInline
      >
        <source src="/RootedUI.mp4" type="video/mp4" />
        Your browser does not support embedded video.
      </video>
    </ArtFrame>
  );
}
