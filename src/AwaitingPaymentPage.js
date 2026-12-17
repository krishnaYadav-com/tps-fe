import React from "react";
import api from "./services/api";

import { Navigate, Link } from "react-router-dom";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Checkbox,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Divider,
    FormControlLabel,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";

class AwaitingPaymentPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            transactionId: null,
            summary: null,
            details: [],

            detailsLoading: true,
            detailsError: "",

            invoiceId: null,

            loading: true,
            submitting: false,

            error: "",
            message: "",

            paymentConfirmationChecked: false,

            backDialogOpen: false,
            redirectTo: ""
        };
    }

    componentDidMount() {

        const parts = window.location.pathname
            .split("/")
            .filter(Boolean);

        const transactionId = parts[parts.length - 1];

        if (
            !transactionId ||
            Number.isNaN(Number(transactionId))
        ) {

            this.setState({

                loading: false,
                detailsLoading: false,

                error: "Transaction ID is missing or invalid."

            });

            return;
        }

        this.setState({
            transactionId: Number(transactionId)
        });

        this.loadSummary(transactionId);
        this.loadDetails(transactionId);
        this.loadInvoice(transactionId);
    }

    /*
     * Browser storage key for unfinished payment confirmation.
     */
    getProgressStorageKey = (transactionId) => {
        return `tps_sales_payment_progress_${transactionId}`;
    };

    readSavedProgress = (transactionId) => {

        try {

            const saved = localStorage.getItem(
                this.getProgressStorageKey(transactionId)
            );

            return saved ? JSON.parse(saved) : null;

        } catch (error) {

            console.warn(
                "Unable to read saved payment progress:",
                error
            );

            return null;
        }
    };

    clearSavedProgress = (transactionId) => {

        try {

            localStorage.removeItem(
                this.getProgressStorageKey(transactionId)
            );

        } catch (error) {

            console.warn(
                "Unable to clear saved payment progress:",
                error
            );
        }
    };

    getStagePath = (transaction, transactionId) => {

        const processStep = String(
            transaction.processStep || ""
        ).toUpperCase();

        if (processStep === "AWAITING_DELIVERY") {
            return `/awaiting-delivery/${transactionId}`;
        }

        if (processStep === "AWAITING_PAYMENT") {
            return `/awaiting-payment/${transactionId}`;
        }

        if (processStep === "COMPLETED") {
            return `/awaiting-payment/${transactionId}`;
        }

        if (processStep === "DATA_INPUT") {
            return `/sales/${transactionId}`;
        }

        return "/sales";
    };

    /*
     * Load transaction and determine whether payment
     * is still pending or the transaction is completed.
     */
    loadSummary = (transactionId) => {

        api.get(`/sales/summary/${transactionId}`)
            .then((response) => {

                const data = response.data || {};

                const transaction =
                    data.transaction ||
                    data.transactionHeader ||
                    data;

                const processStep = String(
                    transaction.processStep || ""
                ).toUpperCase();

                /*
                 * Always display the page matching the
                 * latest database process stage.
                 */
                if (
                    processStep !== "AWAITING_PAYMENT" &&
                    processStep !== "COMPLETED"
                ) {

                    this.clearSavedProgress(transactionId);

                    this.setState({

                        summary: {
                            ...data,
                            transaction
                        },

                        loading: false,

                        redirectTo: this.getStagePath(
                            transaction,
                            transactionId
                        )

                    });

                    return;
                }

                /*
                 * Once payment is completed, any unfinished
                 * checkbox draft is no longer needed.
                 */
                if (processStep === "COMPLETED") {

                    this.clearSavedProgress(transactionId);

                }

                const savedProgress =
                    processStep === "AWAITING_PAYMENT"
                        ? this.readSavedProgress(transactionId)
                        : null;

                this.setState({

                    summary: {
                        ...data,
                        transaction
                    },

                    paymentConfirmationChecked:
                        savedProgress?.paymentConfirmationChecked === true,

                    loading: false,
                    error: ""

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to load payment transaction:",
                    error
                );

                this.setState({

                    loading: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to load the transaction summary."
                    )

                });

            });
    };

    loadDetails = (transactionId) => {

        api.get(`/sales/claim/${transactionId}`)
            .then((response) => {

                const details = this.extractDetails(response.data);

                this.setState({

                    details,

                    detailsLoading: false,

                    detailsError:
                        details.length === 0
                            ? "No saved item details were returned for this transaction."
                            : ""

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to load saved transaction items:",
                    error
                );

                this.setState({

                    detailsLoading: false,

                    detailsError: this.getErrorMessage(
                        error,
                        "Unable to load the saved item details."
                    )

                });

            });
    };

    extractDetails = (payload) => {

        if (!payload || typeof payload !== "object") {
            return [];
        }

        const roots = [
            payload,
            payload.data,
            payload.result
        ].filter(
            (value) =>
                value &&
                typeof value === "object"
        );

        const keys = [
            "details",
            "transactionDetails",
            "itemDetails",
            "salesDetails",
            "items"
        ];

        for (const root of roots) {

            for (const key of keys) {

                if (Array.isArray(root[key])) {
                    return root[key];
                }

            }

        }

        for (const root of roots) {

            const arrays = Object.values(root).filter(
                Array.isArray
            );

            const matchingArray = arrays.find(
                (array) =>
                    array.length > 0 &&
                    array.some(
                        (item) =>
                            item &&
                            typeof item === "object" &&
                            (
                                "itemCode" in item ||
                                "quantity" in item ||
                                "rate" in item
                            )
                    )
            );

            if (matchingArray) {
                return matchingArray;
            }

        }

        return [];
    };

    loadInvoice = (transactionId) => {

        api.get(`/invoice/by-transaction/${transactionId}`)
            .then((response) => {

                this.setState({
                    invoiceId:
                        response.data?.invoiceId || null
                });

            })
            .catch(() => {

                this.setState({
                    invoiceId: null
                });

            });
    };

    getErrorMessage = (error, fallback) => {

        if (error.response && error.response.data) {

            const data = error.response.data;

            if (typeof data === "string") {
                return data;
            }

            if (data.message) {
                return data.message;
            }
        }

        return error.message || fallback;
    };

    formatAmount = (amount) => {

        return `₹${Number(amount || 0).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    };

    handlePaymentCheckbox = (event) => {

        this.setState({

            paymentConfirmationChecked:
                event.target.checked,

            error: ""

        });

    };

    handleViewInvoice = () => {

        if (!this.state.invoiceId) {

            alert("No saved invoice was found.");

            return;
        }

        window.open(
            `/invoice-preview/${this.state.invoiceId}`,
            "_blank"
        );

    };

    /*
     * Back to Sales confirmation.
     */
    handleBackToSales = () => {

        if (this.state.submitting) {
            return;
        }

        this.setState({
            backDialogOpen: true
        });

    };

    handleCancelBack = () => {

        this.setState({
            backDialogOpen: false
        });

    };

    /*
     * Save unfinished checkbox state and navigate to Sales.
     *
     * This does NOT confirm customer payment.
     */
    handleSaveAndReturn = () => {

        const {
            transactionId,
            paymentConfirmationChecked
        } = this.state;

        if (!transactionId) {
            return;
        }

        try {

            localStorage.setItem(

                this.getProgressStorageKey(transactionId),

                JSON.stringify({

                    paymentConfirmationChecked,

                    savedAt: new Date().toISOString()

                })

            );

            this.setState({

                backDialogOpen: false,

                redirectTo: "/sales"

            });

        } catch (error) {

            console.error(
                "Unable to save payment progress:",
                error
            );

            this.setState({

                backDialogOpen: false,

                error:
                    "Unable to save your progress in browser storage. Please check browser storage permissions."

            });

        }

    };

    /*
     * Final customer payment confirmation.
     */
    handleConfirmPayment = () => {

        const {
            transactionId,
            paymentConfirmationChecked,
            submitting
        } = this.state;

        if (!paymentConfirmationChecked) {

            this.setState({

                error:
                    "Please confirm that the full customer invoice payment has been received."

            });

            return;
        }

        if (submitting) {
            return;
        }

        this.setState({
            submitting: true,
            error: ""
        });

        api.post(
            `/sales/awaiting-payment/${transactionId}/confirm`
        )
            .then((response) => {

                const transaction = response.data || {};

                const currentSummary =
                    this.state.summary || {};

                this.clearSavedProgress(transactionId);

                this.setState({

                    summary: {
                        ...currentSummary,
                        transaction
                    },

                    submitting: false,

                    paymentConfirmationChecked: false,

                    message:
                        String(
                            transaction.processStep || ""
                        ).toUpperCase() === "COMPLETED"
                            ? "Payment recorded. The transaction is now completed."
                            : "Payment status saved.",

                    error: ""

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to confirm customer payment:",
                    error
                );

                this.setState({

                    submitting: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to confirm payment."
                    )

                });

            });

    };

    renderItemsTable = () => {

        const {
            details,
            detailsLoading,
            detailsError
        } = this.state;

        if (detailsLoading) {

            return (

                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "20px"
                    }}
                >

                    <CircularProgress size={20} />

                    <Typography variant="body2">
                        Loading saved item details...
                    </Typography>

                </div>

            );
        }

        if (detailsError) {

            return (
                <Alert severity="warning">
                    {detailsError}
                </Alert>
            );

        }

        return (

            <TableContainer
                component={Paper}
                variant="outlined"
                style={{ marginTop: "10px" }}
            >

                <Table size="small">

                    <TableHead>

                        <TableRow>
                            <TableCell>Item Code</TableCell>
                            <TableCell>Item Name</TableCell>
                            <TableCell>HSN</TableCell>
                            <TableCell align="right">Quantity</TableCell>
                            <TableCell align="right">Rate</TableCell>
                            <TableCell align="right">GST %</TableCell>
                            <TableCell align="right">Tax Amount</TableCell>
                            <TableCell align="right">Line Total</TableCell>
                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {details.length === 0 ? (

                            <TableRow>

                                <TableCell colSpan={8} align="center">
                                    No items found.
                                </TableCell>

                            </TableRow>

                        ) : (

                            details.map((item, index) => (

                                <TableRow
                                    key={
                                        item.transactionDetailId ||
                                        `${item.itemCode}-${index}`
                                    }
                                >

                                    <TableCell>
                                        {item.itemCode ?? "—"}
                                    </TableCell>

                                    <TableCell>
                                        {item.itemName || "—"}
                                    </TableCell>

                                    <TableCell>
                                        {item.hsn || "—"}
                                    </TableCell>

                                    <TableCell align="right">
                                        {item.quantity ?? 0}
                                        {item.unitOfMeasure
                                            ? ` ${item.unitOfMeasure}`
                                            : ""}
                                    </TableCell>

                                    <TableCell align="right">
                                        {this.formatAmount(item.rate)}
                                    </TableCell>

                                    <TableCell align="right">
                                        {Number(
                                            item.gstPer || 0
                                        ).toFixed(2)}%
                                    </TableCell>

                                    <TableCell align="right">
                                        {this.formatAmount(item.taxAmount)}
                                    </TableCell>

                                    <TableCell align="right">
                                        {this.formatAmount(
                                            item.inclusiveAmount ??
                                            (
                                                Number(item.subAmount || 0) +
                                                Number(item.taxAmount || 0)
                                            )
                                        )}
                                    </TableCell>

                                </TableRow>

                            ))

                        )}

                    </TableBody>

                </Table>

            </TableContainer>

        );
    };

    renderTransactionSummary = () => {

        const { summary } = this.state;

        if (!summary) {
            return null;
        }

        const transaction =
            summary.transaction || summary;

        const party = summary.party || {};

        return (

            <Card
                variant="outlined"
                style={{ marginTop: "22px" }}
            >

                <CardContent>

                    <Typography
                        variant="h6"
                        fontWeight="bold"
                    >
                        Transaction Summary
                    </Typography>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(210px, 1fr))",
                            gap: "16px",
                            marginTop: "18px",
                            marginBottom: "20px"
                        }}
                    >

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Transaction Number
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.transactionNo ||
                                    transaction.transactionId ||
                                    "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Transaction Date
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.transactionDate || "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Party
                            </Typography>
                            <Typography fontWeight="medium">
                                {party.partyName ||
                                    party.name ||
                                    transaction.partyCode ||
                                    "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Party Code
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.partyCode || "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Customer Payment Terms
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.paymentTerms || "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Payment Due Date
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.paymentDueDate || "—"}
                            </Typography>
                        </div>

                        <div>
                            <Typography variant="caption" color="text.secondary">
                                Delivery Mode
                            </Typography>
                            <Typography fontWeight="medium">
                                {transaction.deliveryMode || "—"}
                            </Typography>
                        </div>

                    </div>

                    <Divider style={{ marginBottom: "16px" }} />

                    <Typography
                        variant="subtitle1"
                        fontWeight="bold"
                    >
                        Items Entered During Data Input
                    </Typography>

                    {this.renderItemsTable()}

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginTop: "18px"
                        }}
                    >

                        <div style={{ minWidth: "230px" }}>

                            <Typography variant="body2" color="text.secondary">
                                Subtotal: {this.formatAmount(transaction.subtotal)}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                                GST: {this.formatAmount(transaction.gstAmount)}
                            </Typography>

                            <Typography
                                variant="h6"
                                fontWeight="bold"
                                style={{ marginTop: "6px" }}
                            >
                                Invoice Total: {this.formatAmount(transaction.totalAmount)}
                            </Typography>

                        </div>

                    </div>

                </CardContent>

            </Card>

        );
    };

    render() {

        const {
            summary,
            loading,
            error,
            redirectTo,
            backDialogOpen,
            submitting,
            paymentConfirmationChecked
        } = this.state;

        if (redirectTo) {
            return <Navigate to={redirectTo} replace />;
        }

        if (loading) {

            return (

                <div
                    style={{
                        padding: "40px",
                        textAlign: "center"
                    }}
                >

                    <CircularProgress />

                    <Typography style={{ marginTop: "12px" }}>
                        Loading payment information...
                    </Typography>

                </div>

            );
        }

        if (error && !summary) {

            return (

                <div style={{ padding: "24px" }}>

                    <Alert severity="error">
                        {error}
                    </Alert>

                    <Button
                        component={Link}
                        to="/sales"
                        style={{ marginTop: "16px" }}
                    >
                        Back to Sales
                    </Button>

                </div>

            );
        }

        const transaction =
            summary?.transaction ||
            summary ||
            {};

        const processStep = String(
            transaction.processStep || ""
        ).toUpperCase();

        const isCompleted = processStep === "COMPLETED";

        const isAwaitingPayment =
            processStep === "AWAITING_PAYMENT";

        return (

            <div
                style={{
                    padding: "24px",
                    maxWidth: "1450px",
                    margin: "0 auto"
                }}
            >

                {/* Heading and Back button */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                        marginBottom: "20px"
                    }}
                >

                    <div>

                        <Typography
                            variant="h4"
                            fontWeight="bold"
                        >
                            {isCompleted
                                ? "Transaction Completed"
                                : "Awaiting Payment"}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            style={{ marginTop: "6px" }}
                        >
                            Transaction:{" "}
                            {transaction.transactionNo ||
                                transaction.transactionId ||
                                this.state.transactionId}
                        </Typography>

                    </div>

                    <Button
                        variant="outlined"
                        onClick={this.handleBackToSales}
                        disabled={submitting}
                    >
                        Back to Sales
                    </Button>

                </div>

                {/* Payment form */}

                {isCompleted ? (

                    <Alert severity="success">
                        This transaction is completed. Delivery and
                        customer payment have both been recorded.
                    </Alert>

                ) : isAwaitingPayment ? (

                    <Card variant="outlined">

                        <CardContent>

                            <Typography
                                variant="h6"
                                fontWeight="bold"
                            >
                                Customer Payment Confirmation
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                style={{
                                    marginTop: "8px",
                                    marginBottom: "18px"
                                }}
                            >
                                Confirm only after the customer's full
                                invoice amount has been received.
                            </Typography>

                            <Typography
                                variant="h5"
                                fontWeight="bold"
                                style={{ marginBottom: "18px" }}
                            >
                                Amount:{" "}
                                {this.formatAmount(transaction.totalAmount)}
                            </Typography>

                            <FormControlLabel

                                control={

                                    <Checkbox
                                        checked={paymentConfirmationChecked}
                                        onChange={this.handlePaymentCheckbox}
                                    />

                                }

                                label={
                                    "I confirm that the full customer invoice " +
                                    "payment has been received."
                                }

                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                                display="block"
                                style={{ marginTop: "6px" }}
                            >
                                Transport charges and customer invoice
                                payments are tracked separately.
                            </Typography>

                            {error && (

                                <Alert
                                    severity="error"
                                    style={{ marginTop: "16px" }}
                                >
                                    {error}
                                </Alert>

                            )}

                            <div
                                style={{
                                    display: "flex",
                                    gap: "12px",
                                    flexWrap: "wrap",
                                    marginTop: "22px"
                                }}
                            >

                                <Button
                                    variant="contained"
                                    onClick={this.handleConfirmPayment}
                                    disabled={
                                        submitting ||
                                        !paymentConfirmationChecked
                                    }
                                >
                                    {submitting
                                        ? "Recording Payment..."
                                        : "Confirm Full Payment"}
                                </Button>

                                {this.state.invoiceId && (

                                    <Button
                                        variant="outlined"
                                        onClick={this.handleViewInvoice}
                                    >
                                        View / Reprint Invoice
                                    </Button>

                                )}

                            </div>

                        </CardContent>

                    </Card>

                ) : (

                    <Alert severity="warning">
                        This transaction is not currently awaiting payment.
                        Its current process stage is{" "}
                        {transaction.processStep || "unknown"}.
                    </Alert>

                )}

                {this.renderTransactionSummary()}

                {this.state.message && (

                    <Alert
                        severity="success"
                        style={{ marginTop: "18px" }}
                    >
                        {this.state.message}
                    </Alert>

                )}

                {/* Save-progress confirmation */}

                <Dialog
                    open={backDialogOpen}
                    onClose={this.handleCancelBack}
                >

                    <DialogTitle>
                        Save Progress and Return to Sales?
                    </DialogTitle>

                    <DialogContent>

                        <DialogContentText>
                            Your payment confirmation selection will be
                            saved. When you reopen this transaction from
                            the Sales list, you can continue from Awaiting
                            Payment. The actual payment status will not
                            change until you click Confirm Full Payment.
                        </DialogContentText>

                    </DialogContent>

                    <DialogActions>

                        <Button
                            onClick={this.handleCancelBack}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            onClick={this.handleSaveAndReturn}
                        >
                            Save & Return to Sales
                        </Button>

                    </DialogActions>

                </Dialog>

            </div>

        );
    }
}

export default AwaitingPaymentPage;