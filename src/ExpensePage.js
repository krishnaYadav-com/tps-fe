import React from "react";
import api from "./services/api";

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
    Divider,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Snackbar,
    Stack,
    TextField,
    Typography
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";

import AddIcon from "@mui/icons-material/Add";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";

import AccountBalanceWalletOutlinedIcon
    from "@mui/icons-material/AccountBalanceWalletOutlined";


import PendingActionsOutlinedIcon
    from "@mui/icons-material/PendingActionsOutlined";

import LocalShippingOutlinedIcon
    from "@mui/icons-material/LocalShippingOutlined";

import PaidOutlinedIcon
    from "@mui/icons-material/PaidOutlined";


const CATEGORY_OPTIONS = [
    "Transport",
    "Fuel",
    "Office Supplies",
    "Electricity",
    "Rent",
    "Maintenance",
    "Travel",
    "Salary",
    "Telephone / Internet",
    "Packaging",
    "Bank Charges",
    "Miscellaneous"
];


const PAYMENT_MODE_OPTIONS = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" },
    { value: "CHEQUE", label: "Cheque" },
    { value: "CARD", label: "Card" },
    { value: "OTHER", label: "Other" }
];


const getTodayDate = () => {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


class ExpensePage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            // Expense records

            expenses: [],

            // Backend summary

            summary: {
                totalAmount: 0,
                paidAmount: 0,
                pendingAmount: 0,
                transportAmount: 0,
                manualExpenseAmount: 0,

                totalCount: 0,
                paidCount: 0,
                pendingCount: 0,
                transportCount: 0
            },


            // Filters

            categoryFilter: "ALL",

            paymentStatusFilter: "ALL",

            sourceTypeFilter: "ALL",

            dateFrom: "",

            dateTo: "",


            // Loading

            loading: false,

            saving: false,


            // Add Expense Dialog

            addDialogOpen: false,

            expenseDate: getTodayDate(),

            category: "",

            description: "",

            amount: "",

            paidTo: "",

            paymentStatus: "PENDING",

            paymentMode: "",

            paymentReference: "",

            paymentDate: getTodayDate(),

            relatedTransactionId: "",

            receipt: null,


            // Mark Paid Dialog

            paymentDialogOpen: false,

            selectedExpense: null,

            updatePaymentDate: getTodayDate(),

            updatePaymentMode: "BANK_TRANSFER",

            updatePaymentReference: "",


            // Snackbar

            snackbarOpen: false,

            snackbarMessage: "",

            snackbarSeverity: "success",


            // Errors

            error: ""

        };
    }


    componentDidMount() {
        this.loadExpenses();
    }


    // =========================================================
    // FORMAT AMOUNT
    // =========================================================

    formatAmount = (amount) => {

        return new Intl.NumberFormat(
            "en-IN",
            {
                style: "currency",
                currency: "INR",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        ).format(Number(amount || 0));

    };


    // =========================================================
    // FORMAT EXPENSE NUMBER
    // =========================================================

    formatExpenseNumber = (expenseId) => {

        if (!expenseId) {
            return "-";
        }

        return `EXP${String(expenseId).padStart(6, "0")}`;

    };


    // =========================================================
    // ERROR MESSAGE
    // =========================================================

    getErrorMessage = (
        error,
        defaultMessage
    ) => {

        if (
            error &&
            error.response &&
            error.response.data
        ) {

            if (
                typeof error.response.data === "string"
            ) {

                return error.response.data;

            }

            if (error.response.data.message) {

                return error.response.data.message;

            }

        }

        return defaultMessage;

    };


    // =========================================================
    // SNACKBAR
    // =========================================================

    showSnackbar = (
        message,
        severity = "success"
    ) => {

        this.setState({

            snackbarOpen: true,

            snackbarMessage: message,

            snackbarSeverity: severity

        });

    };


    handleSnackbarClose = () => {

        this.setState({
            snackbarOpen: false
        });

    };


    // =========================================================
    // LOAD EXPENSE REGISTER
    // =========================================================

    loadExpenses = () => {

        const {
            categoryFilter,
            paymentStatusFilter,
            sourceTypeFilter,
            dateFrom,
            dateTo
        } = this.state;


        const params = {};


        if (categoryFilter !== "ALL") {
            params.category = categoryFilter;
        }


        if (paymentStatusFilter !== "ALL") {
            params.paymentStatus = paymentStatusFilter;
        }


        if (sourceTypeFilter !== "ALL") {
            params.sourceType = sourceTypeFilter;
        }


        if (dateFrom) {
            params.dateFrom = dateFrom;
        }


        if (dateTo) {
            params.dateTo = dateTo;
        }


        this.setState({
            loading: true,
            error: ""
        });


        api.get(
            "/expenses",
            {
                params
            }
        )

            .then((response) => {

                const data = response.data || {};


                this.setState({

                    expenses: data.expenses || [],

                    summary: {
                        ...this.state.summary,
                        ...(data.summary || {})
                    },

                    loading: false,

                    error: ""

                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load expenses:",
                    error
                );


                this.setState({

                    loading: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to load the expense register."
                    )

                });

            });

    };


    // =========================================================
    // FILTER CHANGE
    // =========================================================

    handleFilterChange = (field, value) => {

        this.setState(
            {
                [field]: value
            },
            this.loadExpenses
        );

    };


    handleDateFilterChange = (field, value) => {

        this.setState(
            {
                [field]: value
            },
            this.loadExpenses
        );

    };


    resetFilters = () => {

        this.setState(
            {
                categoryFilter: "ALL",
                paymentStatusFilter: "ALL",
                sourceTypeFilter: "ALL",
                dateFrom: "",
                dateTo: ""
            },
            this.loadExpenses
        );

    };


    // =========================================================
    // OPEN ADD EXPENSE DIALOG
    // =========================================================

    handleOpenAddDialog = () => {

        this.setState({

            addDialogOpen: true,

            expenseDate: getTodayDate(),

            category: "",

            description: "",

            amount: "",

            paidTo: "",

            paymentStatus: "PENDING",

            paymentMode: "",

            paymentReference: "",

            paymentDate: getTodayDate(),

            relatedTransactionId: "",

            receipt: null

        });

    };


    handleCloseAddDialog = () => {

        if (this.state.saving) {
            return;
        }

        this.setState({
            addDialogOpen: false
        });

    };


    // =========================================================
    // FORM FIELD CHANGE
    // =========================================================

    handleExpenseFieldChange = (field, value) => {

        this.setState({

            [field]: value,

            error: ""

        });

    };


    // =========================================================
    // ADD PAYMENT STATUS CHANGE
    // =========================================================

    handleAddPaymentStatusChange = (event) => {

        const paymentStatus = event.target.value;

        this.setState({

            paymentStatus,

            paymentMode:
                paymentStatus === "PENDING"
                    ? ""
                    : this.state.paymentMode

        });

    };


    // =========================================================
    // RECEIPT FILE CHANGE
    // =========================================================

    handleReceiptChange = (event) => {

        const file =
            event.target.files &&
                event.target.files[0]
                ? event.target.files[0]
                : null;


        if (!file) {
            return;
        }


        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];


        if (!allowedTypes.includes(file.type)) {

            this.showSnackbar(
                "Receipt must be a PDF, JPG or PNG file.",
                "error"
            );

            event.target.value = "";

            return;

        }


        if (file.size > 10 * 1024 * 1024) {

            this.showSnackbar(
                "Receipt must not exceed 10 MB.",
                "error"
            );

            event.target.value = "";

            return;

        }


        this.setState({
            receipt: file
        });

    };


    // =========================================================
    // VALIDATE EXPENSE
    // =========================================================

    validateExpense = () => {

        const {
            expenseDate,
            category,
            description,
            amount,
            paymentStatus,
            paymentMode,
            paymentDate
        } = this.state;


        if (!expenseDate) {

            this.showSnackbar(
                "Please select Expense Date.",
                "error"
            );

            return false;

        }


        if (expenseDate > getTodayDate()) {

            this.showSnackbar(
                "Expense Date cannot be in the future.",
                "error"
            );

            return false;

        }


        if (!category) {

            this.showSnackbar(
                "Please select Expense Category.",
                "error"
            );

            return false;

        }


        if (!description.trim()) {

            this.showSnackbar(
                "Please enter Expense Description.",
                "error"
            );

            return false;

        }


        if (
            amount === "" ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {

            this.showSnackbar(
                "Please enter a valid Expense Amount.",
                "error"
            );

            return false;

        }


        if (
            paymentStatus === "PAID" &&
            !paymentMode
        ) {

            this.showSnackbar(
                "Please select Payment Mode.",
                "error"
            );

            return false;

        }


        if (
            paymentStatus === "PAID" &&
            !paymentDate
        ) {

            this.showSnackbar(
                "Please select Payment Date.",
                "error"
            );

            return false;

        }


        if (
            paymentStatus === "PAID" &&
            paymentDate > getTodayDate()
        ) {

            this.showSnackbar(
                "Payment Date cannot be in the future.",
                "error"
            );

            return false;

        }


        return true;

    };


    // =========================================================
    // SAVE MANUAL EXPENSE
    // =========================================================

    handleSaveExpense = () => {

        if (this.state.saving) {
            return;
        }


        if (!this.validateExpense()) {
            return;
        }


        const requestData = {

            expenseDate: this.state.expenseDate,

            category: this.state.category,

            description: this.state.description.trim(),

            amount: Number(this.state.amount),

            paidTo: this.state.paidTo.trim(),

            paymentStatus: this.state.paymentStatus,

            paymentMode:
                this.state.paymentStatus === "PAID"
                    ? this.state.paymentMode
                    : null,

            paymentReference:
                this.state.paymentReference.trim(),

            paymentDate:
                this.state.paymentStatus === "PAID"
                    ? this.state.paymentDate
                    : null,

            relatedTransactionId:
                this.state.relatedTransactionId
                    ? Number(this.state.relatedTransactionId)
                    : null

        };


        const formData = new FormData();


        formData.append(
            "expense",
            new Blob(
                [JSON.stringify(requestData)],
                {
                    type: "application/json"
                }
            )
        );


        if (this.state.receipt) {

            formData.append(
                "receipt",
                this.state.receipt
            );

        }


        this.setState({
            saving: true
        });


        api.post(
            "/expenses",
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            }
        )

            .then(() => {

                this.setState({

                    saving: false,

                    addDialogOpen: false

                });


                this.showSnackbar(
                    "Expense added successfully.",
                    "success"
                );


                this.loadExpenses();

            })

            .catch((error) => {

                console.error(
                    "Unable to save expense:",
                    error
                );


                this.setState({
                    saving: false
                });


                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to save the expense."
                    ),
                    "error"
                );

            });

    };


    // =========================================================
    // OPEN PAYMENT DIALOG
    // =========================================================

    handleOpenPaymentDialog = (expense) => {

        this.setState({

            paymentDialogOpen: true,

            selectedExpense: expense,

            updatePaymentDate: getTodayDate(),

            updatePaymentMode: "BANK_TRANSFER",

            updatePaymentReference: ""

        });

    };


    handleClosePaymentDialog = () => {

        this.setState({

            paymentDialogOpen: false,

            selectedExpense: null

        });

    };


    handlePaymentUpdateFieldChange = (field, value) => {

        this.setState({
            [field]: value
        });

    };


    // =========================================================
    // CONFIRM PAYMENT
    // =========================================================

    handleConfirmPayment = () => {

        const {
            selectedExpense,
            updatePaymentDate,
            updatePaymentMode,
            updatePaymentReference
        } = this.state;


        if (!selectedExpense) {
            return;
        }


        if (!updatePaymentDate) {

            this.showSnackbar(
                "Please select Payment Date.",
                "error"
            );

            return;

        }


        if (updatePaymentDate > getTodayDate()) {

            this.showSnackbar(
                "Payment Date cannot be in the future.",
                "error"
            );

            return;

        }


        if (!updatePaymentMode) {

            this.showSnackbar(
                "Please select Payment Mode.",
                "error"
            );

            return;

        }


        const requestData = {

            paymentStatus: "PAID",

            paymentDate: updatePaymentDate,

            paymentMode: updatePaymentMode,

            paymentReference: updatePaymentReference.trim()

        };


        api.patch(
            `/expenses/${selectedExpense.expenseId}/payment-status`,
            requestData
        )

            .then(() => {

                this.setState({

                    paymentDialogOpen: false,

                    selectedExpense: null

                });


                this.showSnackbar(
                    "Expense payment status updated successfully.",
                    "success"
                );


                this.loadExpenses();

            })

            .catch((error) => {

                console.error(
                    "Unable to update payment status:",
                    error
                );


                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to update payment status."
                    ),
                    "error"
                );

            });

    };


    // =========================================================
    // DOWNLOAD RECEIPT
    // =========================================================

    handleDownloadReceipt = (expense) => {

        api.get(
            `/expenses/${expense.expenseId}/receipt`,
            {
                responseType: "blob"
            }
        )

            .then((response) => {

                const url = window.URL.createObjectURL(
                    response.data
                );


                const anchor = document.createElement("a");

                anchor.href = url;


                anchor.download =
                    expense.receiptFileName ||
                    `expense-${expense.expenseId}-receipt`;


                document.body.appendChild(anchor);

                anchor.click();

                anchor.remove();


                window.URL.revokeObjectURL(url);

            })

            .catch((error) => {

                console.error(
                    "Unable to download receipt:",
                    error
                );


                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to download the receipt."
                    ),
                    "error"
                );

            });

    };


    // =========================================================
    // SUMMARY CARD
    // =========================================================

    renderSummaryCard = (
        title,
        amount,
        subtitle,
        IconComponent,
        iconColor
    ) => {

        return (

            <Card
                variant="outlined"
                sx={{
                    width: "100%",
                    minWidth: 0,
                    height: "100%",
                    borderRadius: 2,
                    backgroundColor: "#ffffff"
                }}
            >

                <CardContent
                    sx={{
                        p: {
                            xs: 1.5,
                            sm: 2
                        },

                        "&:last-child": {
                            pb: {
                                xs: 1.5,
                                sm: 2
                            }
                        }
                    }}
                >

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={1}
                    >

                        <Box
                            sx={{
                                minWidth: 0
                            }}
                        >

                            <Typography
                                color="text.secondary"
                                variant="body2"
                                sx={{
                                    fontSize: {
                                        xs: 12,
                                        sm: 14
                                    }
                                }}
                            >

                                {title}

                            </Typography>


                            <Typography
                                variant="h5"
                                fontWeight="bold"
                                sx={{
                                    mt: 1,

                                    fontSize: {
                                        xs: 19,
                                        sm: 22
                                    },

                                    overflowWrap: "anywhere"
                                }}
                            >

                                {this.formatAmount(amount)}

                            </Typography>


                            <Typography
                                color="text.secondary"
                                variant="caption"
                                sx={{
                                    display: "block",
                                    mt: 0.5
                                }}
                            >

                                {subtitle}

                            </Typography>

                        </Box>


                        <IconComponent
                            sx={{
                                fontSize: {
                                    xs: 27,
                                    sm: 34
                                },

                                color: iconColor,

                                flexShrink: 0
                            }}
                        />

                    </Stack>

                </CardContent>

            </Card>

        );

    };


    // =========================================================
    // DATE FILTER FIELD
    // Separate label prevents browser date placeholder overlap.
    // =========================================================

    renderDateFilter = (
        label,
        field,
        value
    ) => {

        return (

            <Box
                sx={{
                    width: "100%",
                    minWidth: 0
                }}
            >

                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                        mb: 0.7,
                        fontWeight: 500
                    }}
                >

                    {label}

                </Typography>


                <TextField
                    fullWidth
                    size="small"
                    type="date"
                    value={value}
                    onChange={(event) =>
                        this.handleDateFilterChange(
                            field,
                            event.target.value
                        )
                    }
                    inputProps={{
                        max: getTodayDate()
                    }}
                    sx={{
                        minWidth: 0,

                        "& .MuiInputBase-root": {
                            backgroundColor: "#ffffff"
                        }
                    }}
                />

            </Box>

        );

    };


    // =========================================================
    // RENDER
    // =========================================================

    render() {

        const {
            expenses,
            summary,
            loading,
            error,

            categoryFilter,
            paymentStatusFilter,
            sourceTypeFilter,
            dateFrom,
            dateTo,

            addDialogOpen,
            expenseDate,
            category,
            description,
            amount,
            paidTo,

            paymentStatus,
            paymentMode,
            paymentReference,
            paymentDate,

            relatedTransactionId,
            receipt,

            saving,

            paymentDialogOpen,
            selectedExpense,

            updatePaymentDate,
            updatePaymentMode,
            updatePaymentReference,

            snackbarOpen,
            snackbarMessage,
            snackbarSeverity

        } = this.state;


        // =====================================================
        // DATA GRID COLUMNS
        // =====================================================

        const columns = [

            {
                field: "expenseNumber",
                headerName: "Expense No.",
                width: 130,
                sortable: true,

                renderCell: (params) => (

                    <Typography
                        fontWeight={600}
                        variant="body2"
                    >

                        {this.formatExpenseNumber(
                            params.row.expenseId
                        )}

                    </Typography>

                )
            },


            {
                field: "expenseDate",
                headerName: "Date",
                width: 120
            },


            {
                field: "category",
                headerName: "Category",
                width: 150
            },


            {
                field: "description",
                headerName: "Description",
                width: 250
            },


            {
                field: "sourceType",
                headerName: "Source",
                width: 125,

                renderCell: (params) => (

                    <Chip
                        size="small"
                        label={
                            params.value === "TRANSPORT"
                                ? "Automatic"
                                : "Manual"
                        }
                        color={
                            params.value === "TRANSPORT"
                                ? "info"
                                : "default"
                        }
                        variant="outlined"
                    />

                )
            },


            {
                field: "paidTo",
                headerName: "Paid To",
                width: 150
            },


            {
                field: "amount",
                headerName: "Amount",
                width: 145,

                renderCell: (params) => (

                    <Typography fontWeight={600}>

                        {this.formatAmount(params.value)}

                    </Typography>

                )
            },


            {
                field: "paymentStatus",
                headerName: "Payment Status",
                width: 145,

                renderCell: (params) => (

                    <Chip
                        size="small"
                        label={params.value}
                        color={
                            params.value === "PAID"
                                ? "success"
                                : "warning"
                        }
                    />

                )
            },


            {
                field: "paymentMode",
                headerName: "Payment Mode",
                width: 150,

                renderCell: (params) => {

                    if (!params.value) {
                        return "-";
                    }

                    return params.value.replace(/_/g, " ");

                }
            },


            {
                field: "relatedTransactionId",
                headerName: "Transaction",
                width: 120,

                renderCell: (params) => {

                    const transactionId =
                        params.row.sourceTransactionId ||
                        params.row.relatedTransactionId;


                    return transactionId
                        ? `#${transactionId}`
                        : "-";

                }
            },


            {
                field: "receipt",
                headerName: "Receipt",
                width: 130,
                sortable: false,

                renderCell: (params) => {

                    if (!params.row.receiptFileName) {
                        return "-";
                    }


                    return (

                        <Button
                            size="small"
                            startIcon={
                                <DownloadOutlinedIcon />
                            }
                            onClick={() =>
                                this.handleDownloadReceipt(
                                    params.row
                                )
                            }
                        >

                            Download

                        </Button>

                    );

                }
            },


            {
                field: "actions",
                headerName: "Action",
                width: 145,
                sortable: false,

                renderCell: (params) => {

                    if (
                        params.row.paymentStatus !== "PENDING"
                    ) {

                        return (

                            <Typography
                                variant="caption"
                                color="success.main"
                                fontWeight={600}
                            >

                                Paid

                            </Typography>

                        );

                    }


                    return (

                        <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<PaidOutlinedIcon />}
                            onClick={() =>
                                this.handleOpenPaymentDialog(
                                    params.row
                                )
                            }
                        >

                            Mark Paid

                        </Button>

                    );

                }
            }

        ];


        return (

            <Box
                className="expense-page"
                sx={{
                    display: "block",

                    width: "100%",
                    maxWidth: "100%",
                    minWidth: 0,

                    boxSizing: "border-box",

                    overflowX: "hidden",

                    backgroundColor: "#f4f6f9",

                    minHeight: "calc(100vh - 70px)",

                    p: {
                        xs: 1.5,
                        sm: 2,
                        md: 2.5
                    }
                }}
            >

                {/* ================================================= */}
                {/* PAGE HEADER */}
                {/* ================================================= */}

                <Box
                    sx={{
                        width: "100%",
                        minWidth: 0,

                        display: "flex",

                        flexWrap: "wrap",

                        justifyContent: "space-between",

                        alignItems: "center",

                        gap: 2,

                        mb: 3
                    }}
                >

                    <Box
                        sx={{
                            minWidth: 0,
                            flex: "1 1 250px"
                        }}
                    >

                        <Typography
                            variant="h4"
                            fontWeight="bold"
                            sx={{
                                fontSize: {
                                    xs: 23,
                                    sm: 27,
                                    md: 30
                                }
                            }}
                        >

                            Expenses

                        </Typography>


                        <Typography
                            color="text.secondary"
                            sx={{
                                mt: 0.5,
                                fontSize: 14
                            }}
                        >

                            View and manage organizational expenses.

                        </Typography>

                    </Box>


                    <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                    >

                        <Button
                            variant="outlined"
                            startIcon={<RefreshIcon />}
                            onClick={this.loadExpenses}
                            disabled={loading}
                            sx={{
                                whiteSpace: "nowrap"
                            }}
                        >

                            Refresh

                        </Button>


                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={this.handleOpenAddDialog}
                            sx={{
                                whiteSpace: "nowrap"
                            }}
                        >

                            Add Expense

                        </Button>

                    </Stack>

                </Box>


                {/* ================================================= */}
                {/* SUMMARY CARDS */}
                {/* ================================================= */}

                <Box
                    sx={{
                        display: "grid",

                        width: "100%",
                        minWidth: 0,

                        gridTemplateColumns: {
                            xs: "repeat(1, minmax(0, 1fr))",
                            sm: "repeat(2, minmax(0, 1fr))",
                            lg: "repeat(4, minmax(0, 1fr))"
                        },

                        gap: {
                            xs: 1.5,
                            sm: 2
                        },

                        mb: 3
                    }}
                >

                    {this.renderSummaryCard(
                        "Total Expenses",
                        summary.totalAmount,
                        `${summary.totalCount || 0} expense records`,
                        AccountBalanceWalletOutlinedIcon,
                        "#475569"
                    )}


                    {this.renderSummaryCard(
                        "Paid Amount",
                        summary.paidAmount,
                        `${summary.paidCount || 0} paid records`,
                        PaidOutlinedIcon,
                        "#16a34a"
                    )}


                    {this.renderSummaryCard(
                        "Pending Amount",
                        summary.pendingAmount,
                        `${summary.pendingCount || 0} pending records`,
                        PendingActionsOutlinedIcon,
                        "#d97706"
                    )}


                    {this.renderSummaryCard(
                        "Transport Expenses",
                        summary.transportAmount,
                        `${summary.transportCount || 0} automatic records`,
                        LocalShippingOutlinedIcon,
                        "#2563eb"
                    )}

                </Box>


                {/* ================================================= */}
                {/* FILTER SECTION */}
                {/* ================================================= */}

                <Card
                    variant="outlined"
                    sx={{
                        width: "100%",
                        minWidth: 0,

                        borderRadius: 2,

                        mb: 3,

                        backgroundColor: "#ffffff"
                    }}
                >

                    <CardContent
                        sx={{
                            p: {
                                xs: 1.5,
                                sm: 2.5
                            },

                            "&:last-child": {
                                pb: {
                                    xs: 1.5,
                                    sm: 2.5
                                }
                            }
                        }}
                    >

                        <Typography
                            variant="h6"
                            fontWeight="bold"
                            sx={{
                                mb: 2
                            }}
                        >

                            Filter Expenses

                        </Typography>


                        <Box
                            sx={{
                                display: "grid",

                                width: "100%",
                                minWidth: 0,

                                gridTemplateColumns: {
                                    xs: "minmax(0, 1fr)",
                                    sm: "repeat(2, minmax(0, 1fr))",
                                    lg: "repeat(5, minmax(0, 1fr))"
                                },

                                gap: 2,

                                alignItems: "end"
                            }}
                        >

                            {/* CATEGORY */}

                            <FormControl
                                fullWidth
                                size="small"
                                sx={{
                                    minWidth: 0
                                }}
                            >

                                <InputLabel>
                                    Category
                                </InputLabel>

                                <Select
                                    value={categoryFilter}
                                    label="Category"
                                    onChange={(event) =>
                                        this.handleFilterChange(
                                            "categoryFilter",
                                            event.target.value
                                        )
                                    }
                                >

                                    <MenuItem value="ALL">
                                        All Categories
                                    </MenuItem>


                                    {CATEGORY_OPTIONS.map((item) => (

                                        <MenuItem
                                            key={item}
                                            value={item}
                                        >

                                            {item}

                                        </MenuItem>

                                    ))}

                                </Select>

                            </FormControl>


                            {/* PAYMENT STATUS */}

                            <FormControl
                                fullWidth
                                size="small"
                                sx={{
                                    minWidth: 0
                                }}
                            >

                                <InputLabel>
                                    Payment Status
                                </InputLabel>

                                <Select
                                    value={paymentStatusFilter}
                                    label="Payment Status"
                                    onChange={(event) =>
                                        this.handleFilterChange(
                                            "paymentStatusFilter",
                                            event.target.value
                                        )
                                    }
                                >

                                    <MenuItem value="ALL">
                                        All Statuses
                                    </MenuItem>

                                    <MenuItem value="PAID">
                                        Paid
                                    </MenuItem>

                                    <MenuItem value="PENDING">
                                        Pending
                                    </MenuItem>

                                </Select>

                            </FormControl>


                            {/* SOURCE */}

                            <FormControl
                                fullWidth
                                size="small"
                                sx={{
                                    minWidth: 0
                                }}
                            >

                                <InputLabel>
                                    Expense Source
                                </InputLabel>

                                <Select
                                    value={sourceTypeFilter}
                                    label="Expense Source"
                                    onChange={(event) =>
                                        this.handleFilterChange(
                                            "sourceTypeFilter",
                                            event.target.value
                                        )
                                    }
                                >

                                    <MenuItem value="ALL">
                                        All Sources
                                    </MenuItem>

                                    <MenuItem value="MANUAL">
                                        Manual
                                    </MenuItem>

                                    <MenuItem value="TRANSPORT">
                                        Automatic Transport
                                    </MenuItem>

                                </Select>

                            </FormControl>


                            {/* FROM DATE */}

                            {this.renderDateFilter(
                                "From Date",
                                "dateFrom",
                                dateFrom
                            )}


                            {/* TO DATE */}

                            {this.renderDateFilter(
                                "To Date",
                                "dateTo",
                                dateTo
                            )}

                        </Box>


                        <Box
                            sx={{
                                display: "flex",
                                justifyContent: "flex-end",
                                mt: 2
                            }}
                        >

                            <Button
                                onClick={this.resetFilters}
                                color="inherit"
                                sx={{
                                    textTransform: "none"
                                }}
                            >

                                Clear Filters

                            </Button>

                        </Box>

                    </CardContent>

                </Card>


                {/* ================================================= */}
                {/* EXPENSE TABLE */}
                {/* ================================================= */}

                <Card
                    variant="outlined"
                    sx={{
                        width: "100%",
                        minWidth: 0,

                        maxWidth: "100%",

                        borderRadius: 2,

                        backgroundColor: "#ffffff",

                        overflow: "hidden"
                    }}
                >

                    <CardContent
                        sx={{
                            width: "100%",
                            minWidth: 0,

                            p: {
                                xs: 1.5,
                                sm: 2.5
                            },

                            "&:last-child": {
                                pb: {
                                    xs: 1.5,
                                    sm: 2.5
                                }
                            }
                        }}
                    >

                        {/* TABLE HEADER */}

                        <Box
                            sx={{
                                width: "100%",
                                minWidth: 0,

                                display: "flex",

                                flexWrap: "wrap",

                                justifyContent: "space-between",

                                alignItems: "center",

                                gap: 1.5,

                                mb: 2
                            }}
                        >

                            <Box
                                sx={{
                                    minWidth: 0
                                }}
                            >

                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                >

                                    Expense Records

                                </Typography>


                                <Typography
                                    color="text.secondary"
                                    variant="body2"
                                    sx={{
                                        mt: 0.3
                                    }}
                                >

                                    All manual and automatically generated expenses.

                                </Typography>

                            </Box>


                            <Chip
                                label={`${expenses.length} Records`}
                                variant="outlined"
                                sx={{
                                    flexShrink: 0
                                }}
                            />

                        </Box>


                        {/* ERROR */}

                        {error && (

                            <Alert
                                severity="error"
                                sx={{
                                    mb: 2
                                }}
                            >

                                {error}

                            </Alert>

                        )}


                        {/* LOADING */}

                        {loading ? (

                            <Box
                                sx={{
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center",

                                    width: "100%",

                                    py: 7
                                }}
                            >

                                <CircularProgress />

                            </Box>

                        ) : (

                            /*
                             * IMPORTANT:
                             *
                             * The horizontal scrollbar is confined
                             * to this table container.
                             *
                             * The minWidth belongs to the inner
                             * table, not the overall expense page.
                             */

                            <Box
                                sx={{
                                    width: "100%",
                                    maxWidth: "100%",
                                    minWidth: 0,

                                    overflowX: "auto",
                                    overflowY: "hidden",

                                    WebkitOverflowScrolling: "touch",

                                    "&::-webkit-scrollbar": {
                                        height: 9
                                    },

                                    "&::-webkit-scrollbar-thumb": {
                                        backgroundColor: "#cbd5e1",
                                        borderRadius: 5
                                    },

                                    "&::-webkit-scrollbar-track": {
                                        backgroundColor: "#f1f5f9"
                                    }
                                }}
                            >

                                <Box
                                    sx={{
                                        minWidth: 1590,
                                        width: "100%"
                                    }}
                                >

                                    <DataGrid
                                        rows={expenses}
                                        columns={columns}
                                        getRowId={(row) => row.expenseId}

                                        autoHeight

                                        disableRowSelectionOnClick

                                        pageSizeOptions={[
                                            10,
                                            25,
                                            50
                                        ]}

                                        initialState={{
                                            pagination: {
                                                paginationModel: {
                                                    page: 0,
                                                    pageSize: 10
                                                }
                                            }
                                        }}

                                        sx={{

                                            width: "100%",

                                            border: "1px solid #e2e8f0",

                                            borderRadius: 1,

                                            "& .MuiDataGrid-columnHeaders": {

                                                backgroundColor: "#f8fafc",

                                                fontWeight: "bold",

                                                borderBottom: "1px solid #e2e8f0"
                                            },


                                            "& .MuiDataGrid-columnHeaderTitle": {

                                                fontWeight: 700,

                                                fontSize: 13
                                            },


                                            "& .MuiDataGrid-cell": {

                                                display: "flex",

                                                alignItems: "center",

                                                fontSize: 13
                                            },


                                            "& .MuiDataGrid-row:hover": {

                                                backgroundColor: "#f8fafc"
                                            },


                                            "& .MuiDataGrid-footerContainer": {

                                                borderTop: "1px solid #e2e8f0"
                                            }

                                        }}

                                        localeText={{
                                            noRowsLabel: "No expense records found."
                                        }}
                                    />

                                </Box>

                            </Box>

                        )}

                    </CardContent>

                </Card>


                {/* ================================================= */}
                {/* ADD EXPENSE DIALOG */}
                {/* ================================================= */}

                <Dialog
                    open={addDialogOpen}
                    onClose={this.handleCloseAddDialog}
                    fullWidth
                    maxWidth="md"

                    PaperProps={{
                        sx: {
                            borderRadius: 2,
                            width: "100%",
                            maxWidth: 850,
                            m: 1
                        }
                    }}
                >

                    <DialogTitle>

                        <Typography
                            variant="h6"
                            fontWeight="bold"
                        >

                            Add Expense

                        </Typography>


                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                                mt: 0.5
                            }}
                        >

                            Enter the details of the organizational expense.

                        </Typography>

                    </DialogTitle>


                    <DialogContent dividers>

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns: {
                                    xs: "minmax(0, 1fr)",
                                    sm: "repeat(2, minmax(0, 1fr))"
                                },

                                gap: 2,

                                pt: 1,

                                width: "100%",
                                minWidth: 0
                            }}
                        >

                            {/* EXPENSE DATE */}

                            <TextField
                                fullWidth
                                type="date"
                                label="Expense Date"
                                value={expenseDate}
                                onChange={(event) =>
                                    this.handleExpenseFieldChange(
                                        "expenseDate",
                                        event.target.value
                                    )
                                }
                                InputLabelProps={{
                                    shrink: true
                                }}
                                required
                            />


                            {/* CATEGORY */}

                            <FormControl
                                fullWidth
                                required
                            >

                                <InputLabel>
                                    Expense Category
                                </InputLabel>

                                <Select
                                    value={category}
                                    label="Expense Category"
                                    onChange={(event) =>
                                        this.handleExpenseFieldChange(
                                            "category",
                                            event.target.value
                                        )
                                    }
                                >

                                    {CATEGORY_OPTIONS.map((item) => (

                                        <MenuItem
                                            key={item}
                                            value={item}
                                        >

                                            {item}

                                        </MenuItem>

                                    ))}

                                </Select>

                            </FormControl>


                            {/* AMOUNT */}

                            <TextField
                                fullWidth
                                label="Amount"
                                type="number"
                                value={amount}
                                onChange={(event) =>
                                    this.handleExpenseFieldChange(
                                        "amount",
                                        event.target.value
                                    )
                                }
                                inputProps={{
                                    min: 0.01,
                                    step: "0.01"
                                }}
                                required
                            />


                            {/* PAID TO */}

                            <TextField
                                fullWidth
                                label="Paid To / Vendor"
                                value={paidTo}
                                onChange={(event) =>
                                    this.handleExpenseFieldChange(
                                        "paidTo",
                                        event.target.value
                                    )
                                }
                            />


                            {/* DESCRIPTION */}

                            <Box
                                sx={{
                                    gridColumn: {
                                        xs: "auto",
                                        sm: "1 / -1"
                                    }
                                }}
                            >

                                <TextField
                                    fullWidth
                                    label="Description"
                                    value={description}
                                    onChange={(event) =>
                                        this.handleExpenseFieldChange(
                                            "description",
                                            event.target.value
                                        )
                                    }
                                    multiline
                                    minRows={2}
                                    required
                                />

                            </Box>


                            <Divider
                                sx={{
                                    gridColumn: {
                                        xs: "auto",
                                        sm: "1 / -1"
                                    }
                                }}
                            />


                            {/* PAYMENT STATUS */}

                            <FormControl fullWidth>

                                <InputLabel>
                                    Payment Status
                                </InputLabel>

                                <Select
                                    value={paymentStatus}
                                    label="Payment Status"
                                    onChange={
                                        this.handleAddPaymentStatusChange
                                    }
                                >

                                    <MenuItem value="PENDING">
                                        Pending
                                    </MenuItem>

                                    <MenuItem value="PAID">
                                        Paid
                                    </MenuItem>

                                </Select>

                            </FormControl>


                            {/* PAYMENT MODE */}

                            {paymentStatus === "PAID" ? (

                                <FormControl
                                    fullWidth
                                    required
                                >

                                    <InputLabel>
                                        Payment Mode
                                    </InputLabel>

                                    <Select
                                        value={paymentMode}
                                        label="Payment Mode"
                                        onChange={(event) =>
                                            this.handleExpenseFieldChange(
                                                "paymentMode",
                                                event.target.value
                                            )
                                        }
                                    >

                                        {PAYMENT_MODE_OPTIONS.map((item) => (

                                            <MenuItem
                                                key={item.value}
                                                value={item.value}
                                            >

                                                {item.label}

                                            </MenuItem>

                                        ))}

                                    </Select>

                                </FormControl>

                            ) : (

                                <TextField
                                    fullWidth
                                    label="Payment Mode"
                                    value="Not paid yet"
                                    disabled
                                />

                            )}


                            {/* PAYMENT DATE */}

                            {paymentStatus === "PAID" && (

                                <TextField
                                    fullWidth
                                    type="date"
                                    label="Payment Date"
                                    value={paymentDate}
                                    onChange={(event) =>
                                        this.handleExpenseFieldChange(
                                            "paymentDate",
                                            event.target.value
                                        )
                                    }
                                    InputLabelProps={{
                                        shrink: true
                                    }}
                                />

                            )}


                            {/* PAYMENT REFERENCE */}

                            <TextField
                                fullWidth
                                label="Payment Reference"
                                value={paymentReference}
                                onChange={(event) =>
                                    this.handleExpenseFieldChange(
                                        "paymentReference",
                                        event.target.value
                                    )
                                }
                                placeholder="UTR / Cheque No. / Transaction ID"
                            />


                            {/* RELATED TRANSACTION */}

                            <TextField
                                fullWidth
                                label="Related Sales Transaction ID"
                                type="number"
                                value={relatedTransactionId}
                                onChange={(event) =>
                                    this.handleExpenseFieldChange(
                                        "relatedTransactionId",
                                        event.target.value
                                    )
                                }
                                inputProps={{
                                    min: 1
                                }}
                            />


                            {/* RECEIPT UPLOAD */}

                            <Box
                                sx={{
                                    gridColumn: {
                                        xs: "auto",
                                        sm: "1 / -1"
                                    },

                                    p: 2,

                                    border: "1px dashed #94a3b8",

                                    borderRadius: 2,

                                    backgroundColor: "#f8fafc"
                                }}
                            >

                                <Typography
                                    fontWeight={600}
                                    sx={{
                                        mb: 1
                                    }}
                                >

                                    Upload Receipt / Bill

                                </Typography>


                                <Button
                                    variant="outlined"
                                    component="label"
                                >

                                    Choose File

                                    <input
                                        hidden
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={this.handleReceiptChange}
                                    />

                                </Button>


                                <Typography
                                    variant="caption"
                                    display="block"
                                    color="text.secondary"
                                    sx={{
                                        mt: 1
                                    }}
                                >

                                    PDF, JPG or PNG. Maximum size: 10 MB.

                                </Typography>


                                {receipt && (

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            mt: 1,
                                            overflowWrap: "anywhere"
                                        }}
                                    >

                                        Selected: {receipt.name}

                                    </Typography>

                                )}

                            </Box>

                        </Box>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            p: 2
                        }}
                    >

                        <Button
                            onClick={this.handleCloseAddDialog}
                            disabled={saving}
                        >

                            Cancel

                        </Button>


                        <Button
                            variant="contained"
                            onClick={this.handleSaveExpense}
                            disabled={saving}
                        >

                            {saving
                                ? "Saving..."
                                : "Save Expense"}

                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ================================================= */}
                {/* MARK PAID DIALOG */}
                {/* ================================================= */}

                <Dialog
                    open={paymentDialogOpen}
                    onClose={this.handleClosePaymentDialog}
                    fullWidth
                    maxWidth="sm"

                    PaperProps={{
                        sx: {
                            borderRadius: 2,
                            width: "100%",
                            m: 1
                        }
                    }}
                >

                    <DialogTitle>

                        Confirm Expense Payment

                    </DialogTitle>


                    <DialogContent dividers>

                        {selectedExpense && (

                            <Box
                                sx={{
                                    mb: 2,
                                    p: 2,
                                    backgroundColor: "#f8fafc",
                                    borderRadius: 2
                                }}
                            >

                                <Typography fontWeight={600}>

                                    {this.formatExpenseNumber(
                                        selectedExpense.expenseId
                                    )}

                                </Typography>


                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                        mt: 0.5
                                    }}
                                >

                                    {selectedExpense.description}

                                </Typography>


                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                    sx={{
                                        mt: 1
                                    }}
                                >

                                    {this.formatAmount(
                                        selectedExpense.amount
                                    )}

                                </Typography>

                            </Box>

                        )}


                        <Stack spacing={2}>

                            <TextField
                                fullWidth
                                type="date"
                                label="Payment Date"
                                value={updatePaymentDate}
                                onChange={(event) =>
                                    this.handlePaymentUpdateFieldChange(
                                        "updatePaymentDate",
                                        event.target.value
                                    )
                                }
                                InputLabelProps={{
                                    shrink: true
                                }}
                            />


                            <FormControl fullWidth>

                                <InputLabel>
                                    Payment Mode
                                </InputLabel>

                                <Select
                                    value={updatePaymentMode}
                                    label="Payment Mode"
                                    onChange={(event) =>
                                        this.handlePaymentUpdateFieldChange(
                                            "updatePaymentMode",
                                            event.target.value
                                        )
                                    }
                                >

                                    {PAYMENT_MODE_OPTIONS.map((item) => (

                                        <MenuItem
                                            key={item.value}
                                            value={item.value}
                                        >

                                            {item.label}

                                        </MenuItem>

                                    ))}

                                </Select>

                            </FormControl>


                            <TextField
                                fullWidth
                                label="Payment Reference"
                                value={updatePaymentReference}
                                onChange={(event) =>
                                    this.handlePaymentUpdateFieldChange(
                                        "updatePaymentReference",
                                        event.target.value
                                    )
                                }
                                placeholder="Optional UTR / Cheque No."
                            />

                        </Stack>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            p: 2
                        }}
                    >

                        <Button
                            onClick={this.handleClosePaymentDialog}
                        >

                            Cancel

                        </Button>


                        <Button
                            variant="contained"
                            color="success"
                            onClick={this.handleConfirmPayment}
                        >

                            Confirm Payment

                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ================================================= */}
                {/* SNACKBAR */}
                {/* ================================================= */}

                <Snackbar
                    open={snackbarOpen}
                    autoHideDuration={5000}
                    onClose={this.handleSnackbarClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >

                    <Alert
                        severity={snackbarSeverity}
                        variant="filled"
                        onClose={this.handleSnackbarClose}
                        sx={{
                            width: "100%"
                        }}
                    >

                        {snackbarMessage}

                    </Alert>

                </Snackbar>

            </Box>

        );

    }

}

export default ExpensePage;