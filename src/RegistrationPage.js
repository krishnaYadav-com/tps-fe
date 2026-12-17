
import React, { useState } from "react";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    FormControl,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    TextField,
    Typography
} from "@mui/material";

import {
    Link as RouterLink,
    useNavigate
} from "react-router-dom";

import api, { API_BASE_URL } from "./services/api";

function RegistrationPage() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        username: "",
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
        requestedRoleCode: "SALES"
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");
        setSuccess("");

        console.log("Registration form submitted.");

        // FRONTEND VALIDATION

        if (!form.fullName.trim()) {
            setError("Please enter your full name.");
            return;
        }

        if (!form.username.trim()) {
            setError("Please enter a username.");
            return;
        }

        if (form.username.trim().length < 3) {
            setError("Username must contain at least 3 characters.");
            return;
        }

        if (!/^[a-zA-Z0-9._-]+$/.test(form.username.trim())) {
            setError(
                "Username can contain letters, numbers, dots, underscores and hyphens only."
            );
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError("Please enter a valid email address.");
            return;
        }

        if (form.password.length < 12) {
            setError("Password must contain at least 12 characters.");
            return;
        }

        if (new TextEncoder().encode(form.password).length > 72) {
            setError("Password cannot exceed 72 UTF-8 bytes.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("The passwords do not match.");
            return;
        }

        setLoading(true);

        const requestData = {
            username: form.username.trim(),
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            password: form.password,
            requestedRoleCode: form.requestedRoleCode
        };

        try {

            console.log(
                "Sending registration request to:",
                `${API_BASE_URL}/auth/register`
            );

            const response = await api.post(
                "/auth/register",
                requestData,
                {
                    skipAuth: true
                }
            );

            console.log(
                "Registration API response:",
                response.data
            );

            setSuccess(
                `Your registration request has been submitted successfully. Request ID: ${response.data?.requestId}. Please wait for administrator approval.`
            );

            setForm({
                username: "",
                fullName: "",
                email: "",
                password: "",
                confirmPassword: "",
                requestedRoleCode: "SALES"
            });

        } catch (err) {

            console.error("Registration API error:", err);

            const data = err.response?.data;

            let message =
                "Unable to submit your registration request.";

            if (typeof data === "string") {
                message = data;
            } else if (data?.message) {
                message = data.message;
            } else if (data?.validationErrors) {
                message = Object.values(data.validationErrors).join(", ");
            } else if (!err.response) {
                message =
                    "Cannot connect to the TPS backend. Check whether Spring Boot is running and the API URL is correct.";
            }

            setError(message);

        } finally {
            setLoading(false);
        }
    };

    return (

        <Box
            sx={{
                minHeight: "100vh",
                backgroundColor: "#f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                py: 4,
                px: 2
            }}
        >

            <Container maxWidth="sm">

                <Paper
                    elevation={4}
                    sx={{
                        p: { xs: 3, sm: 5 },
                        borderRadius: 3
                    }}
                >

                    <Typography
                        variant="h5"
                        fontWeight={700}
                        textAlign="center"
                        color="#1e293b"
                    >
                        Create an Account
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                        textAlign="center"
                        sx={{ mt: 1, mb: 3 }}
                    >
                        Advantage Industrial Suppliers
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 3 }}
                    >
                        Submit your details to request access to the
                        Transaction Processing System. Your account
                        requires administrator approval.
                    </Typography>

                    {error && (
                        <Alert
                            severity="error"
                            sx={{ mb: 2 }}
                            onClose={() => setError("")}
                        >
                            {error}
                        </Alert>
                    )}

                    {success && (
                        <Alert
                            severity="success"
                            sx={{ mb: 2 }}
                        >
                            {success}

                            <Box sx={{ mt: 2 }}>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() =>
                                        navigate("/login", {
                                            replace: true
                                        })
                                    }
                                >
                                    Go to Login
                                </Button>
                            </Box>
                        </Alert>
                    )}

                    <Box
                        component="form"
                        noValidate
                        onSubmit={handleSubmit}
                    >

                        <TextField
                            name="fullName"
                            label="Full Name"
                            value={form.fullName}
                            onChange={handleChange}
                            fullWidth
                            required
                            margin="normal"
                            disabled={loading || Boolean(success)}
                            inputProps={{ maxLength: 150 }}
                        />

                        <TextField
                            name="username"
                            label="Username"
                            value={form.username}
                            onChange={handleChange}
                            fullWidth
                            required
                            margin="normal"
                            disabled={loading || Boolean(success)}
                            autoComplete="username"
                            inputProps={{
                                minLength: 3,
                                maxLength: 80
                            }}
                            helperText="Letters, numbers, dots, underscores and hyphens only."
                        />

                        <TextField
                            name="email"
                            label="Email Address"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            fullWidth
                            required
                            margin="normal"
                            disabled={loading || Boolean(success)}
                            autoComplete="email"
                        />

                        <FormControl
                            fullWidth
                            margin="normal"
                            required
                            disabled={loading || Boolean(success)}
                        >

                            <InputLabel>
                                Requested Role
                            </InputLabel>

                            <Select
                                name="requestedRoleCode"
                                value={form.requestedRoleCode}
                                label="Requested Role"
                                onChange={handleChange}
                            >
                                <MenuItem value="SALES">
                                    Sales User
                                </MenuItem>

                                <MenuItem value="PURCHASE">
                                    Purchase User
                                </MenuItem>

                                <MenuItem value="INVENTORY">
                                    Inventory User
                                </MenuItem>
                            </Select>

                        </FormControl>

                        <TextField
                            name="password"
                            label="Password"
                            type="password"
                            value={form.password}
                            onChange={handleChange}
                            fullWidth
                            required
                            margin="normal"
                            disabled={loading || Boolean(success)}
                            autoComplete="new-password"
                            helperText="Minimum 12 characters."
                        />

                        <TextField
                            name="confirmPassword"
                            label="Confirm Password"
                            type="password"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            fullWidth
                            required
                            margin="normal"
                            disabled={loading || Boolean(success)}
                            autoComplete="new-password"
                        />

                        <Alert
                            severity="info"
                            sx={{ mt: 2, mb: 2 }}
                        >
                            Your requested role will be reviewed by
                            the administrator. You cannot assign
                            yourself the ADMIN role.
                        </Alert>

                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            disabled={loading || Boolean(success)}
                            sx={{
                                mt: 2,
                                py: 1.3,
                                backgroundColor: "#1e293b",
                                textTransform: "none",
                                fontWeight: 600,
                                "&:hover": {
                                    backgroundColor: "#334155"
                                }
                            }}
                        >
                            {loading ? (
                                <CircularProgress
                                    size={24}
                                    color="inherit"
                                />
                            ) : (
                                "Submit Registration Request"
                            )}
                        </Button>

                    </Box>

                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "center",
                            mt: 3
                        }}
                    >
                        <Button
                            component={RouterLink}
                            to="/login"
                            variant="text"
                            sx={{
                                textTransform: "none",
                                color: "#334155"
                            }}
                        >
                            Already registered? Sign in
                        </Button>
                    </Box>

                </Paper>

            </Container>

        </Box>
    );
}

export default RegistrationPage;
