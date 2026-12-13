import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import axios from "axios";

import { serverBaseDB, serverBaseUrl } from "@/shared/lib/utils/config";
import { useTenantStore } from "@/lib/store/tenantStore";
import { injectTenantId } from "@/shared/lib/utils/tenantInjection";
import { injectSessionIntoPayload } from "@/lib/utils";

const clientSideStorage = {
  isAvailable: (): boolean => {
    try {
      return typeof window !== "undefined" && typeof localStorage !== "undefined" && localStorage !== null;
    } catch {
      return false;
    }
  },

  getItem: (key: string): string | null => {
    try {
      if (!clientSideStorage.isAvailable()) return null;
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setItem: (key: string, value: string): boolean => {
    try {
      if (!clientSideStorage.isAvailable()) return false;
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },

  removeItem: (key: string): boolean => {
    try {
      if (!clientSideStorage.isAvailable()) return false;
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
};

/* ----------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/
export type ExtendedResponse<T = any> = {
  data: T;
  success?: boolean;
  error?: boolean;
  errorDetails?: any;
  successDetails?: any;
};

/* ----------------------------------------------------------------------------
 * Helpers
 * --------------------------------------------------------------------------*/

const normalizeObject = (obj: any): any => {
  if (obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(normalizeObject);
  return Object.keys(obj)
    .sort()
    .reduce(
      (acc, key) => {
        acc[key] = normalizeObject(obj[key]);
        return acc;
      },
      {} as Record<string, any>
    );
};

const parseObject = (object: any): any => {
  try {
    return JSON.parse(object);
  } catch {
    return object;
  }
};

const getRequestKey = (config: InternalAxiosRequestConfig): string => {
  let { method, url, params, data } = config;
  params = parseObject(params);
  data = parseObject(data);
  method = method?.toLowerCase();
  url = url?.toLowerCase();
  return [
    method?.toLowerCase(),
    url,
    JSON.stringify(normalizeObject(params || {})),
    typeof data === "string" ? data : JSON.stringify(normalizeObject(data || {}))
  ].join("&");
};

/* ----------------------------------------------------------------------------
 * Globals
 * --------------------------------------------------------------------------*/
const inflightRequests = new Map<
  string,
  {
    resolvers: ((value: AxiosResponse) => void)[];
    rejecters: ((err: any) => void)[];
  }
>();

const pendingRequests = new Map<string, AbortController>();
const responseCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 10 * 1000; // 10 seconds
const POST_CACHE_WHITELIST = ["/"];
const enableCache = false;

/* ----------------------------------------------------------------------------
 * Axios instance
 * --------------------------------------------------------------------------*/
const http: AxiosInstance = axios.create({
  baseURL: `${serverBaseUrl}${serverBaseDB}`,
  timeout: 600_000
});

/* ----------------------------------------------------------------------------
 * NProgress utils
 * --------------------------------------------------------------------------*/
let activeRequests = 0;
const startNProgress = (): void => {
  activeRequests++;
};
const stopNProgress = (): void => {
  activeRequests = Math.max(0, activeRequests - 1);
};

/* ----------------------------------------------------------------------------
 * Request interceptor
 * --------------------------------------------------------------------------*/
http.interceptors.request.use(
  async (config) => {
    startNProgress();
    const key = getRequestKey(config);

    // 1. Check for in-flight requests (deduplication)
    // if (inflightRequests.has(key)) {
    //   return new Promise((resolve, reject) => {
    //     const inflight = inflightRequests.get(key)!;
    //     inflight.resolvers.push(resolve);
    //     inflight.rejecters.push(reject);
    //   }) as any;
    // }

    // 2. Check cache
    const isGetReq = enableCache && config.method?.toLowerCase() === "get";
    const allowPostCache =
      enableCache &&
      config.method?.toLowerCase() === "post" &&
      POST_CACHE_WHITELIST.some((p) => config.url?.includes(p));

    if (isGetReq || allowPostCache) {
      const cached = responseCache.get(key);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        // Return cached response directly
        const extendedResponse = {
          data: {
            data: cached.data,
            success: true,
            error: false,
            errorDetails: undefined,
            successDetails: {
              status: 200,
              statusText: "OK"
            }
          } as ExtendedResponse,
          status: 200,
          statusText: "OK",
          headers: {},
          config: {
            ...config,
            method: "post"
          },
          request: {}
        } as AxiosResponse;

        setTimeout(() => {
          stopNProgress();
        }, 0);
        return Promise.resolve(extendedResponse) as any;
      }
    }

    // 3. Set up abort controller
    const controller = new AbortController();
    config.signal = controller.signal;
    pendingRequests.set(key, controller);

    // 4. Handle authentication
    const accessToken: string | null | undefined = clientSideStorage.getItem("authToken");

    if (accessToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Session ${accessToken}`;
    }

    // 5. Inject session/current_academic_year into payload (same logic as trytonApiCall)
    if (config.method?.toLowerCase() === "post" && config.data) {
      try {
        const wasString = typeof config.data === "string";
        const payload = wasString ? JSON.parse(config.data) : config.data;
        injectSessionIntoPayload(payload);
        config.data = wasString ? JSON.stringify(payload) : payload;
      } catch (err) {
        console.warn("⚠️ Session injection in http interceptor failed:", err);
      }
    }

    // === Inject Tenant ID into payload ===
    // try {
    //   console.log("injecting tenant id in http")
    //   const { getTenantId } = useTenantStore.getState?.() || {};
    //   const tenantId = getTenantId?.();

    //   if (tenantId && config.method?.toLowerCase() === "post" && config.data) {
    //     const parsedData = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    //     const finalData = injectTenantId(parsedData, tenantId);
    //     config.data = finalData;
    //     console.log("final config after injecting tenant id: ", config);
    //   }
    // } catch (err) {
    //   console.warn("⚠️ Tenant injection failed:", err);
    // }

    // 5. Register as in-flight request (first caller)
    inflightRequests.set(key, { resolvers: [], rejecters: [] });
    return config;
  },
  (error) => {
    stopNProgress();
    return Promise.reject(error);
  }
);

/* ----------------------------------------------------------------------------
 * Response interceptor
 * --------------------------------------------------------------------------*/
http.interceptors.response.use(
  (response) => {
    stopNProgress();
    const key = getRequestKey(response.config);

    pendingRequests.delete(key);

    // Cache response
    const isGetReq = enableCache && response.config.method?.toLowerCase() === "get";
    const allowPostCache =
      enableCache &&
      response.config.method?.toLowerCase() === "post" &&
      POST_CACHE_WHITELIST.some((p) => response.config.url?.includes(p));

    if (isGetReq || allowPostCache) {
      responseCache.set(key, {
        data: response.data,
        timestamp: Date.now()
      });
    }

    // Create extended response
    const extendedResponse = {
      ...response,
      data: {
        data: response.data,
        success: true,
        error: false,
        errorDetails: undefined,
        successDetails: response
      } as ExtendedResponse
    };

    // Resolve all waiting requests with the same key
    const inflight = inflightRequests.get(key);
    if (inflight) {
      inflight.resolvers.forEach(() => response);
      inflightRequests.delete(key);
    }

    return extendedResponse;
  },
  async (error: AxiosError) => {
    stopNProgress();
    const key = getRequestKey((error.config as InternalAxiosRequestConfig) || {});

    pendingRequests.delete(key);

    const extractMessage = (obj: unknown, seen = new Set()): string | undefined => {
      if (typeof obj === "string") return obj;
      if (obj && typeof obj === "object" && !seen.has(obj)) {
        seen.add(obj);
        for (const val of Object.values(obj)) {
          const msg = extractMessage(val, seen);
          if (msg) return msg;
        }
      }
      return undefined;
    };

    const formattedError = {
      code: error?.code || "ERR_BAD_REQUEST",
      message: extractMessage(error?.response?.data || error?.message)?.split(".")[0] || "An unexpected error occurred",
      status: error?.response?.status || 500,
      statusText: error?.response?.statusText || "INTERNAL SERVER ERROR",
      url: error.config?.url,
      payload: error.config?.data
    };

    // Return standardized error response
    const errorResponse = {
      data: {
        data: undefined,
        success: false,
        error: true,
        errorDetails: formattedError,
        successDetails: undefined
      } as ExtendedResponse,
      status: error.response?.status || 0,
      statusText: error.response?.statusText || "Network Error",
      headers: error.response?.headers || {},
      config: error.config || {}
    };

    // Reject all waiting requests with the same key
    const inflight = inflightRequests.get(key);
    if (inflight) {
      inflight.rejecters.forEach(() => error);
      inflightRequests.delete(key);
    }

    return Promise.resolve(errorResponse);
  }
);

/* ----------------------------------------------------------------------------
 * Utilities
 * --------------------------------------------------------------------------*/
export const abortAllRequests = (): void => {
  pendingRequests.forEach((controller) => controller.abort());
  pendingRequests.clear();
};

export const clearCache = (): void => {
  responseCache.clear();
};

/**
 * Run multiple API calls concurrently and return results in order
 * @param requests Array of request configs { method: string, params: any[] }
 * @returns Promise resolving to array of responses
 */
export const batchRequest = async (requests: { method: string; params?: any[] }[]): Promise<any[]> => {
  try {
    // console.log("batch request calleds")

    // const { getTenantId } = useTenantStore.getState();
    // const tenantId = getTenantId?.();

    // const injectedRequests = tenantId
    //   ? requests.map((req) => injectTenantId(req, tenantId))
    //   : requests;

    const results = await Promise.all(
      requests.map((req) =>
        http.post("/", {
          method: req.method,
          params: req.params || []
        })
      )
    );

    // Each result already follows ExtendedResponse shape
    return results.map((res) => res.data);
  } catch (error) {
    console.error("Batch request failed:", error);
    throw error;
  }
};

/* ----------------------------------------------------------------------------
 * Exports
 * --------------------------------------------------------------------------*/
export { http };
export default http;
