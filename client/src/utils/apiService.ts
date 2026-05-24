import axios from "axios";
import type { AxiosRequestConfig } from "axios";

// Create an Axios instance with a base URL and timeout
const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/api/v1`,
    timeout: 50000,
    headers: {
      "Content-Type": "application/json",
    },
    withCredentials: true,
});

// api.interceptors.response.use(
//     (response) => response,
//     (error) => {
//         if (error.response) {
//             console.error("Error in API Response:", error.response);
//         } else if (error.request) {
//             console.error("No response received from API:", error.request);
//         } else {
//             console.error("Error configuring request:", error.message);
//         }
//         if ( error.code == "ERR_NETWORK" || error?.response?.data?.error == "Unauthorized" ){
//             console.log(error.response?.code);
//             console.error("Network error: Please check your internet connection.");
//             window.location.href = "/login";
//         }
//         return Promise.reject(error);
//     }
// );


export const getRequest = async (url: string, params = {}) => {
    try {
        const response = await api.get(url, { params });
        return response;
    } catch (error) {
        throw error;
    }
};


export const postRequest = async (
    url: string,
    data: Record<string, unknown> | FormData,
    config: AxiosRequestConfig = {}
) => {
    try {
        const isForm = data instanceof FormData;
        const headers = {
          ...config.headers,
          ...(isForm ? { "Content-Type": "multipart/form-data" } : {}),
        };
        const response = await api.post(url, data, { ...config, headers });
        return response;
    } catch (error) {
        throw error;
    }
};


export const patchRequest = async (
    url: string,
    data: Record<string, unknown> | FormData,
    config: AxiosRequestConfig = {}
) => {
    try {
        const isForm = data instanceof FormData;
        const headers = {
          ...config.headers,
          ...(isForm ? { "Content-Type": "multipart/form-data" } : {}),
        };
        const response = await api.patch(url, data, { ...config, headers });
        return response;
    } catch (error) {
        throw error;
    }
};


export const deleteRequest = async (url: string) => {
    try {
      const response = await api.delete(url);
      return response;
    } catch (error) {
        throw error;
    }
};

export default api;
