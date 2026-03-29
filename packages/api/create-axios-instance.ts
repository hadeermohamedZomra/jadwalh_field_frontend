import axios from "axios";
import type { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { toast } from "react-toastify";
import {
  getAuthToken,
  removeAuthToken,
  removeAuthTenant,
} from "@jadwalh-field/utils";

export interface AxiosInstanceConfig {
  baseURL: string;
  onUnauthorized?: () => void;
  onNotFound?: () => void;
  onServerError?: () => void;
}

/**
 * Create a configured axios instance
 */
export function createAxiosInstance(
  config: AxiosInstanceConfig,
): AxiosInstance {
  const instance = axios.create({
    baseURL: config.baseURL,
  });

  // Attach auth token by default to any request when it exists
  instance.interceptors.request.use(
    (requestConfig: InternalAxiosRequestConfig) => {
      const token = getAuthToken();
      if (token) {
        requestConfig.headers.set("Authorization", `Bearer ${token}`);
      }
      requestConfig.headers.set(
        "Cache-Control",
        "no-cache, no-store, max-age=0, must-revalidate",
      );
      requestConfig.headers.set("Pragma", "no-cache");
      requestConfig.headers.set("Expires", "0");
      requestConfig.headers["Access-Control-Allow-Credentials"] = "true";
      requestConfig.headers["Access-Control-Allow-Origin"] = "*";

      // Send selected language with every request (matches IntlProvider: localStorage 'lang', then document.lang, then 'en')
      if (typeof window !== "undefined") {
        const lang =
          localStorage.getItem("lang") ??
          document.documentElement?.getAttribute?.("lang") ??
          "ar";
        requestConfig.headers["Accept-Language"] = lang;
      }

      return requestConfig;
    },
  );

  // Error handling for axios instance
  instance.interceptors.response.use(
    (response) => {
      return response;
    },
    (error) => {
      // Handle navigation
      const handleNavigation = (path: string) => {
        if (typeof window !== "undefined") {
          window.location.href = path;
        }
      };

      switch (error?.response?.status) {
        case 400:
          if (error.response?.data?.message) {
            toast.error(error.response.data.message);
          }
          break;
        case 401:
          if (error.response?.data?.message) {
            toast.error(error.response.data.message);
          }
          removeAuthToken();
          removeAuthTenant();
          if (config.onUnauthorized) {
            config.onUnauthorized();
          } else {
            handleNavigation("/");
          }
          break;
        case 404:
          if (error.response?.data?.message) {
            toast.error(error.response.data.message);
          }
          if (config.onNotFound) {
            config.onNotFound();
          } else {
            handleNavigation("/404");
          }
          break;
        case 500:
          toast.error(
            error.response?.data?.message ?? "Something went wrong",
          );
          if (config.onServerError) {
            config.onServerError();
          } else {
            handleNavigation("/error");
          }
          break;
        case 422:
          // Validation errors - don't show toast, let component handle it
          break;
        case 409:
          // Conflict errors - don't show toast, let component handle it
          break;
        default:
          if (error.response?.data?.message) {
            toast.error(error.response.data.message);
          } else if (error.message) {
            toast.error(error.message);
          }
          break;
      }
      return Promise.reject(error);
    },
  );

  return instance;
}
