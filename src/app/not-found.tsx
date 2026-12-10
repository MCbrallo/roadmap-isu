import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F8FC] flex flex-col items-center justify-center p-6" style={{ fontFamily: 'var(--font-display), system-ui, sans-serif' }}>
      <div className="max-w-sm w-full bg-white border border-[#E8EDF6] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-9 text-center">
        <div className="text-[44px] font-semibold tracking-[-0.04em] text-[#0B1220] leading-none mb-1">404</div>
        <h2 className="text-[15px] font-semibold text-[#0B1220] mb-2">Page not found</h2>
        <p className="text-[13px] text-[#5A729A] leading-relaxed mb-7">We couldn&rsquo;t find that page. It may have moved, or never existed.</p>
        <Link href="/" className="block w-full bg-[#0B1220] hover:bg-[#1E293B] text-white text-[13px] font-medium py-2.5 rounded-lg transition-colors mb-3">Return to map</Link>
        <div className="flex items-center justify-center gap-5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8597B3]">
          <Link href="/analytics" className="hover:text-[#0B1220] transition-colors">Analytics</Link>
          <Link href="/data-quality" className="hover:text-[#0B1220] transition-colors">Data Quality</Link>
        </div>
      </div>
    </div>
  );
}
