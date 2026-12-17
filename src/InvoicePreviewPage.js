import React from "react";
import api from "./services/api";
import { useNavigate } from "react-router-dom";

import {
    Alert,
    Button,
    Checkbox,
    CircularProgress,
    FormControlLabel,
    Snackbar,
    Typography
} from "@mui/material";

class InvoicePreviewPage extends React.Component {
    constructor(props) {
        super(props);

        this.state = {
            invoiceId: null,
            invoiceHtml: "",
            metadata: null,
            loading: true,
            loadingError: "",
            confirmedCheckbox: false,
            confirming: false,
            frameLoaded: false,
            message: "",
            messageSeverity: "success"
        };

        this.invoiceFrame = null;
    }

    getInvoiceIdFromUrl = () => {
        const parts = window.location.pathname
            .split("/")
            .filter(Boolean);

        return parts[parts.length - 1];
    };

    componentDidMount() {
        const invoiceId = this.getInvoiceIdFromUrl();

        if (!invoiceId || Number.isNaN(Number(invoiceId))) {
            this.setState({
                loading: false,
                loadingError: "Invoice ID is missing or invalid."
            });
            return;
        }

        this.setState({ invoiceId: Number(invoiceId) });

        Promise.all([
            api.get(`/invoice/${invoiceId}/metadata`),
            api.get(`/invoice/${invoiceId}/preview`,
                {
                    responseType: "text",
                    headers: { Accept: "text/html" }
                }
            )
        ])
            .then(([metadataResponse, htmlResponse]) => {
                const html = htmlResponse.data;

                if (typeof html !== "string" || !html.trim()) {
                    throw new Error(
                        "The invoice preview returned empty HTML."
                    );
                }

                this.setState({
                    metadata: metadataResponse.data,
                    invoiceHtml: html,
                    loading: false,
                    loadingError: ""
                });
            })
            .catch((error) => {
                console.error("Unable to load invoice preview:", error);

                this.setState({
                    loading: false,
                    loadingError: this.getErrorMessage(
                        error,
                        "Unable to load invoice preview."
                    )
                });
            });
    }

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

    showMessage = (message, severity = "success") => {
        this.setState({
            message,
            messageSeverity: severity
        });
    };

    handleCheckboxChange = (event) => {
        this.setState({
            confirmedCheckbox: event.target.checked
        });
    };

    confirmAndPrint = () => {
        const {
            invoiceId,
            confirmedCheckbox,
            confirming,
            frameLoaded,
            metadata
        } = this.state;

        if (confirming || !frameLoaded || !invoiceId) {
            return;
        }

        const alreadyConfirmed =
            metadata && metadata.status === "CONFIRMED";

        if (alreadyConfirmed) {
            this.printInvoice(false);
            return;
        }

        if (!confirmedCheckbox) {
            return;
        }

        this.setState({ confirming: true });

        api.post(`/invoice/${invoiceId}/confirm`)
            .then((response) => {
                this.setState(
                    {
                        confirming: false,
                        metadata: {
                            ...(this.state.metadata || {}),
                            ...(response.data || {})
                        }
                    },
                    () => {
                        this.showMessage(
                            "Invoice confirmed successfully. " +
                            "Opening the print dialog.",
                            "success"
                        );

                        window.setTimeout(
                            () => this.printInvoice(true),
                            200
                        );
                    }
                );
            })
            .catch((error) => {
                console.error("Invoice confirmation failed:", error);

                this.setState({ confirming: false });

                this.showMessage(
                    this.getErrorMessage(
                        error,
                        "Unable to confirm the invoice. " +
                        "The transaction has not been submitted."
                    ),
                    "error"
                );
            });
    };

    getNextStagePath = () => {
        const metadata = this.state.metadata || {};
        const transactionId = metadata.transactionId;

        if (!transactionId) {
            return null;
        }

        const processStep = String(
            metadata.processStepCode || ""
        ).toUpperCase();

        if (processStep === "AWAITING_PAYMENT") {
            return `/awaiting-payment/${transactionId}`;
        }

        if (processStep === "COMPLETED") {
            return `/awaiting-payment/${transactionId}`;
        }

        return `/awaiting-delivery/${transactionId}`;
    };

    continueToNextStage = () => {

        const nextPath = this.getNextStagePath();

        if (!nextPath) {

            this.showMessage(
                "The invoice is confirmed, but the transaction ID " +
                "could not be determined. Return to Sales Transactions " +
                "and open the transaction there.",
                "error"
            );

            return;
        }

        /*
         * Use React Router instead of reloading the browser.
         * This preserves the existing authenticated application context.
         */
        this.props.navigate(nextPath, {
            replace: true
        });
    };

