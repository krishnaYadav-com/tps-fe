import React from "react";
import api from "./services/api";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControl,
    IconButton,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    TextField,
    Typography
} from "@mui/material";

import {
    AccountBalanceWallet,
    Refresh,
    Search,
    WarningAmber,
    Payments,
    EventBusy,
    Close
} from "@mui/icons-material";

import { DataGrid } from "@mui/x-data-grid";

import "./ReceivableInquiryPage.css";


class ReceivableInquiryPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            transactions: [],

            summary: {
                salesOutstanding: 0,
                overdueSales: 0,
                purchaseAmountToVerify: 0,
                pastDuePurchaseAmountToVerify: 0,
                unverifiedSalesCount: 0,
                totalTransactions: 0
            },

            loading: true,
            error: "",

            search: "",
            typeFilter: "ALL",
            statusFilter: "ALL",

            dueFrom: "",
            dueTo: "",

            selectedTransaction: null,
            detailDialogOpen: false
        };
    }


    componentDidMount() {
        this.loadInquiry();
    }


    // =========================================================
    // FETCH DATA FROM BACKEND
    // =========================================================

    loadInquiry = async () => {

        this.setState({
            loading: true,
            error: ""
        });

        try {

            const {
                search,
                typeFilter,
                statusFilter,
                dueFrom,
                dueTo
            } = this.state;

            const params = {
                type: typeFilter,
                status: statusFilter
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (dueFrom) {
                params.dueFrom = dueFrom;
            }

            if (dueTo) {
                params.dueTo = dueTo;
            }

            const response = await api.get(
                "/receivable-inquiry",
                { params }
            );

            const data = response.data || {};

            this.setState({

                transactions: Array.isArray(data.transactions)
                    ? data.transactions
                    : [],

                summary: data.summary || {},

                loading: false,
                error: ""

            });

        } catch (error) {

            console.error(
                "Unable to load Receivable Inquiry:",
                error
            );

            this.setState({

                loading: false,

                error: this.getErrorMessage(
                    error,
                    "Unable to load Receivable Inquiry."
                )

            });
        }
    };


    // =========================================================
    // ERROR HANDLING
    // =========================================================

    getErrorMessage = (error, fallback) => {

        if (error.response?.data) {

            const data = error.response.data;

            if (typeof data === "string") {
                return data;
            }

            if (data.message) {
                return data.message;
            }
        }

        if (error.response?.status === 401) {
            return "Your session has expired. Please sign in again.";
        }

        if (error.response?.status === 403) {
            return "You do not have permission to access this page.";
        }

        return error.message || fallback;
    };


    // =========================================================
    // DISPLAY FORMATTING ONLY
    // These methods do not calculate financial values.
    // =========================================================

    formatAmount = (amount) => {

        if (amount === null || amount === undefined) {
            return "Not available";
        }

        return `₹${Number(amount).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    };


    formatDate = (date) => {

        if (!date) {
            return "—";
        }

        const parts = String(date).split("-");

        if (parts.length !== 3) {
            return date;
        }

        const parsedDate = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
        );

        return parsedDate.toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );
    };


    // =========================================================
    // FILTER INPUT HANDLERS
    // These only store user selections.
    // Filtering is done by the backend.
    // =========================================================

    handleSearchChange = (event) => {

        this.setState({
            search: event.target.value
        });
    };


    handleTypeChange = (event) => {

        this.setState({
            typeFilter: event.target.value
        });
    };


    handleStatusChange = (event) => {

        this.setState({
            statusFilter: event.target.value
        });
    };


    handleDueFromChange = (event) => {

        this.setState({
            dueFrom: event.target.value
        });
    };


    handleDueToChange = (event) => {

        this.setState({
            dueTo: event.target.value
        });
    };


    handleResetFilters = () => {

        this.setState({

            search: "",
            typeFilter: "ALL",
            statusFilter: "ALL",
            dueFrom: "",
            dueTo: ""

        }, this.loadInquiry);
    };


    // =========================================================
    // TRANSACTION DETAIL DIALOG
    // Uses the selected API response row directly.
    // =========================================================

    handleOpenDetails = (transaction) => {

        this.setState({

            selectedTransaction: transaction,

            detailDialogOpen: true

        });
    };


    handleCloseDetails = () => {

        this.setState({

            detailDialogOpen: false,

            selectedTransaction: null

        });
    };


    // =========================================================
    // SUMMARY CARD
    // All financial values come directly from API response.
    // =========================================================

    renderMetricCard = (
        title,
        value,
        subtitle,
        icon,
        color,
        background
    ) => {

        return (

            <Card
                className="receivable-metric-card"
                elevation={0}
            >

                <CardContent>

                    <div className="receivable-metric-top">

                        <div>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {title}
                            </Typography>

                            <Typography
                                variant="h5"
                                fontWeight={700}
                                sx={{
                                    color,
                                    marginTop: "9px"
                                }}
                            >
                                {this.formatAmount(value)}
                            </Typography>

                        </div>

                        <div
                            className="receivable-metric-icon"
                            style={{
                                backgroundColor: background,
                                color
                            }}
                        >

                            {icon}

                        </div>

                    </div>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {subtitle}
                    </Typography>

                </CardContent>

            </Card>
        );
    };


    // =========================================================
    // GRID COLUMNS
    // All business values come directly from backend.
    // =========================================================

    getColumns = () => {

        return [

            {
                field: "transactionNo",
                headerName: "Transaction No",
                width: 185,

                renderCell: (params) => (

                    <Button
                        variant="text"
                        size="small"
                        onClick={() =>
                            this.handleOpenDetails(params.row)
                        }
                        sx={{
                            textTransform: "none",
                            fontWeight: 700,
                            minWidth: 0,
                            justifyContent: "flex-start"
                        }}
                    >

                        {params.value ||
                            params.row.transactionId}

                    </Button>
                )
            },

            {
                field: "transactionType",
                headerName: "Type",
                width: 115,

                renderCell: (params) => (

                    <Chip
                        label={
                            params.value === "SALES"
                                ? "Sales"
                                : "Purchase"
                        }
                        size="small"
                        color={
                            params.value === "SALES"
                                ? "primary"
                                : "secondary"
                        }
                        variant="outlined"
                    />
                )
            },

            {
                field: "partyName",
                headerName: "Party Name",
                width: 180
            },

            {
                field: "transactionDate",
                headerName: "Transaction Date",
                width: 145,

                renderCell: (params) =>
                    this.formatDate(params.value)
            },

            {
                field: "paymentDueDate",
                headerName: "Due Date",
                width: 135,

                renderCell: (params) =>
                    this.formatDate(params.value)
            },

            {
                field: "invoiceAmount",
                headerName: "Invoice Amount",
                width: 145,

                renderCell: (params) =>
                    this.formatAmount(params.value)
            },

            {
                field: "displayAmount",
                headerName: "Outstanding / Verify",
                width: 190,

                renderCell: (params) => (

                    <Stack spacing={0}>

                        <Typography fontWeight={700}>
                            {this.formatAmount(params.value)}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {params.row.displayAmountLabel}
                        </Typography>

                    </Stack>
                )
            },

            {
                field: "overdueDays",
                headerName: "Overdue Days",
                width: 115,

                renderCell: (params) => (

                    <Typography
                        fontWeight={700}
                        color={
                            params.value > 0
                                ? "error.main"
                                : "text.primary"
                        }
                    >
                        {params.value > 0
                            ? `${params.value} days`
                            : "—"}
                    </Typography>
                )
            },

            {
                field: "processStepLabel",
                headerName: "Current Process Step",
                width: 195,

                renderCell: (params) => (

                    <Typography
                        variant="body2"
                        fontWeight={600}
                    >
                        {params.value || "—"}
                    </Typography>
                )
            },

            {
                field: "statusLabel",
                headerName: "Status",
                width: 210,

                renderCell: (params) => (

                    <Chip
                        label={params.value || "Unknown"}
                        color={
                            params.row.statusSeverity || "default"
                        }
                        size="small"
                        sx={{
                            fontWeight: 600
                        }}
                    />
                )
            }

        ];
    };


    // =========================================================
    // DIALOG FIELD
    // =========================================================

    renderDetailField = (label, value) => {

        return (

            <div className="receivable-detail-field">

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {label}
                </Typography>

                <Typography
                    variant="body1"
                    fontWeight={600}
                >
                    {value === null ||
                     value === undefined ||
                     value === ""
                        ? "—"
                        : value}
                </Typography>

            </div>
        );
    };


    // =========================================================
    // READ-ONLY DETAIL DIALOG
    // =========================================================

    renderTransactionDialog = () => {

        const transaction =
            this.state.selectedTransaction;

        if (!transaction) {
            return null;
        }

        return (

            <Dialog
                open={this.state.detailDialogOpen}
                onClose={this.handleCloseDetails}
                fullWidth
                maxWidth="md"
            >

                <DialogTitle
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        pr: 2
                    }}
                >

                    <div>

                        <Typography
                            variant="h6"
                            fontWeight={700}
                        >
                            Transaction Details
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {transaction.transactionNo}
                        </Typography>

                    </div>

                    <IconButton
                        onClick={this.handleCloseDetails}
                        aria-label="Close transaction details"
                    >
                        <Close />
                    </IconButton>

                </DialogTitle>


                <DialogContent dividers>

                    <Alert
                        severity="info"
                        sx={{ mb: 3 }}
                    >
                        Read-only transaction information.
                        No changes can be made from this dialog.
                    </Alert>


                    <Typography
                        variant="subtitle1"
                        fontWeight={700}
                        sx={{ mb: 2 }}
                    >
                        Transaction Information
                    </Typography>


                    <div className="receivable-detail-grid">

                        {this.renderDetailField(
                            "Transaction Number",
                            transaction.transactionNo
                        )}

                        {this.renderDetailField(
                            "Transaction ID",
                            transaction.transactionId
                        )}

                        {this.renderDetailField(
                            "Transaction Type",
                            transaction.transactionType
                        )}

                        {this.renderDetailField(
                            "Party Name",
                            transaction.partyName
                        )}

                        {this.renderDetailField(
                            "Transaction Date",
                            this.formatDate(transaction.transactionDate)
                        )}

                        {this.renderDetailField(
                            "Payment Due Date",
                            this.formatDate(transaction.paymentDueDate)
                        )}

                    </div>


                    <Divider sx={{ my: 3 }} />


                    <Typography
                        variant="subtitle1"
                        fontWeight={700}
                        sx={{ mb: 2 }}
                    >
                        Payment Information
                    </Typography>


                    <div className="receivable-detail-grid">

                        {this.renderDetailField(
                            "Invoice Amount",
                            this.formatAmount(transaction.invoiceAmount)
                        )}

                        {this.renderDetailField(
                            "Amount Paid",
                            transaction.amountPaid == null
                                ? "Not tracked in TPS"
                                : this.formatAmount(transaction.amountPaid)
                        )}

                        {this.renderDetailField(
                            "Outstanding Amount",
                            transaction.outstandingAmount == null
                                ? "Not available"
                                : this.formatAmount(
                                    transaction.outstandingAmount
                                )
                        )}

                        {this.renderDetailField(
                            "Amount Requiring Verification",
                            transaction.amountToVerify == null
                                ? "Not applicable"
                                : this.formatAmount(
                                    transaction.amountToVerify
                                )
                        )}

                        {this.renderDetailField(
                            "Display Amount Description",
                            transaction.displayAmountLabel
                        )}

                        {this.renderDetailField(
                            "Overdue Days",
                            transaction.overdueDays
                        )}

                    </div>


                    <Divider sx={{ my: 3 }} />


                    <Typography
                        variant="subtitle1"
                        fontWeight={700}
                        sx={{ mb: 2 }}
                    >
                        Current Transaction Status
                    </Typography>


                    <div className="receivable-detail-grid">

                        {this.renderDetailField(
                            "Current Process Step",
                            transaction.processStepLabel
                        )}

                        {this.renderDetailField(
                            "Payment Tracking",
                            transaction.paymentTracking
                        )}

                        <div className="receivable-detail-field">

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Payment Status
                            </Typography>

                            <div>

                                <Chip
                                    label={transaction.statusLabel}
                                    color={
                                        transaction.statusSeverity ||
                                        "default"
                                    }
                                    size="small"
                                    sx={{
                                        mt: 0.5,
                                        fontWeight: 700
                                    }}
                                />

                            </div>

                        </div>

                    </div>

                </DialogContent>


                <DialogActions sx={{ px: 3, py: 2 }}>

                    <Button
                        variant="contained"
                        onClick={this.handleCloseDetails}
                    >
                        Close
                    </Button>

                </DialogActions>

            </Dialog>
        );
    };


    // =========================================================
    // RENDER
    // =========================================================

    render() {

        const {
            loading,
            error,
            transactions,
            summary,

            search,
            typeFilter,
            statusFilter,

            dueFrom,
            dueTo
        } = this.state;


        if (
            loading &&
            transactions.length === 0
        ) {

            return (

                <div className="receivable-loading">

                    <CircularProgress />

                    <Typography color="text.secondary">
                        Loading Receivable Inquiry...
                    </Typography>

                </div>
            );
        }


        return (

            <div className="receivable-inquiry-page">


                {/* PAGE HEADING */}

                <div className="receivable-page-heading">

                    <div>

                        <Typography
                            variant="h5"
                            fontWeight="bold"
                        >
                            Receivable Inquiry
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                        >
                            Monitor Sales receivables and Purchase
                            payments requiring verification.
                        </Typography>

                    </div>


                    <Button
                        variant="outlined"
                        startIcon={<Refresh />}
                        onClick={this.loadInquiry}
                        disabled={loading}
                    >
                        Refresh
                    </Button>

                </div>


                {/* PAYMENT TRACKING NOTICE */}

                <Alert
                    severity="info"
                    icon={<WarningAmber />}
                    sx={{ mb: 2 }}
                >
                    Sales payments use the existing TPS
                    confirmation record. Purchase payments are
                    handled outside TPS and require external
                    verification.
                </Alert>


                {/* ERROR */}

                {error && (

                    <Alert
                        severity="error"
                        sx={{ mb: 2 }}
                    >
                        {error}
                    </Alert>

                )}


                {/* SUMMARY CARDS - BACKEND VALUES ONLY */}

                <div className="receivable-metrics-grid">

                    {this.renderMetricCard(
                        "Sales Outstanding",
                        summary.salesOutstanding,
                        "Confirmed unpaid Sales amounts",
                        <AccountBalanceWallet />,
                        "#2563eb",
                        "#eff6ff"
                    )}

                    {this.renderMetricCard(
                        "Overdue Sales",
                        summary.overdueSales,
                        "Confirmed unpaid Sales past due",
                        <EventBusy />,
                        "#dc2626",
                        "#fef2f2"
                    )}

                    {this.renderMetricCard(
                        "Purchase Amount to Verify",
                        summary.purchaseAmountToVerify,
                        "Purchase amounts requiring verification",
                        <Payments />,
                        "#b45309",
                        "#fffbeb"
                    )}

                    {this.renderMetricCard(
                        "Past-Due Purchases to Verify",
                        summary.pastDuePurchaseAmountToVerify,
                        "Purchase amounts past their due date",
                        <WarningAmber />,
                        "#9333ea",
                        "#faf5ff"
                    )}

                </div>


                {summary.unverifiedSalesCount > 0 && (

                    <Alert
                        severity="warning"
                        sx={{ mb: 2 }}
                    >
                        {summary.unverifiedSalesCount} Sales
                        transaction(s) require payment confirmation.
                    </Alert>

                )}


                {/* FILTER CARD */}

                <Card
                    className="receivable-filter-card"
                    elevation={0}
                >

                    <CardContent>

                        <div className="receivable-filter-heading">

                            <div>

                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                >
                                    Transaction Filters
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Select filters and load the matching
                                    transactions from the backend.
                                </Typography>

                            </div>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {transactions.length} records returned
                            </Typography>

                        </div>


                        <div className="receivable-filters-grid">

                            <TextField
                                label="Search Transaction / Party"
                                placeholder="Transaction no., party, process step..."
                                value={search}
                                onChange={this.handleSearchChange}
                                size="small"
                                fullWidth
                                InputProps={{
                                    startAdornment: (
                                        <Search
                                            sx={{
                                                color: "text.secondary",
                                                mr: 1
                                            }}
                                        />
                                    )
                                }}
                            />


                            <FormControl size="small" fullWidth>

                                <InputLabel>
                                    Transaction Type
                                </InputLabel>

                                <Select
                                    value={typeFilter}
                                    label="Transaction Type"
                                    onChange={this.handleTypeChange}
                                >

                                    <MenuItem value="ALL">
                                        All Transactions
                                    </MenuItem>

                                    <MenuItem value="SALES">
                                        Sales
                                    </MenuItem>

                                    <MenuItem value="PURCHASE">
                                        Purchase
                                    </MenuItem>

                                </Select>

                            </FormControl>


                            <FormControl size="small" fullWidth>

                                <InputLabel>
                                    Payment Status
                                </InputLabel>

                                <Select
                                    value={statusFilter}
                                    label="Payment Status"
                                    onChange={this.handleStatusChange}
                                >

                                    <MenuItem value="ALL">
                                        All Statuses
                                    </MenuItem>

                                    <MenuItem value="OVERDUE">
                                        Overdue
                                    </MenuItem>

                                    <MenuItem value="DUE_TODAY">
                                        Due Today
                                    </MenuItem>

                                    <MenuItem value="UPCOMING">
                                        Upcoming
                                    </MenuItem>

                                    <MenuItem value="PAID">
                                        Paid
                                    </MenuItem>

                                    <MenuItem value="UNVERIFIED">
                                        Verification Required
                                    </MenuItem>

                                    <MenuItem value="NO_DUE_DATE">
                                        No Due Date
                                    </MenuItem>

                                </Select>

                            </FormControl>


                            <TextField
                                label="Due Date From"
                                type="date"
                                size="small"
                                value={dueFrom}
                                onChange={this.handleDueFromChange}
                                InputLabelProps={{
                                    shrink: true
                                }}
                                fullWidth
                            />


                            <TextField
                                
                                type="date"
                                size="small"
                                value={dueTo}
                                onChange={this.handleDueToChange}
                                InputLabelProps={{
                                    shrink: true
                                }}
                                fullWidth
                            />


                            <Button
                                variant="contained"
                                onClick={this.loadInquiry}
                                disabled={loading}
                            >
                                Apply Filters
                            </Button>

                        </div>


                        <div
                            style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                marginTop: "12px"
                            }}
                        >

                            <Button
                                variant="text"
                                onClick={this.handleResetFilters}
                                disabled={loading}
                            >
                                Clear Filters
                            </Button>

                        </div>

                    </CardContent>

                </Card>


                {/* GRID */}

                <Card
                    className="receivable-grid-card"
                    elevation={0}
                >

                    <CardContent>

                        <div className="receivable-grid-heading">

                            <div>

                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                >
                                    Outstanding Transactions
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ mt: 0.5 }}
                                >
                                    Select a transaction reference
                                    to view its read-only details.
                                </Typography>

                            </div>

                        </div>


                        <DataGrid

                            rows={transactions}

                            columns={this.getColumns()}

                            getRowId={(row) =>
                                row.transactionId
                            }

                            loading={loading}

                            autoHeight

                            pageSizeOptions={[
                                10,
                                25,
                                50
                            ]}

                            disableRowSelectionOnClick

                            disableColumnSorting

                            initialState={{
                                pagination: {
                                    paginationModel: {
                                        pageSize: 10,
                                        page: 0
                                    }
                                }
                            }}

                            getRowClassName={(params) => {

                                if (
                                    params.row.statusSeverity === "error"
                                ) {
                                    return "receivable-row-overdue";
                                }

                                if (
                                    params.row.statusSeverity === "warning"
                                ) {
                                    return "receivable-row-due-today";
                                }

                                return "";
                            }}

                            sx={{

                                border: 0,

                                "& .MuiDataGrid-columnHeaders": {
                                    backgroundColor: "#f8fafc",
                                    color: "#334155",
                                    fontWeight: 700
                                },

                                "& .MuiDataGrid-cell": {
                                    display: "flex",
                                    alignItems: "center"
                                },

                                "& .MuiDataGrid-row:hover": {
                                    backgroundColor: "#f8fafc"
                                }

                            }}

                        />

                    </CardContent>

                </Card>


                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                        display: "block",
                        mt: 1
                    }}
                >
                    Read-only inquiry. Financial calculations,
                    filtering, status determination and default
                    sorting are provided by the backend.
                </Typography>


                {/* READ-ONLY DIALOG */}

                {this.renderTransactionDialog()}

            </div>
        );
    }
}

export default ReceivableInquiryPage;