"use client";

import PublicHeader from "@/components/layout/public-header";

export default function SpeakersPage() {
  const speakers = [
    {
      name: "Dr. Almaz Tadesse",
      title: "Geoscience Expert",
      image: "https://placehold.co/400x500/2F4858/FFFFFF?text=Dr.+Almaz",
    },
    {
      name: "Mr. Samuel Bekele",
      title: "CEO, EthioMining",
      image: "https://placehold.co/400x500/F89A1C/FFFFFF?text=Mr.+Samuel",
    },
    {
      name: "Prof. John Smith",
      title: "Global Minerals Analyst",
      image: "https://placehold.co/400x500/009CA6/FFFFFF?text=Prof.+John",
    },
    {
      name: "Ms. Abeba Tesfaye",
      title: "Director of Sustainability",
      image: "https://placehold.co/400x500/1E1E1E/FFFFFF?text=Ms.+Abeba",
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <PublicHeader />
      <div className="pt-[72px]" />
      
      <main className="max-w-[1200px] mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[#2F4858] mb-4">Our Speakers</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Hear from industry leaders, innovators, and policy makers shaping the future of the global mining industry.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {speakers.map((speaker, idx) => (
            <div key={idx} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 group">
              <div className="aspect-[4/5] overflow-hidden">
                <img 
                  src={speaker.image} 
                  alt={speaker.name} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6 text-center">
                <h3 className="font-bold text-[#2F4858] text-lg mb-1">{speaker.name}</h3>
                <p className="text-[#b88f14] text-sm font-semibold">{speaker.title}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