    printInvoice = (continueAfterPrint = false) => {
        if (
            !this.invoiceFrame ||
            !this.invoiceFrame.contentWindow
        ) {
            this.showMessage(
                "The invoice preview is not ready to print.",
                "error"
            );
            return;
        }

        try {
            const printWindow = this.invoiceFrame.contentWindow;

            if (continueAfterPrint) {
                printWindow.onafterprint = () => {
                    this.continueToNextStage();
                };
            }

            printWindow.focus();

            /*
             * Record that printing was launched.
             * The saved invoice snapshot remains unchanged.
             */
            api.post(
                `/invoice/${this.state.invoiceId}/printed`
            )
                .then((response) => {
                    this.setState({
                        metadata: {
                            ...(this.state.metadata || {}),
                            ...(response.data || {})
                        }
                    });
                })
                .catch((error) => {
                    console.warn(
                        "Unable to record print action:",
                        error
                    );
                });

            printWindow.print();
        } catch (error) {
            console.error("Print failed:", error);

            this.showMessage(
                "The browser could not open the print dialog. " +
                "Use Open Saved PDF instead.",
                "error"
            );
        }
    };

    // ============================================================
    // OPEN SAVED PDF
    // ============================================================

    openSavedPdf = async () => {
        const { invoiceId } = this.state;

        if (!invoiceId) {
            this.showMessage(
                "Invoice ID is missing. The saved PDF cannot be opened.",
                "error"
            );
            return;
        }

        /*
         * Open a blank tab immediately from the click handler.
         * This prevents the browser from blocking the PDF after
         * the asynchronous authenticated API request.
         */
        const pdfWindow = window.open("about:blank", "_blank");

        if (!pdfWindow) {
            this.showMessage(
                "The browser blocked the PDF window. Please allow pop-ups and try again.",
                "error"
            );
            return;
        }

        try {
            /*
             * IMPORTANT:
             * Use the configured Axios instance.
             * Its request interceptor attaches the existing JWT
             * Authorization header.
             */
            const response = await api.get(
                `/invoice/${invoiceId}/pdf`,
                {
                    responseType: "blob",
                    headers: {
                        Accept: "application/pdf"
                    }
                }
            );

            const pdfBlob = response.data instanceof Blob
                ? response.data
                : new Blob([response.data], {
                    type: "application/pdf"
                });

            /*
             * Display the authenticated PDF response.
             * The new PDF tab does not need to authenticate again.
             */
            const pdfUrl =
                window.URL.createObjectURL(pdfBlob);

            pdfWindow.location.href = pdfUrl;

            /*
             * Release the temporary object URL after
             * the PDF has had time to load.
             */
            window.setTimeout(() => {
                window.URL.revokeObjectURL(pdfUrl);
            }, 60000);

        } catch (error) {
            console.error(
                "Unable to open saved invoice PDF:",
                error
            );

            pdfWindow.close();

            this.showMessage(
                this.getErrorMessage(
                    error,
                    "Unable to open the saved invoice PDF."
                ),
                "error"
            );
        }
    };

    // ============================================================
    // CLOSE PREVIEW
    // ============================================================

    handleClosePreview = () => {
        const transactionId = this.state.metadata?.transactionId;

        /*
         * Return to the transaction inside the existing
         * authenticated React application.
         *
         * AwaitingDeliveryPage will redirect to the correct
         * workflow stage if the transaction has moved forward.
         */
        if (
            transactionId &&
            typeof this.props.navigate === "function"
        ) {
            this.props.navigate(
                `/awaiting-delivery/${transactionId}`,
                { replace: true }
            );

            return;
        }

        if (typeof this.props.navigate === "function") {
            this.props.navigate("/", {
                replace: true
            });
        }
    };

    handleSnackbarClose = () => {
        this.setState({ message: "" });
    };

