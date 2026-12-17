
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography
} from "@mui/material";

import api from "./services/api";

const ROLE_OPTIONS = [
    { value: "SALES", label: "Sales User" },
    { value: "PURCHASE", label: "Purchase User" },
    { value: "INVENTORY", label: "Inventory User" }
];


function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString();
}

function getStatusColor(status) {
    switch (status) {
        case "APPROVED":
            return "success";
        case "REJECTED":
            return "error";
        default:
            return "warning";
    }
}

function normalizeResponse(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.requests)) return data.requests;

    return [];
}

function AdminRegistrationPage() {

    const [requests, setRequests] = useState([]);
    const [filter, setFilter] = useState("PENDING");

    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [selectedRequest, setSelectedRequest] = useState(null);

    const [approvalOpen, setApprovalOpen] = useState(false);
    const [rejectionOpen, setRejectionOpen] = useState(false);

    const [approvedRole, setApprovedRole] = useState("SALES");
    const [rejectionReason, setRejectionReason] = useState("");

    const loadRequests = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            // Fetch all requests once.
            const response = await api.get(
                "/admin/registration-requests",
                {
                    params: { status: "ALL" }
                }
            );

            const records = normalizeResponse(response.data);

            setRequests(records);

            console.log(
                "Registration requests loaded:",
                records
            );

        } catch (err) {

            console.error(
                "Unable to retrieve registration requests:",
                err
            );

            const data = err.response?.data;

            setError(
                data?.message ||
                (typeof data === "string" ? data : null) ||
                "Unable to retrieve registration requests. Please check your ADMIN login."
            );

            setRequests([]);

        } finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    const counts = useMemo(() => ({
        ALL: requests.length,
        PENDING: requests.filter(
            item => item.status === "PENDING"
        ).length,
        APPROVED: requests.filter(
            item => item.status === "APPROVED"
        ).length,
        REJECTED: requests.filter(
            item => item.status === "REJECTED"
        ).length
    }), [requests]);

    const visibleRequests = useMemo(() => {
        if (filter === "ALL") return requests;

        return requests.filter(
            item => item.status === filter
        );
    }, [requests, filter]);

    const openApproval = (request) => {
        setSelectedRequest(request);
        setApprovedRole(request.requestedRoleCode || "SALES");
        setApprovalOpen(true);
        setError("");
    };

    const openRejection = (request) => {
        setSelectedRequest(request);
        setRejectionReason("");
        setRejectionOpen(true);
        setError("");
    };

    const handleApprove = async () => {

        if (!selectedRequest) return;

        setActionLoading(true);
        setError("");

        try {

            const response = await api.post(
                `/admin/registration-requests/${selectedRequest.requestId}/approve`,
                {
                    approvedRoleCode: approvedRole
                }
            );

            setSuccess(
                response.data?.message ||
                "User registration approved successfully."
            );

            setApprovalOpen(false);
            setSelectedRequest(null);

            await loadRequests();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to approve the registration request."
            );

        } finally {
            setActionLoading(false);
        }
    };

    const handleReject = async () => {

        if (!selectedRequest) return;

        if (rejectionReason.trim().length < 5) {
            setError(
                "Please enter a rejection reason of at least 5 characters."
            );
            return;
        }

        setActionLoading(true);
        setError("");

        try {

            const response = await api.post(
                `/admin/registration-requests/${selectedRequest.requestId}/reject`,
                {
                    reason: rejectionReason.trim()
                }
            );

            setSuccess(
                response.data?.message ||
                "Registration request rejected."
            );

            setRejectionOpen(false);
            setSelectedRequest(null);

            await loadRequests();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to reject the registration request."
            );

        } finally {
            setActionLoading(false);
        }
    };

    const closeDialogs = () => {

        if (actionLoading) return;

        setApprovalOpen(false);
        setRejectionOpen(false);
        setSelectedRequest(null);
        setError("");
    };

    return (
        <Box sx={{ p: { xs: 2, md: 3 } }}>

            {/* HEADER */}

            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 2,
                    mb: 3
                }}
            >
                <Box>
                    <Typography
                        variant="h5"
                        fontWeight={700}
                        color="#1e293b"
                    >
                        Registration Requests
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Review and manage new employee access requests.
                    </Typography>
                </Box>

                <Button
                    variant="outlined"
                    onClick={loadRequests}
                    disabled={loading || actionLoading}
                    sx={{ textTransform: "none" }}
                >
                    Refresh Requests
                </Button>
            </Box>

            {/* ALERTS */}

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
                    onClose={() => setSuccess("")}
                >
                    {success}
                </Alert>
            )}

            {/* SUMMARY CARDS */}

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "repeat(2, 1fr)",
                        md: "repeat(4, 1fr)"
                    },
                    gap: 2,
                    mb: 3
                }}
            >
                {[
                    { label: "Total Requests", key: "ALL" },
                    { label: "Pending", key: "PENDING" },
                    { label: "Approved", key: "APPROVED" },
                    { label: "Rejected", key: "REJECTED" }
                ].map(item => (
                    <Card
                        key={item.key}
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                    >
                        <CardContent>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {item.label}
                            </Typography>

                            <Typography
                                variant="h4"
                                fontWeight={700}
                                sx={{ mt: 1, color: "#1e293b" }}
                            >
                                {counts[item.key]}
                            </Typography>
                        </CardContent>
                    </Card>
                ))}
            </Box>

            {/* FILTER */}

            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    mb: 3
                }}
            >
                <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Request Status</InputLabel>

                    <Select
                        value={filter}
                        label="Request Status"
                        onChange={event => setFilter(event.target.value)}
                    >
                        <MenuItem value="ALL">All Requests</MenuItem>
                        <MenuItem value="PENDING">Pending</MenuItem>
                        <MenuItem value="APPROVED">Approved</MenuItem>
                        <MenuItem value="REJECTED">Rejected</MenuItem>
                    </Select>
                </FormControl>

                <Typography variant="body2" color="text.secondary">
                    {visibleRequests.length} request(s)
                </Typography>
            </Box>

            {/* REQUEST LIST */}

            {loading ? (

                <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                    <CircularProgress />
                </Box>

            ) : visibleRequests.length === 0 ? (

                <Card variant="outlined" sx={{ textAlign: "center", py: 5 }}>
                    <CardContent>
                        <Typography variant="h6" color="text.secondary">
                            No {filter === "ALL" ? "" : filter.toLowerCase()} registration requests
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1 }}
                        >
                            New registration requests will appear here.
                        </Typography>
                    </CardContent>
                </Card>

            ) : (

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            md: "repeat(2, minmax(0, 1fr))"
                        },
                        gap: 2
                    }}
                >

                    {visibleRequests.map(request => (

                        <Card
                            key={request.requestId}
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                                display: "flex",
                                flexDirection: "column"
                            }}
                        >

                            <CardContent sx={{ flexGrow: 1 }}>

                                <Box
                                    sx={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        gap: 1
                                    }}
                                >
                                    <Box>
                                        <Typography
                                            variant="h6"
                                            fontWeight={700}
                                        >
                                            {request.fullName}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Request #{request.requestId}
                                        </Typography>
                                    </Box>

                                    <Chip
                                        size="small"
                                        label={request.status}
                                        color={getStatusColor(request.status)}
                                    />
                                </Box>

                                <Box sx={{ mt: 2, display: "grid", gap: 1 }}>

                                    <Typography variant="body2">
                                        <strong>Username:</strong> {request.username}
                                    </Typography>

                                    <Typography variant="body2">
                                        <strong>Email:</strong> {request.email}
                                    </Typography>

                                    <Typography variant="body2">
                                        <strong>Requested role:</strong> {request.requestedRoleCode}
                                    </Typography>

                                    <Typography variant="body2">
                                        <strong>Submitted:</strong> {formatDate(request.requestedAt)}
                                    </Typography>

                                    {request.approvedRoleCode && (
                                        <Typography variant="body2">
                                            <strong>Approved role:</strong> {request.approvedRoleCode}
                                        </Typography>
                                    )}

                                    {request.reviewedAt && (
                                        <Typography variant="body2">
                                            <strong>Reviewed at:</strong> {formatDate(request.reviewedAt)}
                                        </Typography>
                                    )}

                                    {request.rejectionReason && (
                                        <Alert severity="error">
                                            <strong>Rejection reason:</strong>{" "}
                                            {request.rejectionReason}
                                        </Alert>
                                    )}

                                </Box>

                            </CardContent>

                            {request.status === "PENDING" && (
                                <Box
                                    sx={{
                                        display: "flex",
                                        gap: 1,
                                        px: 2,
                                        pb: 2
                                    }}
                                >

                                    <Button
                                        variant="contained"
                                        color="success"
                                        onClick={() => openApproval(request)}
                                        sx={{ textTransform: "none" }}
                                    >
                                        Approve
                                    </Button>

                                    <Button
                                        variant="outlined"
                                        color="error"
                                        onClick={() => openRejection(request)}
                                        sx={{ textTransform: "none" }}
                                    >
                                        Reject
                                    </Button>

                                </Box>
                            )}

                        </Card>

                    ))}

                </Box>

            )}

            {/* APPROVAL DIALOG */}

            <Dialog
                open={approvalOpen}
                onClose={closeDialogs}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Approve Registration</DialogTitle>

                <DialogContent>

                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Approve the registration request for{" "}
                        <strong>{selectedRequest?.fullName}</strong>.
                    </Typography>

                    <FormControl fullWidth sx={{ mt: 1 }}>
                        <InputLabel>Approved Role</InputLabel>

                        <Select
                            value={approvedRole}
                            label="Approved Role"
                            onChange={event => setApprovedRole(event.target.value)}
                        >
                            {ROLE_OPTIONS.map(role => (
                                <MenuItem key={role.value} value={role.value}>
                                    {role.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <Alert severity="info" sx={{ mt: 2 }}>
                        ADMIN cannot be assigned through public registration.
                    </Alert>

                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={closeDialogs} disabled={actionLoading}>
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        color="success"
                        onClick={handleApprove}
                        disabled={actionLoading}
                    >
                        {actionLoading ? "Approving..." : "Confirm Approval"}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* REJECTION DIALOG */}

            <Dialog
                open={rejectionOpen}
                onClose={closeDialogs}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Reject Registration</DialogTitle>

                <DialogContent>

                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Provide a reason for rejecting{" "}
                        <strong>{selectedRequest?.fullName}</strong>.
                    </Typography>

                    <TextField
                        label="Rejection Reason"
                        value={rejectionReason}
                        onChange={event => setRejectionReason(event.target.value)}
                        fullWidth
                        multiline
                        minRows={3}
                        inputProps={{ maxLength: 500 }}
                        helperText={`${rejectionReason.length}/500 characters`}
                    />

                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={closeDialogs} disabled={actionLoading}>
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        color="error"
                        onClick={handleReject}
                        disabled={actionLoading || rejectionReason.trim().length < 5}
                    >
                        {actionLoading ? "Rejecting..." : "Confirm Rejection"}
                    </Button>
                </DialogActions>
            </Dialog>

        </Box>
    );
}

export default AdminRegistrationPage;
