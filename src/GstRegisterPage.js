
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
    DialogTitle,
    DialogContent,
    DialogActions,
    Divider,
    Snackbar,
    Stack,
    TextField,
    Typography
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";

import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";


const getCurrentMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
};


const formatCurrency = (value) => {

    if (value === null || value === undefined || value === "") {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};


const formatNumber = (value) => {

    if (value === null || value === undefined || value === "") {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};


class GstRegisterPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            month: getCurrentMonth(),

            rows: [],

            summary: null,

            reconciliation: null,

            reconciliationDialogOpen: false,

            reconciliationSaving: false,

            reconciliationForm: this.createEmptyReconciliationForm(),

            notes: [],

            loading: false,

            exporting: false,

            error: "",

            snackbarOpen: false,

            snackbarMessage: "",

            snackbarSeverity: "success"
        };
    }


    componentDidMount() {

        this.loadRegister();

    }


    // =========================================================
    // MONTH FILTER
    // =========================================================

    handleMonthChange = (event) => {

        this.setState({

            month: event.target.value

        }, this.loadRegister);

    };


    // =========================================================
    // LOAD GST REGISTER
    // =========================================================

    loadRegister = () => {

        const { month } = this.state;

        if (!month) {

            this.showSnackbar(
                "Please select a month.",
                "warning"
            );

            return;
        }

        this.setState({

            loading: true,

            error: ""

        });

        api.get(
            "/gst-register",
            {
                params: {
                    month
                }
            }
        )
            .then((response) => {

                const data = response.data || {};

                this.setState({

                    rows: Array.isArray(data.rows)
                        ? data.rows
                        : [],

                    summary: data.summary || null,

                    reconciliation: data.reconciliation || null,

                    notes: Array.isArray(data.notes)
                        ? data.notes
                        : [],

                    loading: false,

                    error: ""

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to load GST register:",
                    error
                );

                this.setState({

                    loading: false,

                    rows: [],

                    summary: null,

                    reconciliation: null,

                    notes: [],

                    error: this.getErrorMessage(
                        error,
                        "Unable to load the GST register. Check whether the backend endpoint is available."
                    )

                });

            });

    };


    // =========================================================
    // EXPORT TO EXCEL
    // =========================================================

    handleExportExcel = () => {

        const { month } = this.state;

        if (!month) {

            this.showSnackbar(
                "Please select a month before exporting.",
                "warning"
            );

            return;
        }

        this.setState({
            exporting: true
        });

        api.get(
            "/gst-register/export",
            {
                params: {
                    month
                },

                responseType: "blob"
            }
        )
            .then((response) => {

                const blob = new Blob(
                    [response.data],
                    {
                        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    }
                );

                const url = window.URL.createObjectURL(blob);

                const anchor = document.createElement("a");

                anchor.href = url;

                anchor.download =
                    `GST_Register_${month}.xlsx`;

                document.body.appendChild(anchor);

                anchor.click();

                anchor.remove();

                window.URL.revokeObjectURL(url);

                this.setState({
                    exporting: false
                });

                this.showSnackbar(
                    "Excel report downloaded successfully.",
                    "success"
                );

            })
            .catch(async (error) => {

                console.error(
                    "Unable to export GST register:",
                    error
                );

                let message =
                    "Unable to export the Excel report.";

                /*
                 * Axios may return a JSON error body as a Blob
                 * for requests using responseType: blob.
                 */
                if (error.response?.data instanceof Blob) {

                    try {

                        const body =
                            await error.response.data.text();

                        const parsed =
                            JSON.parse(body);

                        message =
                            parsed.message || message;

                    } catch (ignored) {
                        // Keep the fallback message.
                    }

                } else {

                    message = this.getErrorMessage(
                        error,
                        message
                    );

                }

                this.setState({
                    exporting: false
                });

                this.showSnackbar(
                    message,
                    "error"
                );

            });

    };


    // =========================================================
    // ERROR MESSAGE
    // =========================================================

    getErrorMessage = (error, fallback) => {

        const data = error?.response?.data;

        if (
            typeof data === "string" &&
            data.trim()
        ) {

            return data;

        }

        if (data?.message) {

            return data.message;

        }

        if (!error?.response) {

            return "Cannot connect to the TPS backend. Check whether the backend is running.";

        }

        return fallback;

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


    closeSnackbar = () => {

        this.setState({

            snackbarOpen: false

        });

    };


    // =========================================================
    // EMPTY RECONCILIATION FORM
    // =========================================================

    createEmptyReconciliationForm = () => ({

        gstr2bIgst: "",
        gstr2bCgst: "",
        gstr2bSgst: "",
        gstr2bCess: "",

        itcClaimedIgst: "",
        itcClaimedCgst: "",
        itcClaimedSgst: "",
        itcClaimedCess: "",

        itcUtilisedIgst: "",
        itcUtilisedCgst: "",
        itcUtilisedSgst: "",
        itcUtilisedCess: "",

        itcReversedIgst: "",
        itcReversedCgst: "",
        itcReversedSgst: "",
        itcReversedCess: "",

        cashPaidIgst: "",
        cashPaidCgst: "",
        cashPaidSgst: "",
        cashPaidCess: "",

        challanReference: "",

        challanDate: "",

        gstr1FiledDate: "",

        gstr3bFiledDate: "",

        notes: ""

    });


    // =========================================================
    // OPEN RECONCILIATION DIALOG
    // =========================================================

    openReconciliationDialog = () => {

        const current =
            this.state.reconciliation || {};

        const form =
            this.createEmptyReconciliationForm();

        Object.keys(form).forEach((key) => {

            const value = current[key];

            form[key] =
                value === null || value === undefined
                    ? ""
                    : String(value);

        });

        this.setState({

            reconciliationForm: form,

            reconciliationDialogOpen: true

        });

    };


    // =========================================================
    // CLOSE RECONCILIATION DIALOG
    // =========================================================

    closeReconciliationDialog = () => {

        if (this.state.reconciliationSaving) {
            return;
        }

        this.setState({

            reconciliationDialogOpen: false

        });

    };


    // =========================================================
    // RECONCILIATION FIELD CHANGE
    // =========================================================

    handleReconciliationFieldChange = (
        field,
        value
    ) => {

        this.setState((previous) => ({

            reconciliationForm: {

                ...previous.reconciliationForm,

                [field]: value

            }

        }));

    };


    // =========================================================
    // SAVE RETURN / PAYMENT RECONCILIATION
    // =========================================================

    saveReconciliation = () => {

        const {
            month,
            reconciliationForm
        } = this.state;


        const amountFields = [

            "gstr2bIgst",
            "gstr2bCgst",
            "gstr2bSgst",
            "gstr2bCess",

            "itcClaimedIgst",
            "itcClaimedCgst",
            "itcClaimedSgst",
            "itcClaimedCess",

            "itcUtilisedIgst",
            "itcUtilisedCgst",
            "itcUtilisedSgst",
            "itcUtilisedCess",

            "itcReversedIgst",
            "itcReversedCgst",
            "itcReversedSgst",
            "itcReversedCess",

            "cashPaidIgst",
            "cashPaidCgst",
            "cashPaidSgst",
            "cashPaidCess"

        ];


        const payload = {
            ...reconciliationForm
        };


        for (const field of amountFields) {

            const raw =
                reconciliationForm[field];

            const value =
                raw === ""
                    ? 0
                    : Number(raw);

            if (
                !Number.isFinite(value) ||
                value < 0
            ) {

                this.showSnackbar(
                    "GST amounts must be valid non-negative numbers.",
                    "error"
                );

                return;

            }

            payload[field] = value;

        }


        [
            "challanDate",
            "gstr1FiledDate",
            "gstr3bFiledDate"
        ].forEach((field) => {

            payload[field] =
                payload[field] || null;

        });


        this.setState({

            reconciliationSaving: true

        });


        api.post(
            "/gst-register/reconciliation",
            payload,
            {
                params: {
                    month
                }
            }
        )
            .then((response) => {

                const data =
                    response.data || {};

                this.setState({

                    rows: Array.isArray(data.rows)
                        ? data.rows
                        : this.state.rows,

                    summary:
                        data.summary || this.state.summary,

                    reconciliation:
                        data.reconciliation || null,

                    notes: Array.isArray(data.notes)
                        ? data.notes
                        : this.state.notes,

                    reconciliationSaving: false,

                    reconciliationDialogOpen: false

                });

                this.showSnackbar(
                    "GST return and payment reconciliation saved.",
                    "success"
                );

            })
            .catch((error) => {

                console.error(
                    "Unable to save GST reconciliation:",
                    error
                );

                this.setState({

                    reconciliationSaving: false

                });

                this.showSnackbar(

                    this.getErrorMessage(
                        error,
                        "Unable to save GST return reconciliation."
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
        value,
        subtitle,
        Icon,
        emphasis = false
    ) => {

        return (

            <Card
                variant="outlined"
                sx={{

                    height: "100%",

                    borderRadius: 2.5,

                    borderColor: emphasis
                        ? "#C7A24A"
                        : "#E8DEC9",

                    backgroundColor: "#FFFDF8",

                    boxShadow: "0 2px 8px rgba(56,43,22,0.04)"

                }}
            >

                <CardContent
                    sx={{
                        p: 2.2,
                        "&:last-child": {
                            pb: 2.2
                        }
                    }}
                >

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        spacing={1}
                    >

                        <Box
                            sx={{
                                minWidth: 0
                            }}
                        >

                            <Typography
                                variant="body2"
                                sx={{
                                    color: "#806D4B",
                                    fontWeight: 600
                                }}
                            >

                                {title}

                            </Typography>


                            <Typography
                                variant="h5"
                                sx={{

                                    mt: 1,

                                    color: emphasis
                                        ? "#76520D"
                                        : "#382B16",

                                    fontWeight: 750,

                                    fontSize: {
                                        xs: 19,
                                        sm: 22
                                    },

                                    overflowWrap: "anywhere"

                                }}
                            >

                                {value}

                            </Typography>


                            <Typography
                                variant="caption"
                                sx={{

                                    display: "block",

                                    mt: 0.6,

                                    color: "#8B7B5D"

                                }}
                            >

                                {subtitle}

                            </Typography>

                        </Box>


                        <Box
                            sx={{

                                width: 40,

                                height: 40,

                                borderRadius: 2,

                                display: "flex",

                                alignItems: "center",

                                justifyContent: "center",

                                flexShrink: 0,

                                backgroundColor: "#F7EFD9",

                                color: "#987018"

                            }}
                        >

                            <Icon />

                        </Box>

                    </Stack>

                </CardContent>

            </Card>

        );

    };


    // =========================================================
    // RENDER
    // =========================================================

    render() {

        const {

            month,

            rows,

            summary,

            notes,

            loading,

            exporting,

            error,

            snackbarOpen,

            snackbarMessage,

            snackbarSeverity

        } = this.state;


        // =====================================================
        // DATA GRID COLUMNS
        // =====================================================

        const columns = [

            {
                field: "documentType",
                headerName: "Type",
                minWidth: 155,
                flex: 0.9,

                renderCell: (params) => (

                    <Chip
                        size="small"
                        label={
                            params.value === "OUTWARD / SALES"
                                ? "Sales"
                                : "Purchase"
                        }
                        sx={{

                            fontWeight: 700,

                            backgroundColor:
                                params.value === "OUTWARD / SALES"
                                    ? "#EAF2E8"
                                    : "#F8EED9",

                            color:
                                params.value === "OUTWARD / SALES"
                                    ? "#3D6B3D"
                                    : "#805A10"

                        }}
                    />

                )
            },


            {
                field: "invoiceDate",
                headerName: "Invoice Date",
                minWidth: 112,
                flex: 0.7
            },


            {
                field: "invoiceNumber",
                headerName: "Invoice Number",
                minWidth: 150,
                flex: 1
            },


            {
                field: "partyName",
                headerName: "Party Name",
                minWidth: 180,
                flex: 1.2
            },


            {
                field: "gstin",
                headerName: "GSTIN",
                minWidth: 155,
                flex: 0.9
            },


            {
                field: "itemName",
                headerName: "Item / Description",
                minWidth: 180,
                flex: 1.1
            },


            {
                field: "hsn",
                headerName: "HSN",
                minWidth: 95,
                flex: 0.55
            },


            {
                field: "taxableValue",
                headerName: "Taxable Value",
                minWidth: 130,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "gstRate",
                headerName: "GST %",
                minWidth: 85,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => `${formatNumber(value)}%`
            },


            {
                field: "gstAmount",
                headerName: "GST Amount",
                minWidth: 125,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "cgst",
                headerName: "CGST",
                minWidth: 110,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "sgst",
                headerName: "SGST",
                minWidth: 110,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "igst",
                headerName: "IGST",
                minWidth: 110,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "lineInvoiceValue",
                headerName: "Line Amount",
                minWidth: 125,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "invoiceValue",
                headerName: "Invoice Total",
                minWidth: 135,
                align: "right",
                headerAlign: "right",
                valueFormatter: (value) => formatCurrency(value)
            },


            {
                field: "supplyType",
                headerName: "Supply Type",
                minWidth: 150,
                flex: 0.9
            },


            {
                field: "taxBreakupBasis",
                headerName: "Tax Breakup Basis",
                minWidth: 280,
                flex: 1.5
            }

        ];


        return (

            <Box
                sx={{

                    minHeight: "100%",

                    backgroundColor: "#FAF8F2",

                    p: {
                        xs: 2,
                        md: 3
                    },

                    color: "#382B16"

                }}
            >

                {/* ================================================= */}
                {/* PAGE HEADER */}
                {/* ================================================= */}

                <Box
                    sx={{

                        display: "flex",

                        flexDirection: {
                            xs: "column",
                            md: "row"
                        },

                        justifyContent: "space-between",

                        alignItems: {
                            xs: "stretch",
                            md: "center"
                        },

                        gap: 2,

                        mb: 2.5

                    }}
                >

                    <Box>

                        <Typography
                            variant="h4"
                            sx={{
                                fontWeight: 750,
                                color: "#382B16"
                            }}
                        >

                            GST Register

                        </Typography>


                        <Typography
                            variant="body2"
                            sx={{
                                color: "#806D4B",
                                mt: 0.5
                            }}
                        >

                            Monthly inward and outward GST statement for Advantage Industrial Suppliers.

                        </Typography>

                    </Box>


                    <Stack
                        direction={{
                            xs: "column",
                            sm: "row"
                        }}
                        spacing={1.2}
                    >

                        <TextField
                            label="Tax Month"
                            type="month"
                            size="small"
                            value={month}
                            onChange={this.handleMonthChange}
                            InputLabelProps={{
                                shrink: true
                            }}
                            sx={{

                                minWidth: 175,

                                backgroundColor: "#FFFDF8",

                                "& .MuiOutlinedInput-root": {

                                    "& fieldset": {
                                        borderColor: "#D8C9A8"
                                    }

                                }

                            }}
                        />


                        <Button
                            variant="outlined"
                            startIcon={<EditOutlinedIcon />}
                            onClick={this.openReconciliationDialog}
                            disabled={!summary}
                            sx={{

                                textTransform: "none",

                                borderColor: "#B58B2A",

                                color: "#76520D",

                                fontWeight: 700

                            }}
                        >

                            Record Return / Payment

                        </Button>


                        <Button
                            variant="outlined"
                            startIcon={<RefreshOutlinedIcon />}
                            onClick={this.loadRegister}
                            disabled={loading}
                            sx={{

                                textTransform: "none",

                                borderColor: "#B58B2A",

                                color: "#76520D",

                                fontWeight: 700

                            }}
                        >

                            Refresh

                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                exporting
                                    ? <CircularProgress size={17} color="inherit" />
                                    : <FileDownloadOutlinedIcon />
                            }
                            onClick={this.handleExportExcel}
                            disabled={exporting || loading}
                            sx={{

                                textTransform: "none",

                                backgroundColor: "#8A6414",

                                color: "#FFFFFF",

                                fontWeight: 700,

                                boxShadow: "none",

                                "&:hover": {

                                    backgroundColor: "#6F4F0E",

                                    boxShadow: "none"

                                }

                            }}
                        >

                            {exporting
                                ? "Exporting..."
                                : "Export to Excel"}

                        </Button>

                    </Stack>

                </Box>


                {/* ================================================= */}
                {/* ERROR */}
                {/* ================================================= */}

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


                {/* ================================================= */}
                {/* INITIAL LOADING */}
                {/* ================================================= */}

                {loading && !summary && (

                    <Box
                        sx={{

                            display: "flex",

                            justifyContent: "center",

                            py: 8

                        }}
                    >

                        <CircularProgress
                            sx={{
                                color: "#987018"
                            }}
                        />

                    </Box>

                )}


                {/* ================================================= */}
                {/* REGISTER CONTENT */}
                {/* ================================================= */}

                {!loading && summary && (

                    <>

                        {/* SUMMARY CARDS */}

                        <Box
                            sx={{

                                display: "grid",

                                gridTemplateColumns: {

                                    xs: "1fr",

                                    sm: "repeat(2, minmax(0, 1fr))",

                                    lg: "repeat(3, minmax(0, 1fr))"

                                },

                                gap: 1.8,

                                mb: 2.5

                            }}
                        >

                            {this.renderSummaryCard(

                                "Output GST on Sales",

                                formatCurrency(summary.outputGst),

                                `${summary.salesInvoiceCount || 0} confirmed sales invoices`,

                                TrendingUpOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "Input GST on Purchases",

                                formatCurrency(summary.inputGstBooked),

                                `${summary.purchaseInvoiceCount || 0} received supplier invoices · verify ITC eligibility`,

                                ShoppingCartOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "Net GST Before Adjustments",

                                formatCurrency(summary.netGstBeforeAdjustments),

                                "Output GST less input GST booked; not final tax payable",

                                AccountBalanceOutlinedIcon,

                                true

                            )}


                            {this.renderSummaryCard(

                                "Sales Taxable Value",

                                formatCurrency(summary.salesTaxableValue),

                                `Invoice value ${formatCurrency(summary.salesInvoiceValue)}`,

                                ReceiptLongOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "Purchase Taxable Value",

                                formatCurrency(summary.purchaseTaxableValue),

                                `Supplier invoice value ${formatCurrency(summary.purchaseInvoiceValue)}`,

                                ShoppingCartOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "GSTR-2B Eligible ITC",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.gstr2bItcAvailable)
                                    : "Not recorded",

                                "Credit reflected in GSTR-2B; enter from portal statement",

                                RequestQuoteOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "ITC Claimed in GSTR-3B",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.itcClaimedInGstr3b)
                                    : "Not recorded",

                                "Actual ITC reported in the filed return",

                                ReceiptLongOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "ITC Utilised",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.itcUtilised)
                                    : "Not recorded",

                                "Credit ledger used to discharge GST liability",

                                AccountBalanceOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "Total Tax Discharged",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.totalTaxDischarged)
                                    : "Not recorded",

                                "Cash paid plus ITC utilised; based on entered return records",

                                RequestQuoteOutlinedIcon,

                                true

                            )}


                            {this.renderSummaryCard(

                                "ITC Reversed",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.itcReversedInGstr3b)
                                    : "Not recorded",

                                "Reversals / ineligible ITC reported in GSTR-3B",

                                ShoppingCartOutlinedIcon

                            )}


                            {this.renderSummaryCard(

                                "GST Paid through Cash",

                                this.state.reconciliation
                                    ? formatCurrency(this.state.reconciliation.gstPaidToGovernment)
                                    : "Not recorded",

                                "Cash ledger / challan amount entered for this month",

                                AccountBalanceOutlinedIcon

                            )}

                        </Box>


                        {/* ================================================= */}
                        {/* GST COMPONENT SUMMARY */}
                        {/* ================================================= */}

                        <Card
                            variant="outlined"
                            sx={{

                                borderColor: "#E8DEC9",

                                borderRadius: 2.5,

                                backgroundColor: "#FFFDF8",

                                mb: 2.5

                            }}
                        >

                            <CardContent>

                                <Typography
                                    variant="h6"
                                    sx={{

                                        color: "#382B16",

                                        fontWeight: 750,

                                        mb: 1.5

                                    }}
                                >

                                    GST Component Summary

                                </Typography>


                                <Box
                                    sx={{
                                        overflowX: "auto"
                                    }}
                                >

                                    <Box
                                        sx={{

                                            display: "grid",

                                            gridTemplateColumns: "minmax(125px, 1fr) repeat(3, minmax(130px, 1fr))",

                                            minWidth: 560,

                                            border: "1px solid #E8DEC9",

                                            borderRadius: 1.5,

                                            overflow: "hidden"

                                        }}
                                    >

                                        {[

                                            [
                                                "",
                                                "CGST",
                                                "SGST",
                                                "IGST"
                                            ],

                                            [
                                                "Output GST",
                                                summary.outputCgst,
                                                summary.outputSgst,
                                                summary.outputIgst
                                            ],

                                            [
                                                "Input GST booked",
                                                summary.inputCgst,
                                                summary.inputSgst,
                                                summary.inputIgst
                                            ],

                                            [
                                                "GSTR-2B ITC",
                                                this.state.reconciliation?.gstr2bCgst,
                                                this.state.reconciliation?.gstr2bSgst,
                                                this.state.reconciliation?.gstr2bIgst
                                            ],

                                            [
                                                "ITC utilised",
                                                this.state.reconciliation?.itcUtilisedCgst,
                                                this.state.reconciliation?.itcUtilisedSgst,
                                                this.state.reconciliation?.itcUtilisedIgst
                                            ],

                                            [
                                                "GST paid in cash",
                                                this.state.reconciliation?.cashPaidCgst,
                                                this.state.reconciliation?.cashPaidSgst,
                                                this.state.reconciliation?.cashPaidIgst
                                            ]

                                        ].map((line, rowIndex) =>

                                            line.map((value, columnIndex) => (

                                                <Box
                                                    key={`${rowIndex}-${columnIndex}`}
                                                    sx={{

                                                        p: 1.25,

                                                        backgroundColor:
                                                            rowIndex === 0
                                                                ? "#F5EBD2"
                                                                : (
                                                                    rowIndex === 1
                                                                        ? "#FFFDF8"
                                                                        : "#FCF8EF"
                                                                ),

                                                        borderRight:
                                                            columnIndex < 3
                                                                ? "1px solid #E8DEC9"
                                                                : "none",

                                                        borderBottom:
                                                            rowIndex < 5
                                                                ? "1px solid #E8DEC9"
                                                                : "none",

                                                        fontWeight:
                                                            rowIndex === 0 ||
                                                            columnIndex === 0
                                                                ? 750
                                                                : 600,

                                                        color: "#4B391A"

                                                    }}
                                                >

                                                    {
                                                        rowIndex === 0 ||
                                                        columnIndex === 0
                                                            ? value
                                                            : formatCurrency(value)
                                                    }

                                                </Box>

                                            ))

                                        )}

                                    </Box>

                                </Box>

                            </CardContent>

                        </Card>


                        {/* ================================================= */}
                        {/* MONTHLY RETURN / PAYMENT RECONCILIATION */}
                        {/* ================================================= */}

                        <Card
                            variant="outlined"
                            sx={{

                                borderColor: "#E8DEC9",

                                borderRadius: 2.5,

                                backgroundColor: "#FFFDF8",

                                mb: 2.5

                            }}
                        >

                            <CardContent>

                                <Stack
                                    direction={{
                                        xs: "column",
                                        sm: "row"
                                    }}
                                    justifyContent="space-between"
                                    alignItems={{
                                        xs: "flex-start",
                                        sm: "center"
                                    }}
                                    spacing={1}
                                >

                                    <Box>

                                        <Typography
                                            variant="h6"
                                            sx={{

                                                color: "#382B16",

                                                fontWeight: 750

                                            }}
                                        >

                                            GST Return & Payment Reconciliation

                                        </Typography>


                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: "#806D4B"
                                            }}
                                        >

                                            Figures entered from GSTR-2B, filed GSTR-3B and challan / cash-ledger records.

                                        </Typography>

                                    </Box>


                                    <Chip
                                        size="small"
                                        label={
                                            this.state.reconciliation
                                                ? "Reconciliation recorded"
                                                : "Not recorded"
                                        }
                                        color={
                                            this.state.reconciliation
                                                ? "success"
                                                : "warning"
                                        }
                                        variant="outlined"
                                    />

                                </Stack>


                                {this.state.reconciliation ? (

                                    <Box
                                        sx={{

                                            display: "grid",

                                            gridTemplateColumns: {

                                                xs: "1fr",

                                                md: "repeat(3, minmax(0, 1fr))"

                                            },

                                            gap: 1.5,

                                            mt: 2

                                        }}
                                    >

                                        <Box
                                            sx={{

                                                p: 1.5,

                                                border: "1px solid #E8DEC9",

                                                borderRadius: 1.5

                                            }}
                                        >

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >

                                                GSTR-1 filed

                                            </Typography>


                                            <Typography fontWeight={700}>

                                                {
                                                    this.state.reconciliation.gstr1FiledDate ||
                                                    "Date not entered"
                                                }

                                            </Typography>

                                        </Box>


                                        <Box
                                            sx={{

                                                p: 1.5,

                                                border: "1px solid #E8DEC9",

                                                borderRadius: 1.5

                                            }}
                                        >

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >

                                                GSTR-3B filed

                                            </Typography>


                                            <Typography fontWeight={700}>

                                                {
                                                    this.state.reconciliation.gstr3bFiledDate ||
                                                    "Date not entered"
                                                }

                                            </Typography>

                                        </Box>


                                        <Box
                                            sx={{

                                                p: 1.5,

                                                border: "1px solid #E8DEC9",

                                                borderRadius: 1.5

                                            }}
                                        >

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >

                                                Challan reference / date

                                            </Typography>


                                            <Typography fontWeight={700}>

                                                {
                                                    this.state.reconciliation.challanReference ||
                                                    "Not entered"
                                                }

                                                {
                                                    this.state.reconciliation.challanDate
                                                        ? ` · ${this.state.reconciliation.challanDate}`
                                                        : ""
                                                }

                                            </Typography>

                                        </Box>

                                    </Box>

                                ) : (

                                    <Alert
                                        severity="info"
                                        sx={{
                                            mt: 1.5
                                        }}
                                    >

                                        Enter the portal and challan figures using “Record Return / Payment”. The application does not infer actual credit or tax payment from purchase invoices.

                                    </Alert>

                                )}

                            </CardContent>

                        </Card>


                        {/* ================================================= */}
                        {/* DOCUMENT DETAIL GRID */}
                        {/* ================================================= */}

                        <Card
                            variant="outlined"
                            sx={{

                                borderColor: "#E8DEC9",

                                borderRadius: 2.5,

                                backgroundColor: "#FFFDF8",

                                overflow: "hidden"

                            }}
                        >

                            <CardContent
                                sx={{
                                    pb: 1.5
                                }}
                            >

                                <Stack
                                    direction={{
                                        xs: "column",
                                        sm: "row"
                                    }}
                                    justifyContent="space-between"
                                    alignItems={{
                                        xs: "flex-start",
                                        sm: "center"
                                    }}
                                    spacing={1}
                                >

                                    <Box>

                                        <Typography
                                            variant="h6"
                                            sx={{

                                                fontWeight: 750,

                                                color: "#382B16"

                                            }}
                                        >

                                            Invoice-wise GST Details

                                        </Typography>


                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: "#806D4B"
                                            }}
                                        >

                                            Each row represents an invoice line. Invoice total repeats for each line of the same document.

                                        </Typography>

                                    </Box>


                                    <Chip
                                        size="small"
                                        label={`${rows.length} line records`}
                                        sx={{

                                            backgroundColor: "#F5EBD2",

                                            color: "#76520D",

                                            fontWeight: 700

                                        }}
                                    />

                                </Stack>

                            </CardContent>


                            <Box
                                sx={{

                                    width: "100%",

                                    overflowX: "auto",

                                    px: 1.5,

                                    pb: 1.5

                                }}
                            >

                                <Box
                                    sx={{
                                        minWidth: 1450
                                    }}
                                >

                                    <DataGrid
                                        rows={rows}
                                        columns={columns}
                                        getRowId={(row) => row.rowId}
                                        loading={loading}
                                        autoHeight
                                        pageSizeOptions={[10, 25, 50, 100]}
                                        initialState={{

                                            pagination: {

                                                paginationModel: {

                                                    page: 0,

                                                    pageSize: 10

                                                }

                                            }

                                        }}
                                        disableRowSelectionOnClick
                                        sx={{

                                            border: "1px solid #E8DEC9",

                                            borderRadius: 1.5,

                                            backgroundColor: "#FFFFFF",

                                            color: "#382B16",

                                            "& .MuiDataGrid-columnHeaders": {

                                                backgroundColor: "#F5EBD2",

                                                color: "#5D4517",

                                                fontWeight: 750

                                            },

                                            "& .MuiDataGrid-columnHeaderTitle": {

                                                fontWeight: 750

                                            },

                                            "& .MuiDataGrid-cell": {

                                                borderColor: "#F0E8D8"

                                            },

                                            "& .MuiDataGrid-row:hover": {

                                                backgroundColor: "#FCF8EF"

                                            },

                                            "& .MuiDataGrid-footerContainer": {

                                                borderColor: "#E8DEC9"

                                            }

                                        }}
                                        localeText={{

                                            noRowsLabel: "No GST invoices were found for this month."

                                        }}
                                    />

                                </Box>

                            </Box>

                        </Card>


                        {/* ================================================= */}
                        {/* IMPORTANT RECONCILIATION NOTES */}
                        {/* ================================================= */}

                        <Alert
                            severity="info"
                            sx={{

                                mt: 2.5,

                                borderRadius: 2

                            }}
                        >

                            <Typography
                                variant="body2"
                                sx={{

                                    fontWeight: 700,

                                    mb: 0.5

                                }}
                            >

                                Before using this register for GST return filing

                            </Typography>


                            {notes.map((note, index) => (

                                <Typography
                                    key={index}
                                    variant="body2"
                                    sx={{

                                        mb:
                                            index === notes.length - 1
                                                ? 0
                                                : 0.35

                                    }}
                                >

                                    • {note}

                                </Typography>

                            ))}

                        </Alert>

                    </>

                )}


                {/* ================================================= */}
                {/* RECONCILIATION DIALOG */}
                {/* ================================================= */}

                <Dialog
                    open={this.state.reconciliationDialogOpen}
                    onClose={this.closeReconciliationDialog}
                    fullWidth
                    maxWidth="md"
                >

                    <DialogTitle
                        sx={{

                            color: "#382B16",

                            fontWeight: 750

                        }}
                    >

                        GST Return & Payment Reconciliation — {month}

                    </DialogTitle>


                    <DialogContent dividers>

                        <Alert
                            severity="info"
                            sx={{
                                mb: 2
                            }}
                        >

                            Enter figures from the GST Portal / challan records. Do not enter supplier invoice GST as GSTR-2B credit unless it is reflected and verified there.

                        </Alert>


                        {[

                            {

                                title: "GSTR-2B Eligible ITC",

                                fields: [

                                    ["gstr2bIgst", "IGST"],

                                    ["gstr2bCgst", "CGST"],

                                    ["gstr2bSgst", "SGST"],

                                    ["gstr2bCess", "Cess"]

                                ]

                            },


                            {

                                title: "ITC Actually Claimed in GSTR-3B",

                                fields: [

                                    ["itcClaimedIgst", "IGST"],

                                    ["itcClaimedCgst", "CGST"],

                                    ["itcClaimedSgst", "SGST"],

                                    ["itcClaimedCess", "Cess"]

                                ]

                            },


                            {

                                title: "ITC Utilised to Discharge GST Liability",

                                fields: [

                                    ["itcUtilisedIgst", "IGST"],

                                    ["itcUtilisedCgst", "CGST"],

                                    ["itcUtilisedSgst", "SGST"],

                                    ["itcUtilisedCess", "Cess"]

                                ]

                            },


                            {

                                title: "ITC Reversed / Ineligible in GSTR-3B",

                                fields: [

                                    ["itcReversedIgst", "IGST"],

                                    ["itcReversedCgst", "CGST"],

                                    ["itcReversedSgst", "SGST"],

                                    ["itcReversedCess", "Cess"]

                                ]

                            },


                            {

                                title: "GST Paid through Cash",

                                fields: [

                                    ["cashPaidIgst", "IGST"],

                                    ["cashPaidCgst", "CGST"],

                                    ["cashPaidSgst", "SGST"],

                                    ["cashPaidCess", "Cess"]

                                ]

                            }

                        ].map((section) => (

                            <Box
                                key={section.title}
                                sx={{
                                    mb: 2.3
                                }}
                            >

                                <Typography
                                    variant="subtitle1"
                                    sx={{

                                        color: "#76520D",

                                        fontWeight: 750,

                                        mb: 1

                                    }}
                                >

                                    {section.title}

                                </Typography>


                                <Box
                                    sx={{

                                        display: "grid",

                                        gridTemplateColumns: {

                                            xs: "1fr",

                                            sm: "repeat(4, minmax(0, 1fr))"

                                        },

                                        gap: 1.3

                                    }}
                                >

                                    {section.fields.map(([field, label]) => (

                                        <TextField
                                            key={field}
                                            size="small"
                                            type="number"
                                            label={`${label} (₹)`}
                                            value={this.state.reconciliationForm[field]}
                                            onChange={(event) =>
                                                this.handleReconciliationFieldChange(
                                                    field,
                                                    event.target.value
                                                )
                                            }
                                            inputProps={{
                                                min: 0,
                                                step: "0.01"
                                            }}
                                        />

                                    ))}

                                </Box>

                            </Box>

                        ))}


                        <Divider
                            sx={{
                                my: 2
                            }}
                        />


                        <Typography
                            variant="subtitle1"
                            sx={{

                                color: "#76520D",

                                fontWeight: 750,

                                mb: 1

                            }}
                        >

                            Filing & Challan Details

                        </Typography>


                        <Box
                            sx={{

                                display: "grid",

                                gridTemplateColumns: {

                                    xs: "1fr",

                                    sm: "repeat(2, minmax(0, 1fr))"

                                },

                                gap: 1.3

                            }}
                        >

                            <TextField
                                size="small"
                                label="Challan / CIN Reference"
                                value={this.state.reconciliationForm.challanReference}
                                onChange={(event) =>
                                    this.handleReconciliationFieldChange(
                                        "challanReference",
                                        event.target.value
                                    )
                                }
                            />


                            <TextField
                                size="small"
                                type="date"
                                label="Challan Date"
                                InputLabelProps={{
                                    shrink: true
                                }}
                                value={this.state.reconciliationForm.challanDate}
                                onChange={(event) =>
                                    this.handleReconciliationFieldChange(
                                        "challanDate",
                                        event.target.value
                                    )
                                }
                            />


                            <TextField
                                size="small"
                                type="date"
                                label="GSTR-1 Filed Date"
                                InputLabelProps={{
                                    shrink: true
                                }}
                                value={this.state.reconciliationForm.gstr1FiledDate}
                                onChange={(event) =>
                                    this.handleReconciliationFieldChange(
                                        "gstr1FiledDate",
                                        event.target.value
                                    )
                                }
                            />


                            <TextField
                                size="small"
                                type="date"
                                label="GSTR-3B Filed Date"
                                InputLabelProps={{
                                    shrink: true
                                }}
                                value={this.state.reconciliationForm.gstr3bFiledDate}
                                onChange={(event) =>
                                    this.handleReconciliationFieldChange(
                                        "gstr3bFiledDate",
                                        event.target.value
                                    )
                                }
                            />


                            <TextField
                                size="small"
                                multiline
                                minRows={2}
                                label="Reconciliation Notes"
                                value={this.state.reconciliationForm.notes}
                                onChange={(event) =>
                                    this.handleReconciliationFieldChange(
                                        "notes",
                                        event.target.value
                                    )
                                }
                                sx={{

                                    gridColumn: {
                                        xs: "auto",
                                        sm: "1 / -1"
                                    }

                                }}
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            p: 2
                        }}
                    >

                        <Button
                            onClick={this.closeReconciliationDialog}
                            disabled={this.state.reconciliationSaving}
                            sx={{
                                textTransform: "none"
                            }}
                        >

                            Cancel

                        </Button>


                        <Button
                            variant="contained"
                            onClick={this.saveReconciliation}
                            disabled={this.state.reconciliationSaving}
                            sx={{

                                textTransform: "none",

                                backgroundColor: "#8A6414",

                                "&:hover": {
                                    backgroundColor: "#6F4F0E"
                                }

                            }}
                        >

                            {
                                this.state.reconciliationSaving
                                    ? <CircularProgress size={18} color="inherit" />
                                    : "Save Reconciliation"
                            }

                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ================================================= */}
                {/* SNACKBAR */}
                {/* ================================================= */}

                <Snackbar
                    open={snackbarOpen}
                    autoHideDuration={3500}
                    onClose={this.closeSnackbar}
                    anchorOrigin={{

                        vertical: "bottom",

                        horizontal: "right"

                    }}
                >

                    <Alert
                        onClose={this.closeSnackbar}
                        severity={snackbarSeverity}
                        variant="filled"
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

export default GstRegisterPage;
