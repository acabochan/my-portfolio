"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [nameHovered, setNameHovered] = useState(false);
  const [buttonPositions, setButtonPositions] = useState({
    art: { x: 0, y: 0 },
    code: { x: 0, y: 0 },
    about: { x: 0, y: 0 },
    resume: { x: 0, y: 0 }
  });

  const pathname = usePathname();

  const toggleMenu = () => setIsOpen(!isOpen);

  const isActive = (section: string) => {
    if (pathname.startsWith('/work/')) {
      const codeWork = ['/work/pie-dev', '/work/procedural-voyage'];
      return section === (codeWork.includes(pathname) ? 'code' : 'art');
    }
    return pathname === `/${section}`;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>, buttonName: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    
    const maxOffset = 8; // Maximum pixels to move
    const offsetX = Math.max(-maxOffset, Math.min(maxOffset, (mouseX - centerX) * 0.3));
    const offsetY = Math.max(-maxOffset, Math.min(maxOffset, (mouseY - centerY) * 0.3));
    
    setButtonPositions(prev => ({
      ...prev,
      [buttonName]: { x: offsetX, y: offsetY }
    }));
  };

  const handleMouseLeave = (buttonName: string) => {
    setButtonPositions(prev => ({
      ...prev,
      [buttonName]: { x: 0, y: 0 }
    }));
  };

  return (
    <nav className="bg-transparent shadow-md px-6 py-8 relative z-50" style={{ fontFamily: 'DM Sans, sans-serif' }}>
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <Link
          href="/"
          aria-label="Andrea Cabochan, home"
          className="relative overflow-hidden cursor-pointer group w-64"
          onMouseEnter={() => setNameHovered(true)}
          onMouseLeave={() => setNameHovered(false)}
          onClick={() => setIsOpen(false)}
        >
          <div className="relative h-8 flex items-center">
            <span 
              className={`font-bold transition-transform duration-500 ease-in-out absolute whitespace-nowrap ${
                nameHovered ? '-translate-x-full' : 'translate-x-0'
              }`}
              style={{ fontSize: '29.7px', color: '#04081c' }}
            >
              Andrea Lorraine
            </span>
            <span 
              className={`font-bold transition-transform duration-500 ease-in-out absolute whitespace-nowrap ${
                nameHovered ? 'translate-x-0' : 'translate-x-full'
              }`}
              style={{ fontSize: '29.7px', color: nameHovered ? '#d55555' : '#04081c' }}
            >
              Manalo Cabochan
            </span>
          </div>
        </Link>

        <div className="md:hidden">
          <button 
            onClick={toggleMenu} 
            aria-label="Toggle menu"
            aria-expanded={isOpen}
            aria-controls="primary-navigation"
            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
          >
            {isOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        <ul
          id="primary-navigation"
          className={`absolute md:relative top-full md:top-auto left-0 md:left-auto w-full md:w-auto bg-[#f2ede7] md:bg-transparent shadow-lg md:shadow-none md:flex md:gap-5 lg:gap-12 items-center text-gray-700 font-medium transition-all duration-300 ${
            isOpen ? "block opacity-100 translate-y-0" : "hidden md:block opacity-100"
          }`}

        >
          {(['art', 'code', 'about', 'resume'] as const).map((item) => (
            <li key={item} className="border-b md:border-none">
              <Link
                href={`/${item}`}
                onClick={() => setIsOpen(false)}
                aria-current={pathname === `/${item}` ? "page" : undefined}
                onMouseMove={(e) => handleMouseMove(e, item)}
                onMouseLeave={() => handleMouseLeave(item)}
                className="group relative block w-full text-left px-6 py-3 md:p-2 hover:bg-gray-50 md:hover:bg-transparent transition-all duration-200"
                style={{
                  transform: `translate(${buttonPositions[item].x}px, ${buttonPositions[item].y}px)`,
                  transition: buttonPositions[item].x === 0 && buttonPositions[item].y === 0 ? 'transform 0.3s ease-out' : 'none'
                }}
              >
                <div className="flex items-center gap-2 relative">
                  <span 
                    className="capitalize font-medium transition-colors duration-200 relative z-10"
                    style={{ 
                      fontSize: '17px', 
                      color: isActive(item) ? '#d55555' : '#04081c'
                    }}
                  >
                    {item}
                  </span>
                  
                  {/* Arrow that disappears on hover or when active */}
                  <div className="relative w-4 h-4 flex items-center justify-center">
                    <svg 
                      className={`w-4 h-4 group-hover:opacity-0 transition-all duration-300 ${
                        isActive(item) ? 'opacity-0' : 'opacity-100'
                      }`}
                      fill="none" 
                      stroke="#04081c"
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M5 12h14m-7-7l7 7-7 7"
                      />
                    </svg>
                  </div>
                  
                  {/* Strike-through line that shows on hover or when active */}
                  <div className="absolute inset-0 flex items-center pointer-events-none">
                    <div 
                      className={`h-0.5 transform transition-transform duration-300 origin-right ${
                        isActive(item) 
                          ? 'scale-x-100' 
                          : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                      style={{ 
                        width: `${item.length * 0.6}em`,
                        backgroundColor: isActive(item) ? '#d55555' : '#04081c'
                      }}
                    />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
