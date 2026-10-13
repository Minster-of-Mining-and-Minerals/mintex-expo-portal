"use client";

import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";
import { galleryEvents } from "../data";
import { notFound } from "next/navigation";

export default async function GalleryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = galleryEvents.find(e => e.id === id);

  if (!event) {
    notFound();
  }

  // Use the first image as the hero background
  const heroImage = event.images[0] || '/mintex/constract.png';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />
      
      {/* Standard Hero */}
      <div className="relative h-[40vh] min-h-[300px] flex items-center justify-center bg-cover bg-center bg-fixed transition-all" style={{ backgroundImage: `url('${heroImage}')` }}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/40 z-10" />
        <div className="relative z-20 text-center px-4 w-full max-w-[1200px] flex flex-col items-center">
          <Link href="/gallery" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-[#b88f14] text-white backdrop-blur-sm border border-white/20 transition-all mb-6 font-medium text-sm group shadow-sm">
            <svg className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Gallery
          </Link>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight drop-shadow-sm">
            {event.name}
          </h1>
          <p className="text-[#b88f14] text-lg font-medium max-w-2xl mx-auto">
            Event Highlights & Gallery
          </p>
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-6 py-16">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 md:p-12 shadow-sm mb-12">
          <div className="w-16 h-1 bg-[#b88f14] rounded-full mb-6"></div>
          <h2 className="text-3xl font-bold text-[#2F4858] mb-6">{event.name} Overview</h2>
          <p className="text-gray-600 text-lg leading-relaxed text-justify md:text-left">
            {event.description}
          </p>
        </div>

        <div className="flex items-center gap-4 mb-10">
          <h2 className="text-2xl font-bold text-[#2F4858]">Event Gallery</h2>
          <div className="flex-1 h-px bg-gray-300"></div>
        </div>

        {/* Bento Box / Masonry Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 grid-rows-[auto] gap-4 md:gap-6 auto-rows-[250px] md:auto-rows-[300px]">
          {event.images.map((url, imgIdx) => {
            // Creative asymmetrical spans based on index
            let spanClasses = "md:col-span-1 md:row-span-1";
            if (imgIdx === 0) spanClasses = "md:col-span-2 md:row-span-2"; // Hero large box
            else if (imgIdx === 3 || imgIdx === 6) spanClasses = "md:col-span-2"; // Wide boxes
            else if (imgIdx === 4) spanClasses = "md:row-span-2"; // Tall box

            return (
              <div 
                key={imgIdx} 
                className={`group relative overflow-hidden rounded-3xl bg-gray-200 cursor-pointer shadow-sm hover:shadow-2xl hover:z-10 transition-all duration-500 border border-transparent hover:border-[#b88f14]/50 ${spanClasses}`}
              >
                <img 
                  src={url} 
                  alt={`${event.name} - moment ${imgIdx + 1}`} 
                  className="w-full h-full object-cover group-hover:scale-110 group-hover:rotate-1 transition-all duration-700 ease-out" 
                  onError={(e) => { e.currentTarget.src = "https://placehold.co/800x600/e9ebee/2F4858?text=Image+Not+Found" }}
                />
                
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6 md:p-8">
                  <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 ease-out">
                    <p className="text-[#b88f14] font-bold text-sm tracking-wider uppercase mb-1">Highlight</p>
                    <p className="text-white font-medium">View detailed capture</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      
      <footer className="w-full bg-white py-8 px-4 border-t border-gray-200 flex flex-col items-center mt-12">
        <div className="text-xs text-gray-500 text-center">
          © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
