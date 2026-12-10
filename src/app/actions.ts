"use server";

import { unstable_noStore as noStore } from 'next/cache';
import { resolveCountryDossier } from "@/lib/dossierResolver";
import { resolveByISO3 } from "@/lib/countryRegistry";

// ── FETCH COUNTRY DETAILS ───────────────────────────────────────────────────
export async function getCountryDetails(isoCode: string) {
    noStore(); // Prevent Next.js from caching — must re-resolve per country
    try {
        const iso = isoCode.toUpperCase().trim();
        const registryEntry = resolveByISO3(iso);
        const displayName = registryEntry?.name || iso;

        // Use the new local dossier resolver directly
        const dossier = resolveCountryDossier(iso);

        // Add minimal metadata so the engine and frontend know the label
        return {
            ...dossier,
            name: displayName,
            iso_code: iso,
        };

    } catch (error) {
        console.error("Error resolving geography:", error);
        return null;
    }
}
