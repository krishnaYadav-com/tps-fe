import React from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";
import RoleProtectedRoute from "./components/RoleProtectedRoute";

import Dashboard from "./Dashboard";
import DashboardPage from "./DashboardPage";

import LoginPage from "./LoginPage";
import RegistrationPage from "./RegistrationPage";
import AdminRegistrationPage from "./AdminRegistrationPage";
import AccessDeniedPage from "./AccessDeniedPage";

import ItemPage from "./ItemPage";
import AddItem from "./AddItem";
import PartyPage from "./PartyPage";

import SalesQueuePage from "./SalesQueuePage";
import SalesPageWithNavigation from "./SalesPageWithNavigation";

import PurchaseQueuePage from "./PurchaseQueue";
import PurchasePage from "./PurchasePage";

import GRNPage from "./GRNPage";
import CreateGRN from "./CreateGRN";
import ViewGRN from "./ViewGRN";

import InvoicePreviewPage from "./InvoicePreviewPage";
import InvoicePage from "./InvoicePage";

import AwaitingDeliveryPage from "./AwaitingDeliveryPage";
import AwaitingPaymentPage from "./AwaitingPaymentPage";

import ReceivableInquiryPage from "./ReceivableInquiryPage";
import GstRegisterPage from "./GstRegisterPage";

import ExpensePage from "./ExpensePage";


// ============================================================
// DASHBOARD LAYOUT
// ============================================================

function DashboardLayout() {

    const { logout } = useAuth();

    return (
        <Dashboard onLogout={logout} />
    );
}


// ============================================================
// AUTHENTICATION FALLBACK
// ============================================================

function AuthFallback() {

    const { isAuthenticated } = useAuth();

    return (
        <Navigate
            to={isAuthenticated ? "/" : "/login"}
            replace
        />
    );
}


// ============================================================
// APPLICATION ROUTES
// ============================================================

function AppRoutes() {

    return (

        <BrowserRouter>

            <Routes>

                {/* PUBLIC ROUTES */}

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/register"
                    element={<RegistrationPage />}
                />


                {/* ============================================
                    ALL MODULE ROUTES REQUIRE LOGIN
                ============================================ */}

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/"
                        element={<DashboardLayout />}
                    >

                        {/* BUSINESS INTELLIGENCE DASHBOARD */}

                        <Route
                            index
                            element={<DashboardPage />}
                        />


                        {/* COMMON FINANCIAL INQUIRY */}

                        <Route
                            path="access-denied"
                            element={<AccessDeniedPage />}
                        />

                        <Route
                            path="receivable-inquiry"
                            element={<ReceivableInquiryPage />}
                        />


                        {/* ====================================
                            ADMIN ONLY MODULES
                        ==================================== */}

                        <Route element={
                            <RoleProtectedRoute
                                allowedRoles={["ADMIN"]}
                            />
                        }>

                            <Route
                                path="item"
                                element={<ItemPage />}
                            />

                            <Route
                                path="addItem"
                                element={<AddItem />}
                            />

                            <Route
                                path="party"
                                element={<PartyPage />}
                            />

                            <Route
                                path="admin/registration-requests"
                                element={<AdminRegistrationPage />}
                            />

                            <Route
                                path="gst-register"
                                element={<GstRegisterPage />}
                            />

                        </Route>


                        {/* ====================================
                            SALES MODULE
                        ==================================== */}

                        <Route element={
                            <RoleProtectedRoute
                                allowedRoles={["SALES"]}
                            />
                        }>

                            <Route
                                path="sales"
                                element={<SalesQueuePage />}
                            />

                            <Route
                                path="sales/:transactionNo"
                                element={<SalesPageWithNavigation />}
                            />

                            <Route
                                path="awaiting-payment/:transactionId"
                                element={<AwaitingPaymentPage />}
                            />

                            <Route
                                path="invoice"
                                element={<InvoicePage />}
                            />

                        </Route>


                        {/* ====================================
                            COMMON INVOICE AND DELIVERY ACCESS

                            Both ADMIN and SALES users can access
                            these pages.

                            Invoice preview remains inside the
                            existing authenticated React app.
                        ==================================== */}

                        <Route element={
                            <RoleProtectedRoute
                                allowedRoles={[
                                    "ADMIN",
                                    "SALES"
                                ]}
                            />
                        }>

                            <Route
                                path="awaiting-delivery/:transactionId"
                                element={<AwaitingDeliveryPage />}
                            />

                            <Route
                                path="invoice-preview/:invoiceId"
                                element={<InvoicePreviewPage />}
                            />

                        </Route>


                        {/* ====================================
                            PURCHASE MODULE
                        ==================================== */}

                        <Route element={
                            <RoleProtectedRoute
                                allowedRoles={["PURCHASE"]}
                            />
                        }>

                            <Route
                                path="purchases"
                                element={<PurchaseQueuePage />}
                            />

                            <Route
                                path="purchases/:transactionId"
                                element={<PurchasePage />}
                            />

                        </Route>


                        {/* ====================================
                            EXPENSE MODULE
                        ==================================== */}

                        <Route
                            path="expenses"
                            element={<ExpensePage />}
                        />


                        {/* ====================================
                            GRN MODULE
                        ==================================== */}

                        <Route element={
                            <RoleProtectedRoute
                                allowedRoles={[
                                    "PURCHASE",
                                    "INVENTORY"
                                ]}
                            />
                        }>

                            <Route
                                path="grn"
                                element={<GRNPage />}
                            />

                            <Route
                                path="grn/create"
                                element={<CreateGRN />}
                            />

                            <Route
                                path="grn/view/:id"
                                element={<ViewGRN />}
                            />

                        </Route>

                    </Route>

                </Route>


                {/* UNKNOWN ROUTES */}

                <Route
                    path="*"
                    element={<AuthFallback />}
                />

            </Routes>

        </BrowserRouter>

    );
}


// ============================================================
// MAIN APP
// ============================================================

function App() {

    return (

        <AuthProvider>

            <AppRoutes />

        </AuthProvider>

    );

}

export default App;