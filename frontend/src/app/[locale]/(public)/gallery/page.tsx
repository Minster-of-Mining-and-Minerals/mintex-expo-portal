"use client";

import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";
import { galleryEvents } from "./data";

export default function GalleryPage() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />
      
      {/* Hero */}
      <div className="relative h-[40vh] min-h-[300px] flex items-center justify-center bg-cover bg-center" style={{ backgroundImage: "url('/mintex/constract.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/40 z-10" />
        <div className="relative z-20 text-center px-4 w-full max-w-[1200px] flex flex-col items-start md:items-center">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">Our Gallery</h1>
          <p className="text-[#b88f14] text-lg md:text-xl max-w-2xl font-medium text-left md:text-center">
            Relive the highlights and key moments from previous MINTEX exhibitions.
          </p>
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-6 py-20 flex flex-col gap-32">
        {galleryEvents.map((event, eventIdx) => {
          const isEven = eventIdx % 2 === 0;
          return (
            <section key={eventIdx} className={`flex flex-col gap-10 lg:gap-16 items-center ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}>
              
              {/* Text Column */}
              <div className="w-full lg:w-5/12 flex flex-col gap-6 text-center lg:text-left">
                <div className={`w-16 h-1 bg-[#b88f14] rounded-full mb-2 mx-auto ${isEven ? 'lg:mx-0' : 'lg:ml-auto'}`}></div>
                <h2 className="text-4xl font-bold text-[#2F4858] leading-tight">
                  {event.name}
                </h2>
                <p className="text-gray-600 leading-relaxed text-lg text-justify lg:text-left">
                  {event.description}
                </p>
                <div className={`mt-4 flex justify-center ${isEven ? 'lg:justify-start' : 'lg:justify-end'}`}>
                  <Link 
                    href={`/gallery/${event.id}`} 
                    className="inline-flex items-center gap-3 bg-white border border-[#b88f14] text-[#b88f14] px-8 py-3 rounded-full font-bold hover:bg-[#b88f14] hover:text-white transition-all shadow-sm hover:shadow-lg hover:-translate-y-1 group whitespace-nowrap"
                  >
                    View All Photos
                    <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Link>
                </div>
              </div>
              
              {/* Creative Images Column */}
              <div className="w-full lg:w-7/12 grid grid-cols-2 grid-rows-2 gap-4 h-[350px] sm:h-[450px]">
                {/* Large Main Image */}
                {event.images[0] && (
                  <div className="col-span-1 row-span-2 group relative rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 hover:z-10 cursor-pointer">
                    <img 
                      src={event.images[0]} 
                      alt={`${event.name} main`} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      onError={(e) => { e.currentTarget.src = "https://placehold.co/600x800/e9ebee/2F4858?text=Image+Not+Found" }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-[#b88f14]/20 transition-colors duration-500" />
                  </div>
                )}
                {/* Top Right Image */}
                {event.images[1] && (
                  <div className="col-span-1 row-span-1 group relative rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 hover:z-10 cursor-pointer">
                    <img 
                      src={event.images[1]} 
                      alt={`${event.name} 2`} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      onError={(e) => { e.currentTarget.src = "https://placehold.co/600x400/e9ebee/2F4858?text=Image+Not+Found" }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-[#b88f14]/20 transition-colors duration-500" />
                  </div>
                )}
                {/* Bottom Right Image */}
                {event.images[2] && (
                  <div className="col-span-1 row-span-1 group relative rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 hover:z-10 cursor-pointer">
                    <img 
                      src={event.images[2]} 
                      alt={`${event.name} 3`} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      onError={(e) => { e.currentTarget.src = "https://placehold.co/600x400/e9ebee/2F4858?text=Image+Not+Found" }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-[#b88f14]/20 transition-colors duration-500" />
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>
      
      <footer className="w-full bg-white py-8 px-4 border-t border-gray-200 flex flex-col items-center">
        <div className="text-xs text-gray-400 text-center">
          © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
