"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import ArtFrame, { artCategoryFromHash } from "./ArtFrame";
import { projects } from "./projects";

function subscribeToCategory(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export default function ArtGallery() {
  const category = useSyncExternalStore(
    subscribeToCategory,
    () => artCategoryFromHash(window.location.hash),
    () => "all" as const,
  );
  const [selected, setSelected] = useState<(typeof projects)[number] | null>(null);
  const imageDialog = useRef<HTMLDialogElement>(null);
  const thumbnailClass = "relative block w-full overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2";
  const visibleProjects = projects.filter((project) => (
    category === "all" ? !project.categoryOnly : project.category === category
  ));

  const orderedProjects = category === "all"
    ? [
        ...visibleProjects.filter((project) => project.category === "books"),
        ...visibleProjects.filter((project) => project.category !== "books"),
      ]
    : visibleProjects;

  return (
    <ArtFrame category={category} onSelectCategory={(id) => { window.location.hash = id; }}>
      <div className="columns-1 gap-3 @min-[20rem]:columns-2 @min-[50rem]:columns-3 sm:gap-4">
        {orderedProjects.map((project) => {
          const thumbnail = (
            <Image
              src={project.image}
              alt=""
              width={project.width}
              height={project.height}
              sizes="(min-width: 1040px) calc((100vw - 17rem) / 3), (min-width: 768px) calc((100vw - 16rem) / 2), (min-width: 360px) 50vw, 100vw"
              className="h-auto w-full group-hover:blur-[2px] group-has-[:focus-visible]:blur-[2px] motion-safe:transition-[filter] motion-safe:duration-300"
            />
          );

          return (
            <figure
              key={project.image}
              className="group relative isolate mb-3 break-inside-avoid overflow-hidden sm:mb-4"
            >
              {project.link ? (
                <Link
                  href={project.link}
                  aria-label={project.title}
                  className={thumbnailClass}
                >
                  {thumbnail}
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={project.title ?? project.alt}
                  aria-haspopup="dialog"
                  className={thumbnailClass}
                  onClick={() => {
                    setSelected(project);
                    imageDialog.current?.showModal();
                  }}
                >
                  {thumbnail}
                </button>
              )}
              {project.title && (
                <figcaption className="pointer-events-none absolute inset-0 flex items-end bg-[#f2ede7]/70 p-3 text-left text-[#d55555] opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 motion-safe:transition-opacity motion-safe:duration-200 sm:p-[18px]">
                  <p className="font-[Maragsa,Georgia,serif] text-base leading-tight sm:text-lg">{project.title}</p>
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>
      <dialog
        ref={imageDialog}
        aria-label={selected?.title ?? "Artwork preview"}
        onClose={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto max-h-[calc(100dvh-8rem)] max-w-[calc(100%-2rem)] overflow-visible bg-transparent p-0 backdrop:bg-[#faf7f2]/95"
      >
        <button
          type="button"
          aria-label="Close image"
          onClick={() => imageDialog.current?.close()}
          className="fixed right-5 top-5 grid size-10 place-items-center rounded-full border border-[#d55555] bg-[#faf7f2] text-2xl leading-none text-[#d55555] transition-colors hover:bg-[#d55555] hover:text-[#faf7f2] focus-visible:outline-2 focus-visible:outline-offset-2 sm:right-8"
        >
          <span aria-hidden="true">×</span>
        </button>
        {selected && (
          <Image
            src={selected.image}
            alt={selected.alt ?? selected.title ?? "Untitled artwork"}
            width={selected.width}
            height={selected.height}
            sizes="100vw"
            className="h-auto max-h-[calc(100dvh-8rem)] w-auto max-w-full object-contain"
          />
        )}
      </dialog>
    </ArtFrame>
  );
}
