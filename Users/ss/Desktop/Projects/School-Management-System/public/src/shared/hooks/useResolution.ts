/**
 * useResolutionHook - A React hook for tracking element dimensions
 *
 * Features:
 * - Tracks element size changes using ResizeObserver
 * - Automatically detects sidebar toggles and layout changes
 * - Supports debounced measurements to prevent excessive updates
 * - Provides manual refresh capability
 *
 * Usage:
 * ```tsx
 * const { width, height, forceRefresh } = useResolutionHook({
 *   ref: myRef,
 *   debounceMs: 100 // Optional: debounce measurements
 * });
 *
 * // For manual refresh (e.g., after external layout changes)
 * forceRefresh();
 * ```
 *
 * The hook automatically listens for:
 * - Element resize events
 * - Parent container resize events
 * - Global layout change events (triggered by sidebar toggles)
 * - Window resize events (fallback)
 */

import type { RefObject } from "react";
import { useRef, useState, useCallback, useEffect } from "react";

interface Size {
  width: number;
  height: number;
}

interface UseResolutionOptions {
  ref?: RefObject<HTMLElement>;
  observeParent?: boolean; // Option to observe parent container for layout changes
  debounceMs?: number; // Debounce time for measurements
}

// Add ResizeObserver type definition for better TypeScript support
declare global {
  interface Window {
    ResizeObserver: typeof ResizeObserver;
  }
}

// Global event for layout changes
const LAYOUT_CHANGE_EVENT = "layout-change";

// Helper to dispatch layout change events
export const triggerLayoutChange = (): void => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LAYOUT_CHANGE_EVENT));
  }
};

