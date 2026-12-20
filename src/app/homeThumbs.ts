// Small web versions of project images, used only on the homepage canvas
// (the originals are up to 33 MB each). Generated from public/; a project
// that isn't listed here falls back to its full-size image.
export const homeThumbs: Record<string, string> = {
  "/images/ASL_ABC.png": "/images/home/images-asl_abc.webp",
  "/images/Andrea_Cover.jpeg": "/images/home/images-andrea_cover.webp",
  "/images/LGBTQ.png": "/images/home/images-lgbtq.webp",
  "/images/Play2Learn.png": "/images/home/images-play2learn.webp",
  "/images/ThankYou.jpg": "/images/home/images-thankyou.webp",
  "/images/WIT.png": "/images/home/images-wit.webp",
  "/images/angio.png": "/images/home/images-angio.webp",
  "/images/cover.png": "/images/home/images-cover.webp",
  "/images/dolls_thumbnail.gif": "/images/home/images-dolls_thumbnail.webp",
  "/images/extra-lives/open-call.webp": "/images/home/images-extra-lives-open-call.webp",
  "/images/goodsam.png": "/images/home/images-goodsam.webp",
  "/images/im-busog/thumbnail.webp": "/images/home/images-im-busog-thumbnail.webp",
  "/images/matlab.png": "/images/home/images-matlab.webp",
  "/images/peach_mango_pie.gif": "/images/home/images-peach_mango_pie.webp",
  "/images/procedural-voyage/poster.jpg": "/images/home/images-procedural-voyage-poster.webp",
  "/images/root.png": "/images/home/images-root.webp",
  "/images/sigarilyo.gif": "/images/home/images-sigarilyo.webp",
  "/images/trial.png": "/images/home/images-trial.webp",
  "/pie-dev.png": "/images/home/pie-dev.webp",
  "/images/illustrations/tagay-artwork.webp": "/images/home/images-illustrations-tagay-artwork.webp",
};

export const homeThumb = (src: string) => homeThumbs[src] ?? src;
