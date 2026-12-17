import React, { useEffect, useState } from "react";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    IconButton,
    InputAdornment,
    Paper,
    TextField,
    Typography
} from "@mui/material";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import {
    Link as RouterLink,
    useNavigate,
    useLocation
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import advantageLogo from "./assets/advantage-logo.jpeg";

import "./LoginPage.css";


function LoginPage() {

    const navigate = useNavigate();

    const location = useLocation();

    const { login, isAuthenticated } = useAuth();


    const [username, setUsername] = useState("");

    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");


    // =========================================================
    // REDIRECT IF ALREADY AUTHENTICATED
    // =========================================================

    useEffect(() => {

        if (isAuthenticated) {

            navigate("/", {
                replace: true
            });

        }

    }, [isAuthenticated, navigate]);


    // =========================================================
    // LOGIN SUBMISSION
    // =========================================================

    const handleSubmit = async (event) => {

        event.preventDefault();


        if (!username.trim() || !password) {

            setError(
                "Please enter your username and password."
            );

            return;

        }


        setLoading(true);

        setError("");


        try {

            await login({

                username: username.trim(),

                password

            });


            const destination =
                location.state?.from?.pathname || "/";


            navigate(destination, {
                replace: true
            });


        } catch (err) {

            const data = err.response?.data;


            let message =
                "Unable to sign in. Please check your credentials.";


            if (
                typeof data === "string" &&
                data.trim()
            ) {

                message = data;

            } else if (data?.message) {

                message = data.message;

            } else if (
                err.response?.status === 401
            ) {

                message = "Invalid username or password.";

            } else if (
                err.response?.status === 403
            ) {

                message =
                    "Your account does not have permission to sign in.";

            } else if (!err.response) {

                message =
                    "Cannot connect to the TPS server. Check whether the backend is running.";

            }


            setError(message);


        } finally {

            setLoading(false);

        }

    };


    // =========================================================
    // RENDER
    // =========================================================

    return (

        <Box className="login-page">

            <Container
                maxWidth="sm"
                className="login-container"
            >

                <Paper
                    elevation={0}
                    className="login-card"
                >

                    {/* ========================================= */}
                    {/* COMPANY BRANDING */}
                    {/* ========================================= */}

                    <Box
                        className="login-brand"
                    >

                        <Box
                            className="login-logo-wrapper"
                        >

                            <img
                                src={advantageLogo}
                                alt="Advantage Industrial Suppliers"
                                className="login-company-logo"
                            />

                        </Box>


                        <Typography
                            component="h1"
                            className="login-company-name"
                        >

                            Advantage Industrial Suppliers

                        </Typography>


                        <Typography
                            component="p"
                            className="login-company-subtitle"
                        >

                            TRANSACTION PROCESSING SYSTEM

                        </Typography>

                    </Box>


                    {/* ========================================= */}
                    {/* LOGIN HEADING */}
                    {/* ========================================= */}

                    <Box
                        className="login-heading"
                    >

                        <Typography
                            component="h2"
                            className="login-heading-title"
                        >

                            Sign in to your account

                        </Typography>

                    </Box>


                    {/* ========================================= */}
                    {/* ERROR MESSAGE */}
                    {/* ========================================= */}

                    {error && (

                        <Alert
                            severity="error"
                            sx={{
                                mb: 2,
                                borderRadius: 2
                            }}
                            onClose={() => setError("")}
                        >

                            {error}

                        </Alert>

                    )}


                    {/* ========================================= */}
                    {/* LOGIN FORM */}
                    {/* ========================================= */}

                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                        className="login-form"
                    >

                        {/* USERNAME */}

                        <TextField
                            label="Username"
                            value={username}
                            onChange={(event) =>
                                setUsername(event.target.value)
                            }
                            fullWidth
                            required
                            autoComplete="username"
                            disabled={loading}
                            margin="normal"
                            autoFocus
                            className="login-field"
                        />


                        {/* PASSWORD */}

                        <TextField
                            label="Password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            fullWidth
                            required
                            autoComplete="current-password"
                            disabled={loading}
                            margin="normal"
                            className="login-field"

                            InputProps={{

                                endAdornment: (

                                    <InputAdornment position="end">

                                        <IconButton
                                            onClick={() =>
                                                setShowPassword(
                                                    (previous) => !previous
                                                )
                                            }
                                            edge="end"
                                            aria-label={
                                                showPassword
                                                    ? "Hide password"
                                                    : "Show password"
                                            }
                                            disabled={loading}
                                        >

                                            {showPassword
                                                ? <VisibilityOff />
                                                : <Visibility />
                                            }

                                        </IconButton>

                                    </InputAdornment>

                                )

                            }}

                        />


                        {/* SIGN IN BUTTON */}

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            disabled={loading}
                            className="login-submit-btn"
                        >

                            {loading ? (

                                <CircularProgress
                                    size={23}
                                    color="inherit"
                                />

                            ) : (

                                "Sign In"

                            )}

                        </Button>

                    </Box>


                    {/* ========================================= */}
                    {/* REGISTRATION LINK */}
                    {/* ========================================= */}

                    <Box
                        className="login-register-section"
                    >

                        <Typography
                            variant="body2"
                            className="login-register-text"
                        >

                            New user?

                        </Typography>


                        <Button
                            component={RouterLink}
                            to="/register"
                            size="small"
                            variant="text"
                            className="login-register-button"
                            disabled={loading}
                        >

                            Register here

                        </Button>

                    </Box>

                </Paper>


                {/* ============================================= */}
                {/* FOOTER */}
                {/* ============================================= */}

                <Typography
                    className="login-copyright"
                >

                    Advantage Industrial Suppliers

                </Typography>

            </Container>

        </Box>

    );

}

export default LoginPage;