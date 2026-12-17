
import React from "react";
import "./Dashboard.css";

import {
    Avatar,
    Box,
    Button,
    Divider,
    Drawer,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Typography
} from "@mui/material";

import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import advantageLogo from "./assets/advantage-logo.jpeg";

// Icons
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import MoveToInboxOutlinedIcon from "@mui/icons-material/MoveToInboxOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";


class DashboardLayout extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            drawerOpen: false
        };
    }


    // =========================================================
    // OPEN SIDEBAR
    // =========================================================

    openDrawer = () => {

        this.setState({
            drawerOpen: true
        });

    };


    // =========================================================
    // CLOSE SIDEBAR
    // =========================================================

    closeDrawer = () => {

        this.setState({
            drawerOpen: false
        });

    };


    // =========================================================
    // SIDEBAR NAVIGATION ITEM
    // =========================================================

    renderNavItem = (path, label, IconComponent) => {

        return (

            <ListItemButton
                key={path}
                component={Link}
                to={path}
                onClick={this.closeDrawer}
                sx={{

                    minHeight: 48,

                    px: 2,

                    py: 1,

                    mx: 1,

                    mb: 0.5,

                    borderRadius: "8px",

                    color: "#F8F5ED",

                    backgroundColor: "transparent",

                    textDecoration: "none",

                    "&:hover": {

                        backgroundColor: "rgba(212, 175, 55, 0.18)",

                        color: "#F2D58A"

                    },

                    "&:focus-visible": {

                        outline: "2px solid #D6B451",

                        outlineOffset: "-2px"

                    }

                }}
            >

                <ListItemIcon
                    sx={{

                        minWidth: 42,

                        color: "inherit"

                    }}
                >

                    <IconComponent
                        sx={{
                            fontSize: 22
                        }}
                    />

                </ListItemIcon>


                <ListItemText
                    primary={label}
                    primaryTypographyProps={{

                        fontSize: 14,

                        fontWeight: 500,

                        lineHeight: 1.4

                    }}
                />

            </ListItemButton>

        );

    };


    // =========================================================
    // RENDER
    // =========================================================

    render() {

        const { user, onLogout } = this.props;


        const fullName =
            user?.fullName ||
            user?.username ||
            "User";


        const username =
            user?.username || "";


        const roles =
            Array.isArray(user?.roles)
                ? user.roles
                : [];


        const isAdmin =
            roles.includes("ADMIN");


        const canSales =
            isAdmin ||
            roles.includes("SALES");


        const canPurchase =
            isAdmin ||
            roles.includes("PURCHASE");


        const canGRN =
            isAdmin ||
            roles.includes("PURCHASE") ||
            roles.includes("INVENTORY");


        return (

            <Box
                className="dashboard-wrapper"
                sx={{

                    width: "100%",

                    maxWidth: "100%",

                    minWidth: 0,

                    minHeight: "100vh",

                    overflowX: "hidden"

                }}
            >

                {/* ================================================= */}
                {/* PROFESSIONAL COMPANY HEADER */}
                {/* ================================================= */}

                <Box
                    className="dashboard-header"
                >

                    {/* MENU BUTTON */}

                    <button
                        className="menu-btn"
                        onClick={this.openDrawer}
                        aria-label="Open navigation menu"
                    >

                        <MenuIcon />

                    </button>


                    {/* COMPANY LOGO AND NAME */}

                    <Box
                        className="dashboard-brand"
                    >

                        <img
                            src={advantageLogo}
                            alt="Advantage Industrial Suppliers Logo"
                            className="dashboard-logo"
                        />


                        <Box
                            className="dashboard-brand-text"
                        >

                            <Typography
                                component="h1"
                                className="dashboard-company-name"
                            >

                                Advantage Industrial Suppliers

                            </Typography>


                            <Typography
                                component="p"
                                className="dashboard-company-subtitle"
                            >

                                Transaction Processing System

                            </Typography>

                        </Box>

                    </Box>


                    {/* LOGGED-IN USER */}

                    <Box
                        className="dashboard-user-section"
                    >

                        <Avatar
                            sx={{

                                width: 38,

                                height: 38,

                                bgcolor: "#9A6B13",

                                color: "#ffffff",

                                fontSize: 16,

                                fontWeight: 600

                            }}
                        >

                            {fullName.charAt(0).toUpperCase()}

                        </Avatar>


                        <Box
                            className="dashboard-user-details"
                        >

                            <Typography
                                variant="body2"
                                fontWeight={600}
                                sx={{

                                    color: "#382B16"

                                }}
                            >

                                {fullName}

                            </Typography>


                            <Typography
                                variant="caption"
                                sx={{

                                    color: "#816B43"

                                }}
                            >

                                {username} • {roles.join(", ")}

                            </Typography>

                        </Box>


                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<LogoutIcon />}
                            onClick={onLogout}
                            className="dashboard-logout-button"
                            sx={{

                                ml: 1,

                                textTransform: "none",

                                borderColor: "#B58B2A",

                                color: "#76520D",

                                fontWeight: 600,

                                "&:hover": {

                                    backgroundColor: "#F8F0DC",

                                    borderColor: "#987018"

                                }

                            }}
                        >

                            Logout

                        </Button>

                    </Box>

                </Box>


                {/* ================================================= */}
                {/* SIDEBAR */}
                {/* ================================================= */}

                <Drawer
                    anchor="left"
                    variant="temporary"
                    open={this.state.drawerOpen}
                    onClose={this.closeDrawer}

                    ModalProps={{
                        keepMounted: true
                    }}

                    sx={{

                        "& .MuiDrawer-paper": {

                            width: "min(280px, calc(100vw - 50px))",

                            boxSizing: "border-box",

                            height: "100dvh",

                            backgroundColor: "#403019",

                            color: "#F8F5ED",

                            borderRight: "none",

                            overflow: "hidden",

                            display: "flex",

                            flexDirection: "column"

                        }

                    }}
                >

                    <Box
                        sx={{

                            display: "flex",

                            flexDirection: "column",

                            height: "100%",

                            minHeight: 0,

                            backgroundColor: "#403019",

                            color: "#F8F5ED"

                        }}
                    >

                        {/* SIDEBAR BRAND */}

                        <Box
                            sx={{
                                px: 2.5,
                                py: 2.5
                            }}
                        >

                            <Typography
                                variant="h5"
                                fontWeight="bold"
                                sx={{

                                    color: "#E0BA58",

                                    letterSpacing: 2

                                }}
                            >

                                AIS

                            </Typography>


                            <Typography
                                variant="caption"
                                sx={{
                                    color: "#D5C6A4"
                                }}
                            >

                                Advantage Industrial Suppliers

                            </Typography>

                        </Box>


                        <Divider
                            sx={{

                                borderColor: "rgba(214, 180, 81, 0.30)"

                            }}
                        />


                        {/* USER INFORMATION */}

                        <Box
                            sx={{
                                px: 2.5,
                                py: 2
                            }}
                        >

                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1.5
                                }}
                            >

                                <Avatar
                                    sx={{

                                        width: 38,

                                        height: 38,

                                        bgcolor: "#9A6B13",

                                        color: "#ffffff"

                                    }}
                                >

                                    {fullName.charAt(0).toUpperCase()}

                                </Avatar>


                                <Box
                                    sx={{
                                        minWidth: 0
                                    }}
                                >

                                    <Typography
                                        variant="body2"
                                        fontWeight={600}
                                        sx={{
                                            color: "#ffffff"
                                        }}
                                    >

                                        {fullName}

                                    </Typography>


                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: "#D5C6A4",
                                            overflowWrap: "anywhere"
                                        }}
                                    >

                                        {roles.join(", ")}

                                    </Typography>

                                </Box>

                            </Box>

                        </Box>


                        <Divider
                            sx={{

                                borderColor: "rgba(214, 180, 81, 0.30)"

                            }}
                        />


                        {/* NAVIGATION */}

                        <Box
                            component="nav"
                            aria-label="Main navigation"
                            sx={{

                                flex: 1,

                                minHeight: 0,

                                overflowY: "auto",

                                overflowX: "hidden",

                                py: 1.5,

                                backgroundColor: "#403019",

                                "&::-webkit-scrollbar": {

                                    width: 6

                                },

                                "&::-webkit-scrollbar-thumb": {

                                    backgroundColor: "rgba(255,255,255,0.25)",

                                    borderRadius: 4

                                }

                            }}
                        >

                            <List
                                disablePadding
                                sx={{
                                    width: "100%"
                                }}
                            >

                                {/* DASHBOARD */}

                                {this.renderNavItem(
                                    "/",
                                    "Dashboard",
                                    DashboardOutlinedIcon
                                )}


                                {/* RECEIVABLE INQUIRY */}

                                {this.renderNavItem(
                                    "/receivable-inquiry",
                                    "Receivable Inquiry",
                                    AccountBalanceWalletOutlinedIcon
                                )}


                                {/* ADMIN ONLY */}

                                {isAdmin && (

                                    <>

                                        {this.renderNavItem(
                                            "/item",
                                            "Item Master",
                                            Inventory2OutlinedIcon
                                        )}


                                        {this.renderNavItem(
                                            "/party",
                                            "Party Master",
                                            GroupsOutlinedIcon
                                        )}


                                        {this.renderNavItem(
                                            "/admin/registration-requests",
                                            "Registration Requests",
                                            PersonAddAlt1OutlinedIcon
                                        )}


                                        {this.renderNavItem(
                                            "/gst-register",
                                            "GST Register",
                                            AccountBalanceOutlinedIcon
                                        )}

                                    </>

                                )}


                                {/* SALES */}

                                {canSales && (

                                    <>

                                        {this.renderNavItem(
                                            "/sales",
                                            "Sales",
                                            PointOfSaleOutlinedIcon
                                        )}


                                        {this.renderNavItem(
                                            "/invoice",
                                            "Invoice",
                                            ReceiptLongOutlinedIcon
                                        )}

                                    </>

                                )}


                                {/* PURCHASE */}

                                {canPurchase && (

                                    this.renderNavItem(
                                        "/purchases",
                                        "Purchases",
                                        ShoppingCartOutlinedIcon
                                    )

                                )}


                                {/* GRN */}

                                {canGRN && (

                                    this.renderNavItem(
                                        "/grn",
                                        "Goods Receipt Note",
                                        MoveToInboxOutlinedIcon
                                    )

                                )}


                                {/* EXPENSES */}

                                {this.renderNavItem(
                                    "/expenses",
                                    "Expenses",
                                    PaymentsOutlinedIcon
                                )}

                            </List>

                        </Box>


                        {/* SIDEBAR FOOTER */}

                        <Box
                            sx={{

                                px: 2.5,

                                py: 1.5,

                                borderTop: "1px solid rgba(214, 180, 81, 0.30)",

                                backgroundColor: "#403019"

                            }}
                        >

                            <Typography
                                variant="caption"
                                sx={{
                                    color: "#C6B38B"
                                }}
                            >

                                Advantage Industrial Suppliers TPS

                            </Typography>

                        </Box>

                    </Box>

                </Drawer>


                {/* ================================================= */}
                {/* MAIN PAGE CONTENT */}
                {/* ================================================= */}

                <Box
                    className="dashboard-content"
                    sx={{

                        width: "100%",

                        maxWidth: "100%",

                        minWidth: 0,

                        boxSizing: "border-box",

                        overflowX: "hidden"

                    }}
                >

                    <Outlet />

                </Box>

            </Box>

        );

    }

}


// =============================================================
// FUNCTIONAL WRAPPER
// =============================================================

function Dashboard(props) {

    const { user, logout } = useAuth();

    const navigate = useNavigate();


    const handleLogout = async () => {

        try {

            await (props.onLogout || logout)();

        } finally {

            navigate(
                "/login",
                {
                    replace: true
                }
            );

        }

    };


    return (

        <DashboardLayout
            user={user}
            onLogout={handleLogout}
        />

    );

}

export default Dashboard;
