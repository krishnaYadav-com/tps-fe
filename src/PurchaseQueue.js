
import React from "react";
import api from "./services/api";

import {
    Button,
    Card,
    CardContent,
    Typography,
    Alert,
    Snackbar
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";
import { Link, Navigate } from "react-router-dom";

import "./Purchase.css";


class PurchaseQueuePage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            transactions: [],
            loading: true,
            error: "",

            newTransactionId: null,

            snackbarOpen: false,
            snackbarMessage: ""
        };
    }


    componentDidMount() {

        this.loadPurchaseTransactions();

        // Check whether the summary page sent a success message.
        const message = sessionStorage.getItem(
            "purchaseQueueSnackbar"
        );

        if (message) {

            sessionStorage.removeItem(
                "purchaseQueueSnackbar"
            );

            this.setState({
                snackbarOpen: true,
                snackbarMessage: message
            });
        }
    }


    // ============================================================
    // LOAD PURCHASE TRANSACTIONS
    // ============================================================

    loadPurchaseTransactions = () => {

        this.setState({
            loading: true,
            error: ""
        });

        api.get("/purchase/queue")

            .then((response) => {

                console.log(
                    "Purchase Queue:",
                    response.data
                );

                this.setState({
                    transactions: Array.isArray(response.data)
                        ? response.data
                        : [],
                    loading: false,
                    error: ""
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load Purchase transactions:",
                    error
                );

                let message =
                    "Unable to load Purchase transactions.";

                if (error.response?.status === 401) {

                    message =
                        "Your session has expired or is invalid. Please log in again.";

                } else if (error.response?.status === 403) {

                    message =
                        "You do not have permission to view Purchase transactions.";

                } else if (error.response?.data) {

                    if (typeof error.response.data === "string") {
                        message = error.response.data;
                    } else if (error.response.data.message) {
                        message = error.response.data.message;
                    }
                }

                this.setState({
                    transactions: [],
                    loading: false,
                    error: message
                });

            });
    };


    // ============================================================
    // START A NEW PURCHASE
    // ============================================================

    handleNewPurchase = () => {

        api.post("/purchase/start")

            .then((response) => {

                console.log(
                    "New Purchase transaction:",
                    response.data
                );

                const transactionId =
                    response.data.transactionId;

                if (!transactionId) {

                    this.setState({
                        snackbarOpen: true,
                        snackbarMessage:
                            "Purchase transaction was created, but its transaction ID was not returned."
                    });

                    return;
                }

                this.setState({
                    newTransactionId: transactionId
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to create new Purchase:",
                    error
                );

                let message =
                    "Unable to create new Purchase transaction.";

                if (error.response?.status === 401) {

                    message =
                        "Your session has expired. Please log in again.";

                } else if (error.response?.status === 403) {

                    message =
                        "You do not have permission to create Purchase transactions.";

                } else if (error.response?.data) {

                    if (typeof error.response.data === "string") {
                        message = error.response.data;
                    } else if (error.response.data.message) {
                        message = error.response.data.message;
                    }
                }

                this.setState({
                    snackbarOpen: true,
                    snackbarMessage: message
                });

            });
    };


    // ============================================================
    // CLOSE SNACKBAR
    // ============================================================

    handleSnackbarClose = (event, reason) => {

        if (reason === "clickaway") {
            return;
        }

        this.setState({
            snackbarOpen: false
        });
    };


    // ============================================================
    // RENDER
    // ============================================================

    render() {

        // Redirect only after the New Purchase button creates
        // a transaction successfully.

        if (this.state.newTransactionId) {

            return (
                <Navigate
                    to={`/purchases/${this.state.newTransactionId}`}
                    replace
                />
            );
        }


        const columns = [

            {
                field: "transactionId",
                headerName: "Transaction ID",
                width: 130
            },

            {
                field: "transactionNo",
                headerName: "Transaction No",
                width: 190
            },

            {
                field: "transactionDate",
                headerName: "Transaction Date",
                width: 160
            },

            {
                field: "partyCode",
                headerName: "Supplier Code",
                width: 130
            },

            {
                field: "currentStep",
                headerName: "Current Step",
                width: 130
            },

            {
                field: "activityStatus",
                headerName: "Status",
                width: 120
            },

            {
                field: "totalAmount",
                headerName: "Total Amount",
                width: 150
            },

            {
                field: "open",
                headerName: "Action",
                width: 110,
                sortable: false,
                filterable: false,

                renderCell: (params) => {

                    return (
                        <Link
                            to={`/purchases/${params.row.transactionId}`}
                            style={{
                                textDecoration: "none"
                            }}
                        >
                            <Button
                                variant="outlined"
                                size="small"
                            >
                                Open
                            </Button>
                        </Link>
                    );
                }
            }

        ];


        return (

            <div className="purchase-card">

                <Card>

                    <CardContent>

                        <div className="purchase-page-header">

                            <Typography
                                variant="h5"
                                fontWeight="bold"
                            >
                                Purchase Transactions
                            </Typography>


                            <Button
                                variant="contained"
                                onClick={this.handleNewPurchase}
                            >
                                New Purchase
                            </Button>

                        </div>


                        {this.state.error && (

                            <Alert
                                severity="error"
                                sx={{
                                    marginBottom: "15px"
                                }}
                            >
                                {this.state.error}
                            </Alert>

                        )}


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


                {/* ================================================= */}
                {/* SUCCESS / ERROR SNACKBAR */}
                {/* ================================================= */}

                <Snackbar
                    open={this.state.snackbarOpen}
                    autoHideDuration={5000}
                    onClose={this.handleSnackbarClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >

                    <Alert
                        onClose={this.handleSnackbarClose}
                        severity={
                            this.state.snackbarMessage.startsWith(
                                "Purchase submitted successfully"
                            )
                                ? "success"
                                : "error"
                        }
                        variant="filled"
                        sx={{
                            width: "100%"
                        }}
                    >
                        {this.state.snackbarMessage}
                    </Alert>

                </Snackbar>

            </div>
        );
    }
}


export default PurchaseQueuePage;
