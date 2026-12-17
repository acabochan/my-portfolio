"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type PointerEvent } from "react";
import HoverWord from "@/components/HoverWord";
import { projects } from "./projects";
import styles from "./CodeGallery.module.css";

const filters = ["All", "Game Dev", "Websites", "XR", "Machine Learning"] as const;
const views = [
  { id: "grid", label: "Grid view", icon: "M3 3h7v7H3zm0 11h7v7H3zm11-11h7v7h-7zm0 11h7v7h-7z" },
  { id: "list", label: "List view", icon: "M3 4h18v2H3zm0 7h18v2H3zm0 7h18v2H3z" },
] as const;

const fillButton =
  "relative isolate inline-flex h-[50.8px] items-center justify-center overflow-hidden rounded-full border-2 border-[#d55555] text-[#d55555] after:absolute after:inset-0 after:-z-10 after:translate-y-full after:bg-[#d55555] hover:text-[#f2ede7] hover:after:translate-y-0 aria-pressed:bg-[#d55555] aria-pressed:text-[#f2ede7] focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-[ease-out] motion-safe:after:transition-transform motion-safe:after:duration-300 motion-safe:after:ease-[ease-out]";

type Project = (typeof projects)[number];

function Thumbnail({ project, sizes, className }: { project: Project; sizes: string; className: string }) {
  return (
    <>
      <Image src={project.image} alt="" fill sizes={sizes} className={className} />
      {project.video && (
        <video autoPlay muted loop playsInline aria-hidden="true" poster={project.image}
          src={project.video} className={`absolute inset-0 size-full motion-reduce:hidden ${className}`} />
      )}
    </>
  );
}

export default function CodeGallery() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [view, setView] = useState<(typeof views)[number]["id"]>("grid");
  const [preview, setPreview] = useState<{ project: Project; left: number; top: number } | null>(null);
  const visibleProjects = projects.filter((project) => filter === "All" || project.category === filter);
  const isGrid = view === "grid";

  function trackPreview(event: PointerEvent<HTMLAnchorElement>, project: Project) {
    if (event.pointerType === "touch") return;

    const { clientX, clientY } = event;
    const width = Math.min(400, window.innerWidth * 0.6);
    const height = width * 0.65;
    const right = clientX + 20;
    const left = right + width <= window.innerWidth - 8 ? right : clientX - width - 20;

    setPreview({
      project,
      left: Math.max(8, left),
      top: Math.max(8, Math.min(clientY - 80, window.innerHeight - height - 8)),
    });
  }

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Project categories" className="flex flex-wrap gap-2 sm:gap-3">
          {filters.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => {
                setFilter(option);
                setPreview(null);
              }}
              className={`${fillButton} px-4 text-[15.2px] font-medium`}
            >
              {option}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Project layout" className="flex gap-2">
          {views.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={view === id}
              onClick={() => {
                setView(id);
                setPreview(null);
              }}
              className={`${fillButton} w-[50.8px]`}
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="currentColor">
                <path d={icon} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <ul className={isGrid ? "grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3" : "divide-y divide-[#cfbdb5] border-y border-[#cfbdb5]"}>
        {visibleProjects.map((project) => {
          const external = project.link.startsWith("https://");
          return (
            <li key={project.title}>
              <Link
                href={project.link}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                onPointerEnter={isGrid ? undefined : (event) => trackPreview(event, project)}
                onPointerMove={isGrid ? undefined : (event) => trackPreview(event, project)}
                onPointerLeave={isGrid ? undefined : () => setPreview(null)}
                onPointerCancel={isGrid ? undefined : () => setPreview(null)}
                className={`group block focus-visible:outline-2 focus-visible:outline-offset-4 ${isGrid ? "" : "isolate py-5 md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(6rem,0.5fr)_minmax(0,1fr)] md:items-center md:gap-6"}`}
              >
                {isGrid && (
                  <div className="relative mb-4 aspect-[4/3] overflow-hidden rounded-md bg-[#e8dfd6]">
                    <Thumbnail
                      project={project}
                      sizes="(min-width: 1280px) 390px, (min-width: 1024px) 32vw, (min-width: 640px) 48vw, 100vw"
                      className="object-cover group-hover:blur-[2px] motion-safe:transition-[transform,filter] motion-safe:duration-300 motion-safe:group-hover:scale-105"
                    />
                  </div>
                )}
                <h2
                  aria-label={isGrid ? undefined : project.title}
                  className={`font-[Maragsa,Georgia,serif] leading-tight text-[#d55555] ${isGrid ? "text-2xl group-hover:underline" : "min-w-0 text-[2rem] font-medium lg:text-[50px]"}`}
                >
                  {isGrid ? project.title : <HoverWord text={project.title} />}
                </h2>
                <p className={isGrid ? "mb-2 mt-1 text-xs font-medium text-[#6a5550]" : "mb-2 mt-1 font-[Maragsa,Georgia,serif] text-[15px] text-[#d55555] md:my-0 md:text-center"}>
                  {project.category}
                </p>
                <div>
                  <p className={isGrid ? "text-sm leading-relaxed text-[#382d2a]" : "text-[17px] leading-relaxed text-[#d55555] md:text-right"}>
                    {project.description}
                  </p>
                  {isGrid && <p className="mt-2 text-xs text-[#6a5550]">{project.tech.join(" · ")}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {!isGrid && preview && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 w-[min(400px,60vw)]"
          style={{ left: preview.left, top: preview.top }}
        >
          <div
            key={preview.project.link}
            className={`${styles.preview} relative aspect-[20/13] overflow-hidden rounded-lg bg-[#e8dfd6] shadow-xl`}
          >
            <Thumbnail project={preview.project} sizes="(min-width: 667px) 400px, 60vw" className="object-cover" />
          </div>
        </div>
      )}
    </main>
  );
}