    render() {
        const {
            loading,
            loadingError,
            invoiceHtml,
            metadata,
            confirmedCheckbox,
            confirming,
            frameLoaded,
            message,
            messageSeverity
        } = this.state;

        const alreadyConfirmed =
            metadata && metadata.status === "CONFIRMED";

        if (loading) {
            return (
                <div style={{
                    padding: "40px",
                    textAlign: "center"
                }}>
                    <CircularProgress />

                    <Typography style={{
                        marginTop: "15px"
                    }}>
                        Loading invoice preview...
                    </Typography>
                </div>
            );
        }

        if (loadingError) {
            return (
                <div style={{
                    padding: "30px"
                }}>
                    <Alert severity="error">
                        {loadingError}
                    </Alert>

                    <Button
                        style={{
                            marginTop: "16px"
                        }}
                        variant="outlined"
                        onClick={this.handleClosePreview}
                    >
                        Back to Transaction
                    </Button>
                </div>
            );
        }

        return (
            <div
                style={{
                    minHeight: "100vh",
                    background: "#eef2f7",
                    padding: "16px"
                }}
            >
                <div
                    style={{
                        maxWidth: "1200px",
                        margin: "0 auto"
                    }}
                >
                    <div
                        style={{
                            background: "#fff",
                            border: "1px solid #dbe2ea",
                            borderRadius: "8px",
                            padding: "16px",
                            marginBottom: "14px"
                        }}
                    >
                        <Typography
                            variant="h5"
                            style={{
                                fontWeight: 700,
                                color: "#1e293b"
                            }}
                        >
                            Invoice Preview
                        </Typography>

                        <Typography
                            variant="body2"
                            style={{
                                color: "#64748b",
                                marginTop: "5px"
                            }}
                        >
                            Invoice: {metadata?.invoiceNumber || "—"}
                            {" | "}
                            Status: {metadata?.status || "—"}
                            {" | "}
                            Transaction: {metadata?.transactionId || "—"}
                        </Typography>

                        {alreadyConfirmed ? (
                            <Alert
                                severity="success"
                                style={{
                                    marginTop: "14px"
                                }}
                            >
                                This invoice is already confirmed. You can
                                print it again or continue to the transaction's
                                current workflow stage.
                            </Alert>
                        ) : (
                            <FormControlLabel
                                style={{
                                    marginTop: "12px",
                                    display: "flex"
                                }}
                                control={
                                    <Checkbox
                                        checked={confirmedCheckbox}
                                        onChange={this.handleCheckboxChange}
                                        color="primary"
                                    />
                                }
                                label={
                                    "I have reviewed the invoice details " +
                                    "and confirm that they are correct."
                                }
                            />
                        )}

                        <div
                            style={{
                                display: "flex",
                                gap: "10px",
                                flexWrap: "wrap",
                                marginTop: "10px"
                            }}
                        >
                            <Button
                                variant="contained"
                                onClick={this.confirmAndPrint}
                                disabled={
                                    confirming ||
                                    !frameLoaded ||
                                    (!alreadyConfirmed && !confirmedCheckbox)
                                }
                            >
                                {confirming
                                    ? "Confirming..."
                                    : alreadyConfirmed
                                        ? "Print Invoice"
                                        : "Confirm & Print Invoice"}
                            </Button>

                            <Button
                                variant="outlined"
                                onClick={this.openSavedPdf}
                            >
                                Open Saved PDF / Reprint
                            </Button>

                            {alreadyConfirmed && (
                                <Button
                                    variant="contained"
                                    color="secondary"
                                    onClick={this.continueToNextStage}
                                >
                                    Continue to Transaction
                                </Button>
                            )}

                            <Button
                                variant="text"
                                onClick={this.handleClosePreview}
                            >
                                Close Preview
                            </Button>
                        </div>

                        <Typography
                            variant="caption"
                            style={{
                                display: "block",
                                color: "#64748b",
                                marginTop: "10px"
                            }}
                        >
                            Confirming the invoice submits the Sales
                            transaction, performs the final inventory check
                            and stock deduction, and moves the transaction
                            to Awaiting Delivery.
                        </Typography>
                    </div>

                    <div
                        style={{
                            background: "#fff",
                            border: "1px solid #cbd5e1",
                            minHeight: "75vh"
                        }}
                    >
                        <iframe
                            title="Generated tax invoice"
                            ref={(node) => {
                                this.invoiceFrame = node;
                            }}
                            srcDoc={invoiceHtml}
                            onLoad={() => {
                                this.setState({
                                    frameLoaded: true
                                });
                            }}
                            style={{
                                width: "100%",
                                height: "82vh",
                                border: 0,
                                background: "#fff"
                            }}
                        />
                    </div>
                </div>

                <Snackbar
                    open={Boolean(message)}
                    autoHideDuration={6000}
                    onClose={this.handleSnackbarClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >
                    <Alert
                        severity={messageSeverity}
                        variant="filled"
                        onClose={this.handleSnackbarClose}
                    >
                        {message}
                    </Alert>
                </Snackbar>
            </div>
        );
    }
}


// ============================================================
// REACT ROUTER NAVIGATION WRAPPER
// ============================================================

function InvoicePreviewPageWithNavigation(props) {
    const navigate = useNavigate();

    return (
        <InvoicePreviewPage
            {...props}
            navigate={navigate}
        />
    );
}

export default InvoicePreviewPageWithNavigation;