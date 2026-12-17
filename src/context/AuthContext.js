
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import api from "../services/api";
import authStore from "../services/authStore";

const AuthContext = createContext(null);

const HEARTBEAT_INTERVAL_MS = 30000;
const AUTH_CHANNEL_NAME = "tps-auth-session";


function createTabId() {

    if (
        typeof window !== "undefined" &&
        window.crypto &&
        typeof window.crypto.randomUUID === "function"
    ) {
        return window.crypto.randomUUID();
    }

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
        /[xy]/g,
        (character) => {

            const random = Math.floor(Math.random() * 16);

            const value =
                character === "x"
                    ? random
                    : (random & 0x3) | 0x8;

            return value.toString(16);
        }
    );
}


export function AuthProvider({ children }) {

    const [accessToken, setAccessToken] = useState(null);
    const [user, setUser] = useState(null);

    const tabIdRef = useRef(createTabId());
    const channelRef = useRef(null);


    // =====================================================
    // CLEAR LOCAL AUTHENTICATION
    // =====================================================

    const clearLocalAuthentication = useCallback(() => {

        authStore.clearAccessToken();

        setAccessToken(null);
        setUser(null);

    }, []);


    // =====================================================
    // MULTI-TAB AUTHENTICATION
    // =====================================================

    useEffect(() => {

        if (
            typeof window === "undefined" ||
            typeof BroadcastChannel === "undefined"
        ) {
            return undefined;
        }

        const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);

        channelRef.current = channel;

        channel.onmessage = (event) => {

            const message = event.data;

            if (
                !message ||
                message.tabId === tabIdRef.current
            ) {
                return;
            }

            if (
                message.type === "SESSION_REPLACED" ||
                message.type === "SESSION_ENDED"
            ) {
                clearLocalAuthentication();
            }
        };

        return () => {

            channel.close();

            channelRef.current = null;

        };

    }, [clearLocalAuthentication]);


    // =====================================================
    // HANDLE UNAUTHORIZED RESPONSE
    // =====================================================

    useEffect(() => {

        const handleUnauthorized = () => {
            clearLocalAuthentication();
        };

        window.addEventListener(
            "tps:unauthorized",
            handleUnauthorized
        );

        return () => {

            window.removeEventListener(
                "tps:unauthorized",
                handleUnauthorized
            );

        };

    }, [clearLocalAuthentication]);


    // =====================================================
    // LOGIN
    // =====================================================

    const login = useCallback(async (credentials) => {

        const response = await api.post("/auth/login", {

            username: credentials.username,
            password: credentials.password,
            tabId: tabIdRef.current

        });

        const result = response.data;

        if (
            !result ||
            !result.accessToken ||
            !result.user
        ) {
            throw new Error(
                "The server returned an invalid login response."
            );
        }

        authStore.setAccessToken(result.accessToken);

        setAccessToken(result.accessToken);
        setUser(result.user);

        // Notify other open TPS tabs.
        if (channelRef.current) {

            channelRef.current.postMessage({
                type: "SESSION_REPLACED",
                tabId: tabIdRef.current
            });

        }

        return result.user;

    }, []);


    // =====================================================
    // EXPLICIT LOGOUT
    // =====================================================

    const logout = useCallback(async () => {

        try {

            if (authStore.hasAccessToken()) {
                await api.post("/auth/logout");
            }

        } catch (error) {

            console.warn(
                "Server logout could not be completed:",
                error.response?.data || error.message
            );

        } finally {

            clearLocalAuthentication();

            if (channelRef.current) {

                channelRef.current.postMessage({
                    type: "SESSION_ENDED",
                    tabId: tabIdRef.current
                });

            }
        }

    }, [clearLocalAuthentication]);


    // =====================================================
    // SESSION HEARTBEAT
    // =====================================================

    useEffect(() => {

        if (!accessToken) {
            return undefined;
        }

        const sendHeartbeat = async () => {

            try {

                await api.post("/auth/heartbeat");

            } catch (error) {

                // Axios interceptor handles authentication errors.
                // Temporary network errors do not immediately log out.

                if (error.response?.status !== 401) {

                    console.warn(
                        "TPS session heartbeat failed:",
                        error.message
                    );

                }
            }
        };

        // Send an initial heartbeat after login.
        sendHeartbeat();

        const intervalId = window.setInterval(
            sendHeartbeat,
            HEARTBEAT_INTERVAL_MS
        );

        return () => {
            window.clearInterval(intervalId);
        };

    }, [accessToken]);


    // =====================================================
    // AUTHENTICATION CONTEXT
    // =====================================================

    const value = {

        user,

        accessToken,

        tabId: tabIdRef.current,

        isAuthenticated: Boolean(accessToken && user),

        login,

        logout

    };


    return (

        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>

    );
}


// =====================================================
// USE AUTH HOOK
// =====================================================

export function useAuth() {

    const context = useContext(AuthContext);

    if (!context) {

        throw new Error(
            "useAuth must be used inside an AuthProvider."
        );

    }

    return context;
}


export default AuthContext;