export function useResolutionHook(options: UseResolutionOptions = {}): Size {
  const { ref, observeParent = true, debounceMs = 100 } = options;

  // Initialize with window dimensions as fallback
  const [size, setSize] = useState<Size>(() => {
    if (typeof window === "undefined") {
      return { width: 0, height: 0 };
    }
    return { width: window.innerWidth, height: window.innerHeight };
  });

  const observerRef = useRef<ResizeObserver | null>(null);
  const parentObserverRef = useRef<ResizeObserver | null>(null);
  const isInitialMeasurementDone = useRef(false);
  const retryTimeoutRef = useRef<any | null>(null);
  const debounceTimeoutRef = useRef<any | null>(null);
  const lastSizeRef = useRef<Size>({ width: 0, height: 0 });

  const measureRef = useCallback((): boolean => {
    if (ref?.current) {
      const rect = ref.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const newSize = { width: rect.width, height: rect.height };

        // Only update if size actually changed
        if (newSize.width !== lastSizeRef.current.width || newSize.height !== lastSizeRef.current.height) {
          setSize(newSize);
          lastSizeRef.current = newSize;
        }

        isInitialMeasurementDone.current = true;
        return true;
      }
    }
    return false;
  }, [ref]);

  const debouncedMeasureRef = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      measureRef();
    }, debounceMs);
  }, [measureRef, debounceMs]);

  // After layout-change, re-measure on next frames to avoid mid-transition sizes
  const remeasureAfterTransition = useCallback(() => {
    // Measure on next two animation frames to capture final layout
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      measureRef();
      requestAnimationFrame(() => {
        measureRef();
      });
    });
  }, [measureRef]);

  const updateSize = useCallback((): void => {
    if (!measureRef() && typeof window !== "undefined") {
      const newSize = { width: window.innerWidth, height: window.innerHeight };
      if (newSize.width !== lastSizeRef.current.width || newSize.height !== lastSizeRef.current.height) {
        setSize(newSize);
        lastSizeRef.current = newSize;
      }
    }
  }, [measureRef]);

  // Aggressive retry mechanism for fastest width detection
  const retryMeasurement = useCallback(() => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
    }

    retryTimeoutRef.current = setTimeout(() => {
      if (!isInitialMeasurementDone.current) {
        if (!measureRef()) {
          // More aggressive retry for faster width detection
          retryMeasurement();
        }
      }
    }, 1); // Minimal delay for fastest possible detection
  }, [measureRef]);

  // Force refresh measurement (useful for external layout changes like sidebar)
  const forceRefresh = useCallback(() => {
    debouncedMeasureRef();
  }, [debouncedMeasureRef]);

  // Immediate synchronous measurement for fastest possible width detection
  const immediateRefresh = useCallback(() => {
    if (ref?.current) {
      const rect = ref.current.getBoundingClientRect();
      if (rect.width > 0) {
        const newSize = { width: rect.width, height: rect.height || window.innerHeight };
        if (newSize.width !== lastSizeRef.current.width || newSize.height !== lastSizeRef.current.height) {
          setSize(newSize);
          lastSizeRef.current = newSize;
          isInitialMeasurementDone.current = true;
        }
      }
    }
  }, [ref]);

  // Use useEffect with immediate measurement for fastest possible width detection
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Clean up previous observers
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
    if (parentObserverRef.current) {
      parentObserverRef.current.disconnect();
      parentObserverRef.current = null;
    }

    let handleResize: (() => void) | undefined;

    // Immediate measurement for fastest width detection
    const immediateMeasure = (): boolean => {
      if (ref?.current) {
        const rect = ref.current.getBoundingClientRect();
        if (rect.width > 0) {
          const newSize = { width: rect.width, height: rect.height || window.innerHeight };
          if (newSize.width !== lastSizeRef.current.width || newSize.height !== lastSizeRef.current.height) {
            setSize(newSize);
            lastSizeRef.current = newSize;
            isInitialMeasurementDone.current = true;
            return true;
          }
        }
      }
      return false;
    };

    // Try immediate measurement first
    if (!immediateMeasure()) {
      // If ref is not available, start retry mechanism with higher frequency
      retryMeasurement();
    }

    if (ref?.current && typeof ResizeObserver !== "undefined") {
      // Set up ResizeObserver for the target element
      observerRef.current = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === ref.current) {
            const { width, height } = entry.contentRect;
            if (width > 0 && height > 0) {
              const newSize = { width, height };
              if (newSize.width !== lastSizeRef.current.width || newSize.height !== lastSizeRef.current.height) {
                setSize(newSize);
                lastSizeRef.current = newSize;
              }
            }
            break;
          }
        }
      });
      observerRef.current.observe(ref.current);

      // Also observe parent container for layout changes (like sidebar toggles)
      if (observeParent && ref.current.parentElement) {
        parentObserverRef.current = new ResizeObserver(() => {
          // When parent resizes, re-measure the target element with debounce
          debouncedMeasureRef();
        });
        parentObserverRef.current.observe(ref.current.parentElement);
      }
    } else {
      // Fall back to window resize
      handleResize = updateSize;
      window.addEventListener("resize", handleResize, { passive: true });
    }

    // Listen for global layout change events (like sidebar toggles)
    const handleLayoutChange = remeasureAfterTransition;
    window.addEventListener(LAYOUT_CHANGE_EVENT, handleLayoutChange, { passive: true });

    return (): void => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (parentObserverRef.current) {
        parentObserverRef.current.disconnect();
        parentObserverRef.current = null;
      }
      if (handleResize) {
        window.removeEventListener("resize", handleResize);
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
    };
  }, [ref, updateSize, measureRef, retryMeasurement, observeParent, debouncedMeasureRef, remeasureAfterTransition]);

  // Effect to handle ref changes with immediate measurement for fastest width detection
  useEffect(() => {
    if (ref?.current && !isInitialMeasurementDone.current) {
      // Try immediate measurement first for fastest width detection
      immediateRefresh();
      // Fallback to debounced measurement if immediate fails
      if (!isInitialMeasurementDone.current) {
        measureRef();
      }
    }
  }, [ref, measureRef, immediateRefresh]);

  // Expose forceRefresh and immediateRefresh methods on the returned object
  return {
    ...size,
    forceRefresh,
    immediateRefresh
  } as Size & { forceRefresh: () => void; immediateRefresh: () => void };
}
