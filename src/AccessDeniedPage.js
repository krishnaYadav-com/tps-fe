
import React from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import { Link } from "react-router-dom";

function AccessDeniedPage() {

    return (
        <Box
            sx={{
                minHeight: "70vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 3
            }}
        >
            <Paper
                elevation={2}
                sx={{
                    maxWidth: 450,
                    width: "100%",
                    p: 5,
                    textAlign: "center",
                    borderRadius: 3
                }}
            >
                <BlockIcon
                    sx={{
                        fontSize: 55,
                        color: "#dc2626",
                        mb: 2
                    }}
                />

                <Typography variant="h5" fontWeight={700}>
                    Access Denied
                </Typography>

                <Typography
                    color="text.secondary"
                    sx={{ mt: 2, mb: 3 }}
                >
                    Your account does not have permission to access
                    this module. Please contact the administrator if
                    you require additional access.
                </Typography>

                <Button
                    component={Link}
                    to="/"
                    variant="contained"
                    sx={{
                        backgroundColor: "#1e293b",
                        textTransform: "none"
                    }}
                >
                    Back to Dashboard
                </Button>
            </Paper>
        </Box>
    );
}

export default AccessDeniedPage;
