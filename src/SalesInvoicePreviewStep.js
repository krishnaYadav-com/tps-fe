import React from "react";
import { useNavigate } from "react-router-dom";
import api from "./services/api";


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
    Stack,
    Typography
} from "@mui/material";

class SalesInvoicePreviewStepClass extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            invoiceId: null,
            invoiceHtml: "",
            metadata: null,

            loading: true,
            confirming: false,
            frameLoaded: false,

            reviewed: false,
            confirmed: false,

            backDialogOpen: false,
            error: ""
        };

        this.invoiceFrame = null;
    }

    componentDidMount() {
        this.loadInvoicePreview();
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

    /*
     * Generate or refresh invoice preview.
     */
    loadInvoicePreview = () => {

        const transactionId = this.props.transactionId;

        if (!transactionId) {
            this.setState({
                loading: false,
                error: "Transaction ID is missing."
            });
            return;
        }

        this.setState({
            loading: true,
            error: "",
            frameLoaded: false,
            invoiceHtml: "",
            reviewed: false,
            invoiceId: null
        });

        api.post(`/invoice/preview/${transactionId}`)
            .then((previewResponse) => {

                const previewMetadata = previewResponse.data || {};
                const invoiceId = previewMetadata.invoiceId;

                if (!invoiceId) {
                    throw new Error(
                        "The backend did not return an invoice ID."
                    );
                }

                return Promise.all([
                    Promise.resolve(previewMetadata),

                    api.get(`/invoice/${invoiceId}/metadata`),

                    api.get(
                        `/invoice/${invoiceId}/preview`,
                        {
                            responseType: "text",
                            headers: {
                                Accept: "text/html"
                            }
                        }
                    )
                ]);
            })
            .then(([previewMetadata, metadataResponse, htmlResponse]) => {

                const html = htmlResponse.data;

                const metadata = {
                    ...previewMetadata,
                    ...(metadataResponse.data || {})
                };

                if (
                    typeof html !== "string" ||
                    !html.trim()
                ) {
                    throw new Error(
                        "The invoice preview returned empty HTML."
                    );
                }

                this.setState({

                    invoiceId:
                        metadata.invoiceId ||
                        previewMetadata.invoiceId,

                    metadata,
                    invoiceHtml: html,
                    loading: false,

                    confirmed:
                        String(metadata.status || "").toUpperCase()
                        === "CONFIRMED",

                    reviewed: false,
                    error: ""

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to generate invoice preview:",
                    error
                );

                this.setState({
                    loading: false,
                    error: this.getErrorMessage(
                        error,
                        "Unable to generate invoice preview."
                    )
                });

            });
    };

    handleReviewChange = (event) => {

        if (this.state.confirmed || this.state.confirming) {
            return;
        }

        this.setState({
            reviewed: event.target.checked,
            error: ""
        });
    };

    /*
     * FINAL INVOICE CONFIRMATION
     *
     * After successful confirmation:
     *
     * 1. Backend confirms invoice.
     * 2. Backend submits Sales transaction.
     * 3. Inventory is deducted.
     * 4. process_step becomes AWAITING_DELIVERY.
     * 5. React redirects to /sales.
     * 6. Success message is displayed on SalesQueuePage.
     */
    handleSubmitSales = () => {

        const {
            invoiceId,
            reviewed,
            confirming,
            confirmed
        } = this.state;

        if (!invoiceId || confirming || confirmed) {
            return;
        }

        if (!reviewed) {
            this.setState({
                error:
                    "Please review the invoice and confirm that its details are correct."
            });
            return;
        }

        this.setState({
            confirming: true,
            error: ""
        });

        api.post(`/invoice/${invoiceId}/confirm`)
            .then((response) => {

                const responseData = response.data || {};

                const metadata = {
                    ...this.state.metadata,
                    ...responseData,
                    status: "CONFIRMED"
                };

                const processStep = String(
                    responseData.processStepCode ||
                    responseData.processStep ||
                    ""
                ).toUpperCase();

                /*
                 * The backend should return AWAITING_DELIVERY
                 * after successful Sales submission.
                 */
                if (processStep !== "AWAITING_DELIVERY") {

                    this.setState({

                        confirming: false,
                        confirmed: true,
                        metadata,

                        error:
                            "Invoice was confirmed, but the expected AWAITING_DELIVERY process stage was not returned. Please check the Sales transaction before proceeding."

                    });

                    console.error(
                        "Unexpected Sales process stage:",
                        processStep
                    );

                    return;
                }

                /*
                 * Navigate only after backend confirmation succeeds.
                 *
                 * The message is passed to SalesQueuePage through
                 * React Router navigation state.
                 */
                this.setState({

                    confirming: false,
                    confirmed: true,
                    reviewed: false,
                    metadata

                }, () => {

                    this.props.navigate(
                        "/sales",
                        {
                            replace: true,

                            state: {
                                salesSuccessMessage:
                                    "Sales transaction submitted successfully! " +
                                    "The transaction is now in the Awaiting Delivery stage.",

                                salesSuccessTransactionId:
                                    this.props.transactionId
                            }
                        }
                    );

                });

            })
            .catch((error) => {

                console.error(
                    "Invoice confirmation failed:",
                    error
                );

                this.setState({

                    confirming: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to confirm invoice. Please check inventory and try again."
                    )

                });

            });
    };

    handlePrintInvoice = () => {

        if (
            !this.invoiceFrame ||
            !this.invoiceFrame.contentWindow
        ) {
            this.setState({
                error: "Invoice preview is not ready to print."
            });
            return;
        }

        if (!this.state.confirmed) {
            this.setState({
                error: "Confirm the invoice before printing."
            });
            return;
        }

        try {

            this.invoiceFrame.contentWindow.focus();
            this.invoiceFrame.contentWindow.print();

            api.post(`/invoice/${this.state.invoiceId}/printed`)
                .then((response) => {

                    this.setState({
                        metadata: {
                            ...this.state.metadata,
                            ...(response.data || {})
                        }
                    });

                })
                .catch((error) => {

                    console.warn(
                        "Unable to record invoice printing:",
                        error
                    );

                });

        } catch (error) {

            console.error(
                "Invoice printing failed:",
                error
            );

            this.setState({
                error: "Unable to open the print dialog."
            });
        }
    };

    handleOpenSavedPdf = () => {

        if (
            !this.state.invoiceId ||
            !this.state.confirmed
        ) {
            return;
        }

        window.open(
            `http://localhost:8080/invoice/${this.state.invoiceId}/pdf`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    handleBackToSales = () => {

        if (this.state.confirming) {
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

    handleSaveAndReturn = () => {

        this.setState({
            backDialogOpen: false
        }, () => {

            this.props.navigate(
                "/sales",
                {
                    replace: true
                }
            );

        });
    };

    render() {

        const {
            invoiceId,
            invoiceHtml,
            metadata,
            loading,
            confirming,
            frameLoaded,
            reviewed,
            confirmed,
            error,
            backDialogOpen
        } = this.state;

        if (loading) {

            return (
                <div
                    className="sales-card"
                    style={{
                        padding: "45px",
                        textAlign: "center"
                    }}
                >
                    <CircularProgress />

                    <Typography style={{ marginTop: "14px" }}>
                        Generating invoice preview...
                    </Typography>
                </div>
            );
        }

        if (error && !invoiceHtml) {

            return (
                <div className="sales-card">

                    <Alert severity="error">
                        {error}
                    </Alert>

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        flexWrap="wrap"
                        gap={2}
                        style={{ marginTop: "20px" }}
                    >

                        <Button
                            variant="outlined"
                            onClick={this.props.previousStep}
                        >
                            Back to Summary
                        </Button>

                        <Button
                            variant="outlined"
                            onClick={this.handleBackToSales}
                        >
                            Back to Sales
                        </Button>

                        <Button
                            variant="contained"
                            onClick={this.loadInvoicePreview}
                        >
                            Retry Preview
                        </Button>

                    </Stack>

                </div>
            );
        }

        return (

            <div className="sales-card">

                {/* Heading */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                        marginBottom: "20px"
                    }}
                >

                    <div>

                        <Typography
                            variant="h5"
                            fontWeight="bold"
                            color="#1e293b"
                        >
                            {confirmed
                                ? "Invoice Confirmed"
                                : "Invoice Preview"}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            style={{ marginTop: "5px" }}
                        >
                            {confirmed
                                ? "The final invoice has been confirmed."
                                : "Review the generated invoice before submitting the Sales transaction."}
                        </Typography>

                    </div>

                    <Button
                        variant="outlined"
                        onClick={this.handleBackToSales}
                        disabled={confirming}
                    >
                        Back to Sales
                    </Button>

                </div>

                {/* Invoice Metadata */}

                <Card
                    variant="outlined"
                    style={{
                        borderRadius: "10px",
                        marginBottom: "18px"
                    }}
                >

                    <CardContent>

                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(auto-fit, minmax(200px, 1fr))",
                                gap: "16px"
                            }}
                        >

                            <div>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Invoice Number
                                </Typography>

                                <Typography fontWeight="bold">
                                    {metadata?.invoiceNumber || "—"}
                                </Typography>
                            </div>

                            <div>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Transaction Number
                                </Typography>

                                <Typography fontWeight="bold">
                                    {this.props.transactionNo || "—"}
                                </Typography>
                            </div>

                            <div>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Invoice Status
                                </Typography>

                                <Typography
                                    fontWeight="bold"
                                    color={
                                        confirmed
                                            ? "success.main"
                                            : "warning.main"
                                    }
                                >
                                    {confirmed
                                        ? "CONFIRMED"
                                        : "PREVIEW"}
                                </Typography>
                            </div>

                        </div>

                    </CardContent>

                </Card>

                {confirmed && (
                    <Alert
                        severity="success"
                        style={{ marginBottom: "18px" }}
                    >
                        Invoice confirmed successfully.
                    </Alert>
                )}

                {error && (
                    <Alert
                        severity="error"
                        style={{ marginBottom: "18px" }}
                    >
                        {error}
                    </Alert>
                )}

                {/* Invoice HTML */}

                <Card
                    variant="outlined"
                    style={{
                        borderRadius: "10px",
                        overflow: "hidden"
                    }}
                >

                    <CardContent
                        style={{
                            padding: "12px",
                            background: "#f1f5f9"
                        }}
                    >

                        <Typography
                            variant="subtitle1"
                            fontWeight="bold"
                            style={{
                                marginBottom: "10px",
                                color: "#1e293b"
                            }}
                        >
                            Generated Tax Invoice
                        </Typography>

                        <div
                            style={{
                                background: "#ffffff",
                                border: "1px solid #cbd5e1"
                            }}
                        >

                            <iframe
                                title="Sales Invoice Preview"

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
                                    display: "block",
                                    width: "100%",
                                    height: "850px",
                                    border: "none",
                                    background: "#ffffff"
                                }}
                            />

                        </div>

                    </CardContent>

                </Card>

                {/* Review checkbox */}

                {!confirmed && (

                    <Card
                        variant="outlined"
                        style={{
                            borderRadius: "10px",
                            marginTop: "18px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="subtitle1"
                                fontWeight="bold"
                                style={{ marginBottom: "10px" }}
                            >
                                Invoice Review Confirmation
                            </Typography>

                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={reviewed}
                                        onChange={this.handleReviewChange}
                                        disabled={
                                            confirming ||
                                            !frameLoaded
                                        }
                                    />
                                }
                                label={
                                    "I have reviewed the invoice and confirm " +
                                    "that the transaction details, customer, " +
                                    "items, quantities, rates and GST are correct."
                                }
                            />

                        </CardContent>

                    </Card>

                )}

                <Divider style={{ margin: "22px 0" }} />

                {/* Buttons */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                        flexWrap: "wrap"
                    }}
                >

                    {!confirmed ? (

                        <>

                            <Button
                                variant="outlined"
                                onClick={this.props.previousStep}
                                disabled={confirming}
                            >
                                Back to Summary
                            </Button>

                            <Button
                                variant="contained"
                                color="success"
                                onClick={this.handleSubmitSales}
                                disabled={
                                    confirming ||
                                    !reviewed ||
                                    !frameLoaded ||
                                    !invoiceId
                                }
                            >
                                {confirming
                                    ? "Submitting Sales..."
                                    : "Submit Sales Transaction"}
                            </Button>

                        </>

                    ) : (

                        <>

                            <Button
                                variant="outlined"
                                onClick={this.handlePrintInvoice}
                                disabled={!frameLoaded}
                            >
                                Print Invoice
                            </Button>

                            <Button
                                variant="outlined"
                                onClick={this.handleOpenSavedPdf}
                            >
                                Open Final Invoice PDF
                            </Button>

                            <Button
                                variant="contained"
                                onClick={this.handleBackToSales}
                            >
                                Back to Sales
                            </Button>

                        </>

                    )}

                </div>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    style={{ marginTop: "14px" }}
                >
                    Inventory is validated and deducted only after
                    successful final invoice confirmation.
                </Typography>

                {/* Back Confirmation Dialog */}

                <Dialog
                    open={backDialogOpen}
                    onClose={this.handleCancelBack}
                >

                    <DialogTitle>
                        Save Progress and Return to Sales?
                    </DialogTitle>

                    <DialogContent>

                        <DialogContentText>
                            Your invoice preview is saved. You can reopen
                            this transaction from the Sales list and
                            continue where you left off. The invoice
                            will not be confirmed by leaving this page.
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

/*
 * React Router wrapper for useNavigate().
 */
function SalesInvoicePreviewStep(props) {

    const navigate = useNavigate();

    return (
        <SalesInvoicePreviewStepClass
            {...props}
            navigate={navigate}
        />
    );
}

export default SalesInvoicePreviewStep;