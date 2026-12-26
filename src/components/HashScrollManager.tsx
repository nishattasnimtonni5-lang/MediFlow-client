"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const MAX_ALIGN_ATTEMPTS = 20;
const ALIGN_INTERVAL_MS = 150;

/**
 * Makes in-page anchor links (e.g. "/#how-it-works" from the navbar or footer)
 * scroll smoothly to their section even when the link is clicked on the page
 * that already owns the anchor. Also keeps the target aligned after client-side
 * navigation and on initial load when the URL contains a hash.
 */
export default function HashScrollManager() {
  const pathname = usePathname();
  const manualScrollUntil = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    const alignToHash = () => {
      const hash = window.location.hash;
      if (!hash) {
        return;
      }
      const target = document.getElementById(
        decodeURIComponent(hash.replace(/^#/, "")),
      );
      if (!target) {
        return;
      }
      const scrollMargin =
        parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
      const delta = Math.abs(target.getBoundingClientRect().top - scrollMargin);
      if (delta > 4) {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      }
    };

    const tick = () => {
      if (cancelled) {
        return;
      }
      if (Date.now() >= manualScrollUntil.current) {
        alignToHash();
      }
      attempts += 1;
      if (attempts < MAX_ALIGN_ATTEMPTS) {
        timer = window.setTimeout(tick, ALIGN_INTERVAL_MS);
      }
    };

    const stop = () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };

    // Keep re-aligning for a short window because the router may update the
    // hash or reset scroll after navigation, and streaming/Suspense content
    // above the target can shift the layout after hydration.
    tick();
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);

    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [pathname]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest?.("a");
      const href = anchor?.getAttribute("href");
      if (!anchor || !href || !href.includes("#")) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        !url.hash
      ) {
        return;
      }

      const target = document.getElementById(
        decodeURIComponent(url.hash.slice(1)),
      );
      if (!target) {
        return;
      }

      // Runs in the capture phase so Next's <Link> sees defaultPrevented and
      // skips its own (non-scrolling) same-page navigation, while React click
      // handlers such as closing the mobile menu still fire.
      event.preventDefault();
      manualScrollUntil.current = Date.now() + 900;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(
        null,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  return null;
}
