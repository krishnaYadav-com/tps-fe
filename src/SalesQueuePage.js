import React from "react";
import api from "./services/api";

import {
    Link,
    Navigate,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Snackbar,
    Stack,
    Typography
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";


class SalesQueuePageClass extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            transactions: [],
            loading: true,
            error: "",

            newTransactionId: null,
            creating: false,

            successMessage: "",
            snackbarOpen: false
        };
    }


    // =========================================================
    // INITIALIZE
    // =========================================================

    componentDidMount() {

        this.loadSalesTransactions();

        const navigationState =
            this.props.navigationState || {};

        if (navigationState.salesSuccessMessage) {

            this.setState({
                successMessage:
                    navigationState.salesSuccessMessage,

                snackbarOpen: true
            });

            this.props.clearNavigationState();
        }
    }


    // =========================================================
    // LOAD SALES QUEUE
    // Uses authenticated API client.
    // =========================================================

    loadSalesTransactions = async () => {

        this.setState({
            loading: true,
            error: ""
        });

        try {

            const response = await api.get("/sales/queue");

            this.setState({

                transactions: Array.isArray(response.data)
                    ? response.data
                    : [],

                loading: false

            });

        } catch (error) {

            console.error(
                "Unable to load Sales transactions:",
                error
            );

            this.setState({

                error: this.getErrorMessage(
                    error,
                    "Unable to load Sales transactions."
                ),

                loading: false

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
            return "You do not have permission to access Sales.";
        }

        return error.message || fallback;
    };


    // =========================================================
    // CREATE NEW SALES TRANSACTION
    // =========================================================

    handleNewSales = async () => {

        if (this.state.creating) {
            return;
        }

        this.setState({
            creating: true,
            error: ""
        });

        try {

            const response = await api.post("/sales/start");

            const transactionId =
                response.data?.transactionId;

            if (!transactionId) {

                throw new Error(
                    "The backend did not return a transaction ID."
                );
            }

            this.setState({

                newTransactionId: transactionId,
                creating: false

            });

        } catch (error) {

            console.error(
                "Unable to create new Sales transaction:",
                error
            );

            this.setState({

                creating: false,

                error: this.getErrorMessage(
                    error,
                    "Unable to create new Sales transaction."
                )

            });
        }
    };


    // =========================================================
    // OPEN TRANSACTION BASED ON CURRENT PROCESS STAGE
    // =========================================================

    getOpenPath = (transaction) => {

        const transactionId = transaction.transactionId;

        const processStep = String(
            transaction.processStep || ""
        ).toUpperCase();

        const activityStatus = String(
            transaction.activityStatus || ""
        ).toUpperCase();

        if (processStep === "AWAITING_DELIVERY") {
            return `/awaiting-delivery/${transactionId}`;
        }

        if (
            processStep === "AWAITING_PAYMENT" ||
            processStep === "COMPLETED"
        ) {
            return `/awaiting-payment/${transactionId}`;
        }

        if (activityStatus === "D") {
            return `/sales/${transactionId}`;
        }

        return `/sales/${transactionId}`;
    };


    getOpenLabel = (transaction) => {

        const processStep = String(
            transaction.processStep || ""
        ).toUpperCase();

        return processStep === "COMPLETED"
            ? "View"
            : "Open";
    };


    // =========================================================
    // VIEW GENERATED INVOICE
    // Uses authenticated API client.
    // =========================================================

    handleViewInvoice = async (transaction) => {

        const transactionId = transaction.transactionId;

        try {

            const response = await api.get(
                `/invoice/by-transaction/${transactionId}`
            );

            const invoiceId =
                response.data?.invoiceId;

            if (!invoiceId) {

                this.setState({
                    error: "No generated invoice was found for this transaction."
                });

                return;
            }

            /*
             * Navigate in the same tab.
             *
             * The JWT is stored in memory for this tab.
             * Opening another tab would not transfer the token.
             */

            this.props.navigate(
                `/invoice-preview/${invoiceId}`
            );

        } catch (error) {

            console.error(
                "Unable to find saved invoice:",
                error
            );

            this.setState({

                error: this.getErrorMessage(
                    error,
                    "Unable to find the saved invoice."
                )

            });
        }
    };


    // =========================================================
    // SUCCESS SNACKBAR
    // =========================================================

    handleSnackbarClose = (event, reason) => {

        if (reason === "clickaway") {
            return;
        }

        this.setState({
            snackbarOpen: false
        });
    };


    // =========================================================
    // RENDER
    // =========================================================

    render() {

        if (this.state.newTransactionId) {

            return (
                <Navigate
                    to={`/sales/${this.state.newTransactionId}`}
                    replace
                />
            );
        }


        // =====================================================
        // DATA GRID COLUMNS
        // =====================================================

        const columns = [

            {
                field: "transactionId",
                headerName: "Transaction ID",
                width: 125
            },

            {
                field: "transactionNo",
                headerName: "Transaction No",
                width: 185
            },

            {
                field: "transactionDate",
                headerName: "Transaction Date",
                width: 145
            },

            {
                field: "partyCode",
                headerName: "Party Code",
                width: 110
            },

            {
                field: "processStep",
                headerName: "Process Stage",
                width: 190
            },

            {
                field: "currentStep",
                headerName: "Data Input Step",
                width: 125
            },

            {
                field: "activityStatus",
                headerName: "Activity",
                width: 90
            },

            {
                field: "totalAmount",
                headerName: "Total Amount",
                width: 145,

                renderCell: (params) => {

                    const amount = Number(params.value || 0);

                    return `₹${amount.toLocaleString(
                        "en-IN",
                        {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }
                    )}`;
                }
            },

            // =================================================
            // ACTIONS COLUMN
            // =================================================

            {
                field: "actions",
                headerName: "Actions",
                width: 110,
                sortable: false,
                filterable: false,

                renderCell: (params) => (

                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                    >

                        <Button
                            component={Link}
                            to={this.getOpenPath(params.row)}
                            variant="outlined"
                            size="small"
                        >
                            {this.getOpenLabel(params.row)}
                        </Button>

                    </Stack>
                )
            },

            // =================================================
            // INVOICE COLUMN
            // Separate header matching the existing theme.
            // =================================================

            {
                field: "invoice",
                headerName: "Invoice",
                flex: 1,
                minWidth: 120,
                sortable: false,
                filterable: false,

                renderCell: (params) => (

                    <Button
                        variant="text"
                        size="small"
                        onClick={() =>
                            this.handleViewInvoice(params.row)
                        }
                    >
                        Invoice
                    </Button>

                )
            }

        ];


        return (

            <div className="sales-card">

                <Card>

                    <CardContent>

                        {/* HEADING */}

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "16px",
                                flexWrap: "wrap",
                                marginBottom: "20px"
                            }}
                        >

                            <div>

                                <Typography
                                    variant="h5"
                                    fontWeight="bold"
                                >
                                    Sales Transactions
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    style={{ marginTop: "5px" }}
                                >
                                    Open a transaction to continue
                                    its current stage or view its invoice.
                                </Typography>

                            </div>

                            <Button
                                variant="contained"
                                onClick={this.handleNewSales}
                                disabled={this.state.creating}
                            >
                                {this.state.creating
                                    ? "Creating..."
                                    : "New Sales"}
                            </Button>

                        </div>


                        {/* ERROR */}

                        {this.state.error && (

                            <Alert
                                severity="error"
                                style={{ marginBottom: "16px" }}
                                onClose={() =>
                                    this.setState({ error: "" })
                                }
                            >
                                {this.state.error}
                            </Alert>

                        )}


                        {/* SALES DATA GRID */}

                        <DataGrid
                            rows={this.state.transactions}
                            columns={columns}
                            getRowId={(row) => row.transactionId}
                            loading={this.state.loading}
                            autoHeight
                            pageSizeOptions={[10, 25, 50]}
                            initialState={{
                                pagination: {
                                    paginationModel: {
                                        pageSize: 10,
                                        page: 0
                                    }
                                }
                            }}
                        />

                    </CardContent>

                </Card>


                {/* SUCCESS SNACKBAR */}

                <Snackbar
                    open={this.state.snackbarOpen}
                    autoHideDuration={6000}
                    onClose={this.handleSnackbarClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >

                    <Alert
                        onClose={this.handleSnackbarClose}
                        severity="success"
                        variant="filled"
                        elevation={6}
                        sx={{
                            width: "100%",
                            alignItems: "center"
                        }}
                    >
                        {this.state.successMessage}
                    </Alert>

                </Snackbar>

            </div>
        );
    }
}


// =============================================================
// REACT ROUTER WRAPPER
// =============================================================

function SalesQueuePage() {

    const location = useLocation();
    const navigate = useNavigate();

    const clearNavigationState = () => {

        navigate(
            location.pathname,
            {
                replace: true,
                state: null
            }
        );
    };

    return (

        <SalesQueuePageClass

            navigationState={location.state}

            clearNavigationState={clearNavigationState}

            navigate={navigate}

        />
    );
}


export default SalesQueuePage;