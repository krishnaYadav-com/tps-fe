
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function AdminProtectedRoute() {

    const { isAuthenticated, user } = useAuth();

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }

    const roles = Array.isArray(user?.roles)
        ? user.roles
        : [];

    if (!roles.includes("ADMIN")) {
        return (
            <Navigate
                to="/"
                replace
            />
        );
    }

    return <Outlet />;
}

export default AdminProtectedRoute;
