"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Error boundary:", error); }, [error]);

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex flex-col items-center justify-center p-6" style={{ fontFamily: 'var(--font-display), system-ui, sans-serif' }}>
      <div className="max-w-sm w-full bg-white border border-[#E8EDF6] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-9 text-center">
        <h2 className="text-[16px] font-semibold text-[#0B1220] mb-2">Something went wrong</h2>
        <p className="text-[13px] text-[#5A729A] leading-relaxed mb-7">An unexpected error occurred. Your data is safe.</p>
        <button onClick={() => reset()} className="block w-full bg-[#0B1220] hover:bg-[#1E293B] text-white text-[13px] font-medium py-2.5 rounded-lg transition-colors mb-2.5">Try again</button>
        <Link href="/" className="block w-full bg-[#F1F5FB] hover:bg-[#E8EDF6] text-[#0B1220] text-[13px] font-medium py-2.5 rounded-lg transition-colors">Return to map</Link>
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-6 p-3 bg-[#F6F8FC] border border-[#E8EDF6] rounded-lg text-left overflow-x-auto text-[11px] text-[#DC2626] font-mono">{error.message}</div>
        )}
      </div>
    </div>
  );
}
