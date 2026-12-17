
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function RoleProtectedRoute({ allowedRoles = [] }) {

    const { isAuthenticated, user } = useAuth();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    const userRoles = Array.isArray(user?.roles)
        ? user.roles
        : [];

    // ADMIN has access to every module.
    if (userRoles.includes("ADMIN")) {
        return <Outlet />;
    }

    const hasPermission = allowedRoles.some(
        role => userRoles.includes(role)
    );

    if (!hasPermission) {
        return <Navigate to="/access-denied" replace />;
    }

    return <Outlet />;
}

export default RoleProtectedRoute;
