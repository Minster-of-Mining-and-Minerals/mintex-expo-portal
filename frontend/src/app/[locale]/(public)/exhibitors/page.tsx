"use client";

import PublicHeader from "@/components/layout/public-header";

export default function ExhibitorsPage() {
  const exhibitors = Array.from({ length: 8 }).map((_, i) => ({
    name: `Exhibitor Company ${i + 1}`,
    category: i % 2 === 0 ? "Heavy Machinery" : "Exploration Tech",
    logo: `https://placehold.co/300x150/FFFFFF/2F4858?text=Exhibitor+${i + 1}`,
  }));

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <PublicHeader />
      <div className="pt-[72px]" />
      
      <main className="max-w-[1200px] mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[#2F4858] mb-4">Our Exhibitors</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Discover the latest technologies, equipment, and services from top companies across the mining value chain.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {exhibitors.map((exhibitor, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col items-center text-center">
              <img src={exhibitor.logo} alt={exhibitor.name} className="w-full h-auto object-contain mb-6 rounded" />
              <h3 className="font-bold text-[#2F4858] mb-1">{exhibitor.name}</h3>
              <span className="text-xs font-semibold px-3 py-1 bg-[#b88f14]/10 text-[#b88f14] rounded-full">
                {exhibitor.category}
              </span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
