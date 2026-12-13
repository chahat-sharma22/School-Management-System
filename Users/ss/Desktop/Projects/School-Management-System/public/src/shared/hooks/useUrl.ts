import { useCallback, useMemo } from "react";

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";

// Type definitions for better type safety
export interface UrlParams {
  [key: string]: string | string[] | undefined;
}

export interface UrlHookReturn {
  // Current URL state
  pathname: string;
  params: UrlParams;
  searchParams: URLSearchParams;

  // Navigation methods
  router: ReturnType<typeof useRouter>;

  // URL manipulation methods
  setParams: (params: Record<string, any>) => void;
  deleteParams: (keys: string | string[]) => void;
  clearParams: () => void;

  // Utility methods
  getParam: () => Record<string, string>;

  // Navigation helpers
  navigate: (path: string, params?: Record<string, string>) => void;
  goBack: () => void;
  goForward: () => void;
}

export function useUrl(): UrlHookReturn {
  const pathname = usePathname();
  const routeParams = useParams();
  const search = useSearchParams();
  const router = useRouter();

  // Memoize search params to avoid unnecessary re-renders
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);

  // Get all params (route + search) as an object
  const getParam = useCallback((): Record<string, string> => {
    const params: Record<string, string> = {};

    // Add route params
    Object.entries(routeParams).forEach(([key, value]) => {
      if (value) {
        params[key] = Array.isArray(value) ? value[0] : value;
      }
    });

    // Add search params
    searchParams.forEach((value, key) => {
      params[key] = value;
    });

    return params;
  }, [routeParams, searchParams]);

  // Set multiple params at once (can be used for single param too)
  const setParams = useCallback(
    (params: Record<string, any>, replace: boolean = false) => {
      const newParams = new URLSearchParams(searchParams);
      Object.entries(params).forEach(([key, value]) => {
        newParams.set(key, value);
      });
      if (replace) {
        router.replace(`${pathname}?${newParams.toString()}`);
      } else {
        router.push(`${pathname}?${newParams.toString()}`);
      }
    },
    [searchParams, pathname, router]
  );

  // Delete params - can handle single key (string) or multiple keys (string[])
  const deleteParams = useCallback(
    (keys: string | string[], replace: boolean = false) => {
      const newParams = new URLSearchParams(searchParams);
      const keysArray = Array.isArray(keys) ? keys : [keys];

      keysArray.forEach((key) => newParams.delete(key));
      const queryString = newParams.toString();
      const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
      if (replace) {
        router.replace(newUrl);
      } else {
        router.push(newUrl);
      }
    },
    [searchParams, pathname, router]
  );

  // Clear all search params
  const clearParams = useCallback(
    (replace: boolean = false) => {
      if (replace) {
        router.replace(pathname);
      } else {
        router.push(pathname);
      }
    },
    [pathname, router]
  );

  // Navigate to a new path with optional params
  const navigate = useCallback(
    (path: string, params?: Record<string, string>) => {
      if (params && Object.keys(params).length > 0) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          searchParams.set(key, value);
        });
        router.push(`${path}?${searchParams.toString()}`);
      } else {
        router.push(path);
      }
    },
    [router]
  );

  // Navigation helpers
  const goBack = useCallback(() => {
    router.back();
  }, [router]);

  const goForward = useCallback(() => {
    router.forward();
  }, [router]);

  // Memoize the params object to prevent unnecessary re-renders
  const params = useMemo(() => getParam(), [getParam]);

  return {
    pathname,
    params,
    searchParams,
    router,
    getParam,
    setParams,
    deleteParams,
    clearParams,
    navigate,
    goBack,
    goForward
  };
}

// Export the old function name for backward compatibility
export const useUrlHook = useUrl;
