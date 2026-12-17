
import React from "react";
import api from "./services/api";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Chip,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Box
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";

class InvoicePage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            invoices: [],
            loading: true,
            refreshing: false,
            error: "",

            pdfDialogOpen: false,
            pdfLoading: false,
            pdfUrl: "",
            selectedInvoice: null
        };

        this.pdfObjectUrl = null;
    }

    componentDidMount() {
        this.loadInvoices();
    }

    componentWillUnmount() {
        this.cleanupPdfUrl();
    }

    // =========================================================
    // LOAD CONFIRMED INVOICES
    // =========================================================

    loadInvoices = async () => {

        this.setState({
            loading: this.state.invoices.length === 0,
            refreshing: true,
            error: ""
        });

        try {

            const response = await api.get("/sales/queue");

            const transactions = Array.isArray(response.data)
                ? response.data
                : [];

            const results = await Promise.all(
                transactions.map(async (transaction) => {

                    if (!transaction.transactionId) {
                        return null;
                    }

                    try {

                        const invoiceResponse = await api.get(
                            `/invoice/by-transaction/${transaction.transactionId}`
                        );

                        const invoice = invoiceResponse.data || {};

                        if (
                            String(invoice.status || "").toUpperCase()
                            !== "CONFIRMED"
                        ) {
                            return null;
                        }

                        return {
                            ...invoice,
                            transactionNo:
                                transaction.transactionNo ||
                                invoice.transactionNo ||
                                `Transaction ${transaction.transactionId}`,
                            transactionDate:
                                transaction.transactionDate || "",
                            totalAmount:
                                transaction.totalAmount ?? 0
                        };

                    } catch (error) {

                        // Do not hide authentication or authorization failures.
                        if (
                            error.response?.status === 401 ||
                            error.response?.status === 403
                        ) {
                            throw error;
                        }

                        // No invoice is expected for unconfirmed transactions.
                        if (
                            error.response?.status === 404 ||
                            error.response?.status === 400
                        ) {
                            return null;
                        }

                        console.warn(
                            "Unable to retrieve invoice:",
                            transaction.transactionId,
                            error
                        );

                        return null;
                    }
                })
            );

            const invoices = results
                .filter(Boolean)
                .sort((first, second) => {

                    const firstDate = first.generatedAt
                        ? new Date(first.generatedAt).getTime()
                        : 0;

                    const secondDate = second.generatedAt
                        ? new Date(second.generatedAt).getTime()
                        : 0;

                    return secondDate - firstDate;
                });

            this.setState({
                invoices,
                loading: false,
                refreshing: false,
                error: ""
            });

        } catch (error) {

            console.error("Unable to load invoices:", error);

            this.setState({
                loading: false,
                refreshing: false,
                error: this.getErrorMessage(
                    error,
                    "Unable to load invoices. Please try again."
                )
            });
        }
    };

    // =========================================================
    // ERROR MESSAGE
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
            return "You do not have permission to access invoices.";
        }

        if (error.response?.status === 406) {
            return "The server could not provide the invoice in PDF format. Please check the PDF endpoint configuration.";
        }

        return error.message || fallback;
    };

    // =========================================================
    // DATE FORMATTING
    // =========================================================

    formatDateTime = (value) => {

        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });
    };

    // =========================================================
    // AMOUNT FORMATTING
    // =========================================================

    formatAmount = (amount) => {

        return `₹${Number(amount || 0).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    };

    // =========================================================
    // PDF URL CLEANUP
    // =========================================================

    cleanupPdfUrl = () => {

        if (this.pdfObjectUrl) {
            URL.revokeObjectURL(this.pdfObjectUrl);
            this.pdfObjectUrl = null;
        }
    };

    // =========================================================
    // VIEW INVOICE PDF
    //
    // IMPORTANT:
    // Accept: application/pdf
    // tells Spring that this request expects a PDF response.
    //
    // responseType: blob
    // receives the PDF as binary data.
    // =========================================================

    handleViewInvoice = async (invoice) => {

        if (!invoice.invoiceId) {

            this.setState({
                error: "The invoice ID is missing."
            });

            return;
        }

        this.setState({
            pdfLoading: true,
            pdfDialogOpen: true,
            selectedInvoice: invoice,
            pdfUrl: "",
            error: ""
        });

        try {

            console.log(
                "Requesting invoice PDF:",
                invoice.invoiceId
            );

            const response = await api.get(
                `/invoice/${invoice.invoiceId}/pdf`,
                {
                    responseType: "blob",

                    headers: {
                        Accept: "application/pdf"
                    }
                }
            );

            const contentType =
                response.headers["content-type"] || "";

            if (
                !contentType.toLowerCase().includes("application/pdf")
            ) {
                throw new Error(
                    `Expected PDF response but received ${contentType || "an unknown content type"}.`
                );
            }

            const pdfBlob = response.data instanceof Blob
                ? response.data
                : new Blob(
                    [response.data],
                    { type: "application/pdf" }
                );

            if (pdfBlob.size === 0) {

                throw new Error(
                    "The invoice PDF returned by the server is empty."
                );
            }

            this.cleanupPdfUrl();

            const objectUrl = URL.createObjectURL(pdfBlob);

            this.pdfObjectUrl = objectUrl;

            this.setState({
                pdfUrl: objectUrl,
                pdfLoading: false,
                pdfDialogOpen: true
            });

        } catch (error) {

            console.error(
                "Unable to load invoice PDF:",
                error
            );

            this.setState({
                pdfLoading: false,
                pdfDialogOpen: false,
                error: this.getErrorMessage(
                    error,
                    "Unable to open invoice PDF."
                )
            });
        }
    };

    // =========================================================
    // CLOSE PDF PREVIEW
    // =========================================================

    handleClosePdf = () => {

        this.cleanupPdfUrl();

        this.setState({
            pdfDialogOpen: false,
            pdfLoading: false,
            pdfUrl: "",
            selectedInvoice: null
        });
    };

    // =========================================================
    // DOWNLOAD PDF
    // =========================================================

    handleDownloadPdf = () => {

        if (!this.state.pdfUrl) {
            return;
        }

        const invoiceNumber =
            this.state.selectedInvoice?.invoiceNumber || "Invoice";

        const anchor = document.createElement("a");

        anchor.href = this.state.pdfUrl;
        anchor.download = `${invoiceNumber}.pdf`;

        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
    };

    // =========================================================
    // RENDER
    // =========================================================

    render() {

        const columns = [

            {
                field: "invoiceNumber",
                headerName: "Invoice Code",
                minWidth: 155,
                flex: 1,
                align: "left",
                headerAlign: "left"
            },

            {
                field: "transactionNo",
                headerName: "Transaction No",
                minWidth: 170,
                flex: 1,
                align: "left",
                headerAlign: "left"
            },

            {
                field: "transactionDate",
                headerName: "Transaction Date",
                minWidth: 145,
                flex: 0.85,
                align: "center",
                headerAlign: "center",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            textAlign: "center",
                            whiteSpace: "nowrap"
                        }}
                    >
                        {params.value || "—"}
                    </div>
                )
            },

            {
                field: "generatedAt",
                headerName: "Generated Date & Time",
                minWidth: 210,
                flex: 1.25,
                align: "left",
                headerAlign: "left",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            textAlign: "left",
                            whiteSpace: "nowrap"
                        }}
                    >
                        {this.formatDateTime(params.value)}
                    </div>
                )
            },

            {
                field: "confirmedAt",
                headerName: "Submitted Date & Time",
                minWidth: 210,
                flex: 1.25,
                align: "left",
                headerAlign: "left",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            textAlign: "left",
                            whiteSpace: "nowrap"
                        }}
                    >
                        {this.formatDateTime(params.value)}
                    </div>
                )
            },

            {
                field: "totalAmount",
                headerName: "Total Amount",
                minWidth: 145,
                flex: 0.9,
                align: "right",
                headerAlign: "right",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            textAlign: "right",
                            paddingRight: "12px",
                            boxSizing: "border-box",
                            whiteSpace: "nowrap",
                            fontVariantNumeric: "tabular-nums"
                        }}
                    >
                        {this.formatAmount(params.value)}
                    </div>
                )
            },

            {
                field: "status",
                headerName: "Status",
                minWidth: 125,
                flex: 0.75,
                align: "center",
                headerAlign: "center",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        <Chip
                            label={params.value || "CONFIRMED"}
                            color="success"
                            size="small"
                            variant="outlined"
                        />
                    </div>
                )
            },

            {
                field: "action",
                headerName: "Action",
                minWidth: 120,
                flex: 0.7,
                sortable: false,
                filterable: false,
                align: "center",
                headerAlign: "center",

                renderCell: (params) => (
                    <div
                        style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() =>
                                this.handleViewInvoice(params.row)
                            }
                        >
                            View PDF
                        </Button>
                    </div>
                )
            }
        ];

        return (
            <div className="sales-card">

                <Card>

                    <CardContent>

                        {/* HEADER */}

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
                                    variant="h4"
                                    fontWeight="bold"
                                    style={{
                                        marginBottom: "6px",
                                        letterSpacing: "0.5px"
                                    }}
                                >
                                    Invoices
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    View and reprint confirmed Sales invoices.
                                    Each invoice opens as its original saved PDF.
                                </Typography>

                            </div>

                            <Button
                                variant="contained"
                                onClick={this.loadInvoices}
                                disabled={this.state.refreshing}
                            >
                                {this.state.refreshing
                                    ? "Refreshing..."
                                    : "Refresh Invoices"}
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

                        {/* INVOICE GRID */}

                        <DataGrid
                            rows={this.state.invoices}
                            columns={columns}
                            getRowId={(row) => row.invoiceId}
                            loading={this.state.loading}
                            autoHeight
                            rowHeight={56}
                            columnHeaderHeight={56}
                            disableRowSelectionOnClick
                            pageSizeOptions={[10, 25, 50]}
                            initialState={{
                                pagination: {
                                    paginationModel: {
                                        pageSize: 10,
                                        page: 0
                                    }
                                }
                            }}
                            sx={{
                                width: "100%",
                                "& .MuiDataGrid-columnHeaderTitle": {
                                    fontWeight: 600,
                                    whiteSpace: "nowrap"
                                },
                                "& .MuiDataGrid-cell": {
                                    display: "flex",
                                    alignItems: "center",
                                    boxSizing: "border-box"
                                },
                                "& .MuiDataGrid-columnHeader": {
                                    display: "flex",
                                    alignItems: "center"
                                },
                                "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": {
                                    outline: "none"
                                }
                            }}
                            localeText={{
                                noRowsLabel: "No confirmed invoices found."
                            }}
                        />

                    </CardContent>

                </Card>

                {/* PDF PREVIEW */}

                <Dialog
                    open={this.state.pdfDialogOpen}
                    onClose={this.handleClosePdf}
                    fullWidth
                    maxWidth="xl"
                >

                    <DialogTitle>
                        Invoice Preview - {
                            this.state.selectedInvoice?.invoiceNumber || ""
                        }
                    </DialogTitle>

                    <DialogContent
                        dividers
                        sx={{
                            p: 0,
                            minHeight: "70vh"
                        }}
                    >

                        {this.state.pdfLoading ? (

                            <Box
                                sx={{
                                    minHeight: "70vh",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexDirection: "column",
                                    gap: 2
                                }}
                            >

                                <CircularProgress />

                                <Typography color="text.secondary">
                                    Loading invoice PDF...
                                </Typography>

                            </Box>

                        ) : this.state.pdfUrl ? (

                            <iframe
                                src={this.state.pdfUrl}
                                title="Invoice PDF Preview"
                                style={{
                                    width: "100%",
                                    height: "75vh",
                                    border: "none",
                                    display: "block"
                                }}
                            />

                        ) : null}

                    </DialogContent>

                    <DialogActions sx={{ p: 2 }}>

                        <Button
                            onClick={this.handleClosePdf}
                            color="inherit"
                        >
                            Close
                        </Button>

                        <Button
                            variant="contained"
                            onClick={this.handleDownloadPdf}
                            disabled={!this.state.pdfUrl}
                        >
                            Download PDF
                        </Button>

                    </DialogActions>

                </Dialog>

            </div>
        );
    }
}

export default InvoicePage;
