import type { ReactNode } from "react";
import Link from "next/link";
import Navbar from "@/components/navbar";

const categories = [
  { id: "all", label: "Works" },
  { id: "books", label: "Books" },
  { id: "prints", label: "Prints" },
  { id: "illustrations", label: "Illustrations" },
  { id: "designs", label: "Designs" },
] as const;

type Category = (typeof categories)[number]["id"];

export function artCategoryFromHash(hash: string): Category {
  return categories.find(({ id }) => `#${id}` === hash)?.id ?? "all";
}

export default function ArtFrame({
  children,
  category,
  onSelectCategory,
}: {
  children: ReactNode;
  category: Category;
  onSelectCategory?: (category: Category) => void;
}) {
  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#26211e]">
      <Navbar />
      <main className="grid w-full gap-5 px-5 pb-20 pt-8 sm:px-8 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-8 md:pt-12">
        <aside aria-label="Art categories" className="md:sticky md:top-8 md:self-start">
          <ul className="flex flex-wrap gap-x-4 gap-y-0.5 md:flex-col">
            {categories.map(({ id, label }) => {
              const labelWithArrow = <><span className="mr-2" aria-hidden="true">→</span>{label}</>;
              const className = `inline-block py-1 text-left text-sm leading-tight underline-offset-4 hover:underline md:text-base ${category === id ? "font-semibold" : ""}`;
              return (
                <li key={id}>
                  {onSelectCategory ? (
                    <button type="button" aria-pressed={category === id} className={className} onClick={() => onSelectCategory(id)}>
                      {labelWithArrow}
                    </button>
                  ) : (
                    <Link href={id === "all" ? "/art" : `/art#${id}`} className={className}>
                      {labelWithArrow}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
        <div className="@container min-w-0">{children}</div>
      </main>
    </div>
  );
}
