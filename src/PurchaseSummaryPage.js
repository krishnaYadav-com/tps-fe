
import React from "react";
import api from "./services/api";

import {
    Button,
    Card,
    CardContent,
    Typography,
    Divider,
    Alert,
    Snackbar
} from "@mui/material";

import { Navigate } from "react-router-dom";


class PurchaseSummaryPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            summary: null,
            loading: true,
            error: "",

            submitting: false,
            redirectToQueue: false,

            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "success"
        };
    }


    componentDidMount() {
        this.loadSummary();
    }


    // ============================================================
    // LOAD PURCHASE SUMMARY
    // ============================================================

    loadSummary = () => {

        const purchaseData = this.props.purchaseData || {};

        const transactionId =
            this.props.transactionId ||
            purchaseData.transactionId;

        if (!transactionId) {
            this.setState({
                loading: false,
                error: "Transaction ID is missing."
            });

            return;
        }

        api.get(`/purchase/summary/${transactionId}`)

            .then((response) => {

                console.log(
                    "Purchase Summary From Backend:",
                    response.data
                );

                this.setState({
                    summary: response.data,
                    loading: false,
                    error: ""
                });

            })

            .catch((error) => {

                console.error(
                    "Error loading purchase summary:",
                    error
                );

                let message =
                    "Unable to load purchase summary.";

                if (error.response?.status === 401) {
                    message =
                        "Your session has expired or is invalid. Please log in again.";
                } else if (error.response?.status === 403) {
                    message =
                        "You do not have permission to view this Purchase summary.";
                } else if (error.response?.data) {

                    if (typeof error.response.data === "string") {
                        message = error.response.data;
                    } else if (error.response.data.message) {
                        message = error.response.data.message;
                    }
                }

                this.setState({
                    loading: false,
                    error: message
                });

            });
    };


    // ============================================================
    // SHOW SNACKBAR
    // ============================================================

    showSnackbar = (message, severity = "success") => {

        this.setState({
            snackbarOpen: true,
            snackbarMessage: message,
            snackbarSeverity: severity
        });

    };


    handleSnackbarClose = (event, reason) => {

        if (reason === "clickaway") {
            return;
        }

        this.setState({
            snackbarOpen: false
        });

    };


    // ============================================================
    // SUBMIT PURCHASE
    // ============================================================

    submitPurchase = () => {

        const purchaseData = this.props.purchaseData || {};

        const transactionId =
            this.props.transactionId ||
            purchaseData.transactionId;

        if (!transactionId) {

            this.showSnackbar(
                "Transaction ID is missing.",
                "error"
            );

            return;
        }

        if (this.state.submitting) {
            return;
        }

        this.setState({
            submitting: true
        });


        api.post(`/purchase/submit/${transactionId}`)

            .then((response) => {

                console.log(
                    "Purchase submitted successfully:",
                    response.data
                );

                // The queue will display this message after navigation.
                sessionStorage.setItem(
                    "purchaseQueueSnackbar",
                    "Purchase submitted successfully. Status: AWAITING_DELIVERY"
                );

                // Return to the existing Purchase Transactions list.
                // Do not create another transaction.
                this.setState({
                    submitting: false,
                    redirectToQueue: true
                });

            })

            .catch((error) => {

                console.error(
                    "Purchase submission failed:",
                    error
                );

                let message =
                    "Unable to submit the Purchase transaction.";

                if (error.response?.status === 401) {

                    message =
                        "Your session has expired. Please log in again.";

                } else if (error.response?.status === 403) {

                    message =
                        "You do not have permission to submit this Purchase transaction.";

                } else if (error.response?.data) {

                    message =
                        typeof error.response.data === "string"
                            ? error.response.data
                            : error.response.data.message || message;

                }

                this.setState({
                    submitting: false,
                    snackbarOpen: true,
                    snackbarMessage: message,
                    snackbarSeverity: "error"
                });

            });
    };


    // ============================================================
    // INFO FIELD
    // ============================================================

    renderInfo = (label, value) => {

        return (

            <div
                style={{
                    marginBottom: "14px"
                }}
            >

                <Typography
                    variant="caption"
                    style={{
                        color: "#64748b",
                        display: "block",
                        marginBottom: "4px"
                    }}
                >
                    {label}
                </Typography>

                <Typography
                    variant="body1"
                    style={{
                        color: "#1e293b",
                        fontWeight: 500
                    }}
                >
                    {
                        value !== null &&
                        value !== undefined &&
                        value !== ""
                            ? value
                            : "—"
                    }
                </Typography>

            </div>

        );
    };


    // ============================================================
    // TABLE STYLES
    // ============================================================

    headerStyle = {
        textAlign: "left",
        padding: "12px 10px",
        backgroundColor: "#f8fafc",
        color: "#475569",
        fontSize: "13px",
        fontWeight: 600,
        borderBottom: "1px solid #e2e8f0"
    };


    cellStyle = {
        padding: "12px 10px",
        color: "#334155",
        fontSize: "14px",
        borderBottom: "1px solid #f1f5f9"
    };


    // ============================================================
    // RENDER
    // ============================================================

    render() {

        // Navigate only after the backend confirms submission.
        if (this.state.redirectToQueue) {

            return (
                <Navigate
                    to="/purchases"
                    replace
                />
            );

        }


        // LOADING

        if (this.state.loading) {

            return (

                <div className="sales-card">

                    <Card
                        elevation={0}
                        style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                style={{
                                    color: "#1e293b"
                                }}
                            >
                                Loading Purchase Summary...
                            </Typography>

                        </CardContent>

                    </Card>

                </div>

            );

        }


        // ERROR WHILE LOADING SUMMARY

        if (this.state.error) {

            return (

                <div className="sales-card">

                    <Card
                        elevation={0}
                        style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                style={{
                                    color: "#dc2626",
                                    marginBottom: "15px"
                                }}
                            >
                                Unable to Load Summary
                            </Typography>

                            <Typography
                                variant="body2"
                                style={{
                                    color: "#64748b"
                                }}
                            >
                                {this.state.error}
                            </Typography>

                            <Button
                                variant="contained"
                                style={{
                                    marginTop: "20px"
                                }}
                                onClick={this.loadSummary}
                            >
                                Retry
                            </Button>

                        </CardContent>

                    </Card>

                </div>

            );

        }


        const summary = this.state.summary;

        if (!summary) {

            return (

                <div className="sales-card">

                    <Typography>
                        No summary data available.
                    </Typography>

                </div>

            );

        }


        const transaction =
            summary.transaction || summary;

        const supplier =
            summary.party ||
            summary.supplier ||
            null;

        const items = Array.isArray(summary.details)
            ? summary.details
            : Array.isArray(summary.transactionDetail)
                ? summary.transactionDetail
                : Array.isArray(summary.items)
                    ? summary.items
                    : [];


        return (

            <div className="sales-card">


                {/* ================================================= */}
                {/* PAGE HEADER */}
                {/* ================================================= */}

                <div
                    style={{
                        marginBottom: "25px"
                    }}
                >

                    <Typography
                        variant="h5"
                        style={{
                            fontWeight: 600,
                            color: "#1e293b"
                        }}
                    >
                        Purchase Summary
                    </Typography>

                    <Typography
                        variant="body2"
                        style={{
                            color: "#64748b",
                            marginTop: "5px"
                        }}
                    >
                        Review the purchase details before
                        submitting the transaction.
                    </Typography>

                </div>


                {/* ================================================= */}
                {/* TRANSACTION DETAILS */}
                {/* ================================================= */}

                <Card
                    elevation={0}
                    style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px"
                    }}
                >

                    <CardContent>

                        <Typography
                            variant="h6"
                            style={{
                                fontWeight: 600,
                                color: "#1e293b"
                            }}
                        >
                            Transaction Details
                        </Typography>

                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />

                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: "10px 40px"
                            }}
                        >

                            {this.renderInfo(
                                "Transaction ID",
                                transaction.transactionNo ||
                                transaction.transactionId
                            )}

                            {this.renderInfo(
                                "Purchase Date",
                                transaction.transactionDate
                            )}

                            {this.renderInfo(
                                "Payment Terms",
                                transaction.paymentTerms
                            )}

                            {this.renderInfo(
                                "Payment Due Date",
                                transaction.paymentDueDate
                            )}

                            {this.renderInfo(
                                "Delivery Mode",
                                transaction.deliveryMode
                            )}

                            {this.renderInfo(
                                "Delivery Payment",
                                transaction.deliveryPaymentTerms
                            )}

                            {this.renderInfo(
                                "PO Details",
                                transaction.poDetails
                            )}

                            {transaction.poDetails === "PO Date" && (

                                <>
                                    {this.renderInfo(
                                        "PO Number",
                                        transaction.poNumber
                                    )}

                                    {this.renderInfo(
                                        "PO Date",
                                        transaction.poDate
                                    )}
                                </>

                            )}

                        </div>

                    </CardContent>

                </Card>


                {/* ================================================= */}
                {/* SUPPLIER DETAILS */}
                {/* ================================================= */}

                <Card
                    elevation={0}
                    style={{
                        marginTop: "20px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px"
                    }}
                >

                    <CardContent>

                        <Typography
                            variant="h6"
                            style={{
                                fontWeight: 600,
                                color: "#1e293b"
                            }}
                        >
                            Supplier Details
                        </Typography>

                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />

                        {supplier ? (

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: "10px 40px"
                                }}
                            >

                                {this.renderInfo(
                                    "Supplier Code",
                                    supplier.partyCode
                                )}

                                {this.renderInfo(
                                    "Supplier Name",
                                    supplier.partyName
                                )}

                                {this.renderInfo(
                                    "Contact No",
                                    supplier.contactNo
                                )}

                                {this.renderInfo(
                                    "GST No",
                                    supplier.gstNo
                                )}

                                {this.renderInfo(
                                    "State",
                                    supplier.partyState
                                )}

                                {this.renderInfo(
                                    "Email",
                                    supplier.emailId
                                )}

                            </div>

                        ) : (

                            <Typography
                                variant="body2"
                                style={{
                                    color: "#64748b"
                                }}
                            >
                                Supplier details are not available.
                            </Typography>

                        )}

                    </CardContent>

                </Card>


                {/* ================================================= */}
                {/* ITEM DETAILS */}
                {/* ================================================= */}

                <Card
                    elevation={0}
                    style={{
                        marginTop: "20px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px"
                    }}
                >

                    <CardContent>

                        <Typography
                            variant="h6"
                            style={{
                                fontWeight: 600,
                                color: "#1e293b"
                            }}
                        >
                            Item Details
                        </Typography>

                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />

                        <div
                            style={{
                                overflowX: "auto"
                            }}
                        >

                            <table
                                style={{
                                    width: "100%",
                                    minWidth: "1050px",
                                    borderCollapse: "collapse"
                                }}
                            >

                                <thead>

                                    <tr>

                                        <th style={this.headerStyle}>
                                            Item Code
                                        </th>

                                        <th style={this.headerStyle}>
                                            Item Name
                                        </th>

                                        <th style={this.headerStyle}>
                                            UOM
                                        </th>

                                        <th style={this.headerStyle}>
                                            Qty
                                        </th>

                                        <th style={this.headerStyle}>
                                            Rate
                                        </th>

                                        <th style={this.headerStyle}>
                                            GST %
                                        </th>

                                        <th style={this.headerStyle}>
                                            Sub Amount
                                        </th>

                                        <th style={this.headerStyle}>
                                            Tax Amount
                                        </th>

                                        <th style={this.headerStyle}>
                                            Inclusive Amount
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {items.map((item) => (

                                        <tr
                                            key={
                                                item.transactionDetailId ||
                                                item.itemCode
                                            }
                                        >

                                            <td style={this.cellStyle}>
                                                {item.itemCode}
                                            </td>

                                            <td style={this.cellStyle}>
                                                {item.itemName}
                                            </td>

                                            <td style={this.cellStyle}>
                                                {item.unitOfMeasure}
                                            </td>

                                            <td style={this.cellStyle}>
                                                {item.quantity}
                                            </td>

                                            <td style={this.cellStyle}>
                                                ₹{" "}
                                                {Number(
                                                    item.rate || 0
                                                ).toFixed(2)}
                                            </td>

                                            <td style={this.cellStyle}>
                                                {item.gstPer}%
                                            </td>

                                            <td style={this.cellStyle}>
                                                ₹{" "}
                                                {Number(
                                                    item.subAmount || 0
                                                ).toFixed(2)}
                                            </td>

                                            <td style={this.cellStyle}>
                                                ₹{" "}
                                                {Number(
                                                    item.taxAmount || 0
                                                ).toFixed(2)}
                                            </td>

                                            <td
                                                style={{
                                                    ...this.cellStyle,
                                                    fontWeight: 600
                                                }}
                                            >
                                                ₹{" "}
                                                {Number(
                                                    item.inclusiveAmount || 0
                                                ).toFixed(2)}
                                            </td>

                                        </tr>

                                    ))}

                                    {items.length === 0 && (

                                        <tr>
                                            <td
                                                colSpan={9}
                                                style={{
                                                    ...this.cellStyle,
                                                    textAlign: "center"
                                                }}
                                            >
                                                No purchase items found.
                                            </td>
                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </CardContent>

                </Card>


                {/* ================================================= */}
                {/* TOTAL CARD */}
                {/* ================================================= */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "20px"
                    }}
                >

                    <Card
                        elevation={0}
                        style={{
                            width: "380px",
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                style={{
                                    fontWeight: 600,
                                    color: "#1e293b",
                                    marginBottom: "15px"
                                }}
                            >
                                Purchase Summary
                            </Typography>

                            <Divider
                                style={{
                                    marginBottom: "18px"
                                }}
                            />


                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginBottom: "12px"
                                }}
                            >

                                <Typography>
                                    Sub Amount
                                </Typography>

                                <Typography
                                    style={{
                                        fontWeight: 500
                                    }}
                                >
                                    ₹{" "}
                                    {Number(
                                        transaction.subtotal || 0
                                    ).toFixed(2)}
                                </Typography>

                            </div>


                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginBottom: "15px"
                                }}
                            >

                                <Typography>
                                    Total Tax
                                </Typography>

                                <Typography
                                    style={{
                                        fontWeight: 500
                                    }}
                                >
                                    ₹{" "}
                                    {Number(
                                        transaction.gstAmount || 0
                                    ).toFixed(2)}
                                </Typography>

                            </div>


                            <Divider
                                style={{
                                    marginBottom: "15px"
                                }}
                            />


                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between"
                                }}
                            >

                                <Typography
                                    variant="h6"
                                    style={{
                                        fontWeight: 700,
                                        color: "#1e293b"
                                    }}
                                >
                                    Final Amount
                                </Typography>

                                <Typography
                                    variant="h6"
                                    style={{
                                        fontWeight: 700,
                                        color: "#1e293b"
                                    }}
                                >
                                    ₹{" "}
                                    {Number(
                                        transaction.totalAmount || 0
                                    ).toFixed(2)}
                                </Typography>

                            </div>

                        </CardContent>

                    </Card>

                </div>


                {/* ================================================= */}
                {/* NAVIGATION */}
                {/* ================================================= */}

                <div
                    style={{
                        marginTop: "30px",
                        paddingTop: "20px",
                        borderTop: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between"
                    }}
                >

                    <Button
                        variant="outlined"
                        onClick={this.props.previousStep}
                        disabled={this.state.submitting}
                    >
                        Back
                    </Button>


                    <Button
                        variant="contained"
                        onClick={this.submitPurchase}
                        disabled={this.state.submitting}
                    >
                        {this.state.submitting
                            ? "Submitting..."
                            : "Submit Purchase"}
                    </Button>

                </div>


                {/* ================================================= */}
                {/* ERROR / GENERAL SNACKBAR */}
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
                        severity={this.state.snackbarSeverity}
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


export default PurchaseSummaryPage;
