
import axios from "axios";
import authStore from "./authStore";

const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL || "http://localhost:8080";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
    },
    timeout: 30000
});

// Attach JWT unless the request is explicitly public.
api.interceptors.request.use(
    (config) => {

        const skipAuth = config.skipAuth === true;

        // Remove our custom option before sending the request.
        delete config.skipAuth;

        if (skipAuth) {

            // Remove any previously configured Authorization header.
            if (config.headers?.delete) {
                config.headers.delete("Authorization");
            } else if (config.headers) {
                delete config.headers.Authorization;
            }

            return config;
        }

        const token = authStore.getAccessToken();

        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle expired or invalid authentication.
api.interceptors.response.use(
    (response) => response,
    (error) => {

        if (
            error.response?.status === 401 &&
            authStore.hasAccessToken()
        ) {
            authStore.clearAccessToken();

            window.dispatchEvent(
                new Event("tps:unauthorized")
            );
        }

        return Promise.reject(error);
    }
);

export default api;
export { API_BASE_URL };
