'use client';

import { useState, useEffect, useCallback } from 'react';

const MOBILE_BREAKPOINT = 768;
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

export function useIsMobile(): boolean {
    const [isMobile, setIsMobile] = useState(false);

    const update = useCallback(() => {
        // matchMedia is the most reliable method — works with DevTools device emulation,
        // real mobile browsers, and normal window resizing
        setIsMobile(window.matchMedia(QUERY).matches);
    }, []);

    useEffect(() => {
        // Initial check
        update();

        // Listen via matchMedia (preferred — fires on DevTools device changes)
        const mql = window.matchMedia(QUERY);
        const handler = () => update();
        mql.addEventListener('change', handler);

        // Also listen to resize as fallback
        window.addEventListener('resize', handler);

        return () => {
            mql.removeEventListener('change', handler);
            window.removeEventListener('resize', handler);
        };
    }, [update]);

    return isMobile;
}
