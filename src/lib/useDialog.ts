'use client';

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal-dialog behaviour for a fixed overlay element.
 *
 * While `open`, this:
 *  - remembers the element that had focus and moves focus into the dialog;
 *  - traps Tab / Shift+Tab within the dialog (wraps at both ends);
 *  - closes on Escape;
 *  - locks background scroll;
 *  - restores focus to the opener on close/unmount.
 *
 * `onClose` is read through a ref so the setup effect depends only on `open`
 * (a caller passing an inline `onClose` must not re-run the effect on every
 * render — that would re-focus in a loop and stall the commit). All DOM work
 * is guarded so a hostile environment can never blank the host tree.
 *
 * Pass a ref to the dialog container (role="dialog", aria-modal="true",
 * an accessible name, and tabIndex={-1}).
 */
export function useDialog(
  open: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLElement | null>,
) {
  const prevFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    let prevOverflow = '';
    try {
      const dialog = dialogRef.current;
      prevFocus.current = (document.activeElement as HTMLElement) ?? null;
      const focusables = dialog
        ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
        : [];
      (focusables[0] ?? dialog)?.focus?.();
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    } catch {
      /* non-fatal: dialog stays usable without focus move / scroll lock */
    }

    const onKey = (e: KeyboardEvent) => {
      try {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCloseRef.current();
          return;
        }
        const dialog = dialogRef.current;
        if (e.key !== 'Tab' || !dialog) return;
        const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
          .filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (items.length === 0) {
          e.preventDefault();
          dialog.focus();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement;
        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      } catch {
        /* ignore */
      }
    };

    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      try {
        document.body.style.overflow = prevOverflow;
        prevFocus.current?.focus?.();
      } catch {
        /* ignore */
      }
    };
  }, [open, dialogRef]);
}
