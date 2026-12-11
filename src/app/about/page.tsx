"use client";
import React, { useState, useEffect, useRef } from "react";
import Navbar from "@/components/navbar";
import Image from "next/image";
import CurriculumVitae from "./CurriculumVitae";

export default function About() {
  const sections = [
    {
      id: 1,
      title: "01. INTRO",
      content: (
        <div className="space-y-4">
          <p>
            Hi, I’m <span className="text-[#d55555]">Andrea “Andie” Cabochan</span> (she/her).
            I study computer science and fine arts at Tufts University. My technical work
            focuses on <span className="text-[#d55555]">computer graphics</span>,{" "}
            <span className="text-[#d55555]">XR</span>, and{" "}
            <span className="text-[#d55555]">interactive software</span>.
          </p>
          <p>
            I’ve built a C++ and OpenGL renderer, spatial interfaces for Apple Vision Pro,
            and gameplay tools in Unity. I enjoy working on how these systems respond to
            input, from hand tracking in XR to real-time feedback in games.
          </p>
        </div>
      ),
    },
    {
      id: 2,
      title: "02. ARTIST STATEMENT",
      content: (
        <div className="space-y-4">
          <p>
            Andrea “Andie” Cabochan is a multidisciplinary artist and creative technologist
            pursuing degrees in Fine Arts and Computer Science at Tufts University and the
            School of the Museum of Fine Arts. Her practice spans illustration, printmaking,
            book arts, digital media, and interactive art.
          </p>
          <p>
            Storytelling is at the heart of Andie’s practice. Drawing from her experiences
            as a Filipino lesbian woman, her work explores the intersections of cultural
            identity, queerness, womanhood, and belonging. She finds inspiration in personal
            memories, everyday objects, conversations, mythology, and cultural belief systems,
            often transforming familiar experiences into imaginative worlds. Her work
            navigates the space between reality and fantasy, balancing vulnerability with
            humor, playfulness, and curiosity.
          </p>
          <p>
            With a background in both fine arts and computer science, Andie approaches
            technology as an extension of her artistic practice. She experiments with the
            intersections of traditional craftsmanship and digital processes, exploring
            how different mediums can shape the way stories are told and experienced.
          </p>
          <p>
            Through her work, Andie seeks to better understand the experiences that have
            shaped her while examining how individual narratives connect to larger cultural
            and collective experiences. Ultimately, she aims to create work that feels
            deeply personal yet leaves room for others to recognize pieces of themselves
            within it.
          </p>
        </div>
      ),
    },
    {
      id: 3,
      title: "03. EDUCATION",
      content: (
        <ul className="space-y-2">
          <li>B.F.A. — School of the Museum of Fine Arts at Tufts University, Boston, Massachusetts, Expected March 2027</li>
          <li>B.A. — Tufts University, Medford, Massachusetts, Computer Science, Expected March 2027</li>
        </ul>
      ),
    },
    {
      id: 4,
      title: "04. CV",
      content: <CurriculumVitae />,
    },
    {
      id: 5,
      title: "05. SKILLS",
      content: (
        <div className="space-y-6">
          <section>
            <h4 className="mb-2 font-[Maragsa,Georgia,serif] text-xl text-[#d55555]">Programming &amp; Development</h4>
            <ul>
              <li>C++, C, Java, JavaScript / TypeScript, Python, MATLAB, Tailwind CSS, SQL</li>
              <li>React, Next.js, Unity (C#), Swift, Xcode, Git</li>
            </ul>
          </section>
          <section>
            <h4 className="mb-2 font-[Maragsa,Georgia,serif] text-xl text-[#d55555]">Machine Learning</h4>
            <ul>
              <li>Python (TensorFlow, NumPy, scikit-learn)</li>
              <li>Deep learning architectures: CNN, LSTM, CNN-LSTM</li>
              <li>Classical ML models: Logistic Regression, Random Forest, Gradient Boosting</li>
              <li>Feature engineering &amp; preprocessing workflows</li>
              <li>Model training, evaluation, and experimentation</li>
            </ul>
          </section>
          <section>
            <h4 className="mb-2 font-[Maragsa,Georgia,serif] text-xl text-[#d55555]">Graphics &amp; Interactive</h4>
            <ul>
              <li>OpenGL, shader programming (HLSL basics), real-time lighting, XR prototyping, TouchDesigner</li>
            </ul>
          </section>
          <section>
            <h4 className="mb-2 font-[Maragsa,Georgia,serif] text-xl text-[#d55555]">Design &amp; Tools</h4>
            <ul>
              <li>UI/UX design, visual systems, prototyping &amp; iteration</li>
              <li>Figma, Blender, Maya, Houdini, Substance Painter</li>
              <li>Adobe Creative Suite (Photoshop, Illustrator, After Effects, Premiere Pro, Indesign)</li>
            </ul>
          </section>
        </div>
      ),
    },
  ];

  const [openSection, setOpenSection] = useState<number | null>(null);

  const toggleSection = (section: number) => {
    setOpenSection(openSection === section ? null : section);
  };

const canvasRef = useRef<HTMLCanvasElement | null>(null);
const drawing = useRef(false);

useEffect(() => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const gridSize = 20;

  const draw = (e: MouseEvent) => {
    if (!drawing.current) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const x = Math.floor(mouseX / gridSize) * gridSize;
    const y = Math.floor(mouseY / gridSize) * gridSize;

    ctx.fillStyle = "#d55555";
    ctx.fillRect(x, y, gridSize, gridSize);
  };

  const startDrawing = (e: MouseEvent) => {
    drawing.current = true;
    draw(e);
  };

  const endDrawing = () => {
    drawing.current = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  canvas.addEventListener("mousedown", startDrawing);
  canvas.addEventListener("mouseup", endDrawing);
  canvas.addEventListener("mouseleave", endDrawing);
  canvas.addEventListener("mousemove", draw);

  const resize = () => {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  return () => {
    canvas.removeEventListener("mousedown", startDrawing);
    canvas.removeEventListener("mouseup", endDrawing);
    canvas.removeEventListener("mouseleave", endDrawing);
    canvas.removeEventListener("mousemove", draw);
    window.removeEventListener("resize", resize);
  };
}, []);

  return (
    <div
      style={{
        backgroundColor: "#f2ede7",
        minHeight: "100vh",
        fontFamily: "'Maragsa', serif", // titles/labels default
      }}
    >
      <Navbar />
      <main className="md:flex md:h-[calc(100vh-80px)]">
        {/* Left side */}
        <div className="relative h-72 overflow-hidden md:h-auto md:w-[40%]">
          <Image
            src="/me.jpg"
            alt="Photo of Andrea"
            fill
            style={{ objectFit: "cover", objectPosition: "center" }}
          />
          <canvas
            ref={canvasRef}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "auto",
              cursor: "crosshair",
            }}
          />
        </div>

        {/* Right side */}
        <div className="px-5 py-8 md:w-[60%] md:overflow-y-auto md:px-8 md:py-12 lg:px-16">
          <div style={{ maxWidth: "750px" }}>
            {sections.map((section) => (
              <div key={section.id} style={{ marginBottom: "2rem" }}>
                <button
                  type="button"
                  aria-expanded={openSection === section.id}
                  aria-controls={`about-section-${section.id}`}
                  onClick={() => toggleSection(section.id)}
                  style={{
                    display: "flex",
                    width: "100%",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    padding: "1rem 0",
                  }}
                >
                  <span
                    className="text-left text-2xl sm:text-4xl"
                    style={{
                      color: "#d55555",
                      margin: 0,
                      fontWeight: "normal",
                      minHeight: "2.5rem",
                      letterSpacing: "0.02em",
                      fontFamily: "'Maragsa', serif", // ensure title stays Maragsa
                    }}
                  >
                    {section.title}
                  </span>
                  <span
                    style={{
                      marginLeft: "1rem",
                      flexShrink: 0,
                      transform:
                        openSection === section.id
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                      transition: "transform 0.3s ease",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Image
                      src="/arrow.png"
                      alt=""
                      width={40}
                      height={40}
                      priority
                    />
                  </span>
                </button>

<div
  id={`about-section-${section.id}`}
  inert={openSection !== section.id}
  style={{
    maxHeight: openSection === section.id ? (section.id === 4 ? undefined : "2000px") : "0",
    overflow: "hidden",
    transition: "max-height 0.35s ease",
    paddingLeft: "1rem",
  }}
>
<div
  className="pretty-scroll"
  style={{
    padding: "1rem 0",
    color: "#666",
    fontSize: "1.05rem",
    lineHeight: "1.65",
    fontFamily: "'DM Sans', sans-serif",
    letterSpacing: "0.01em",
    maxHeight: section.id === 4 ? undefined : "520px",
    overflowY: "auto",
    paddingRight: "0.75rem",
  }}
>
  {section.content}
</div>
            </div>
              </div>
            ))}
            <nav aria-label="Social media" className="flex flex-wrap gap-2 text-[#d55555]">
              <a href="https://github.com/acabochan8/85" aria-label="GitHub" className="grid size-10 place-items-center rounded-full hover:bg-[#d55555]/10">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
                </svg>
              </a>
              <a href="https://www.linkedin.com/in/andreacabochan/" aria-label="LinkedIn" className="grid size-10 place-items-center rounded-full hover:bg-[#d55555]/10">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
              <rect x="2" y="9" width="4" height="12"></rect>
              <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </a>
              <a href="https://www.instagram.com/_duendie/" aria-label="Instagram" className="grid size-10 place-items-center rounded-full hover:bg-[#d55555]/10">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
            </nav>
          </div>
        </div>
      </main>
    </div>
  );
}
