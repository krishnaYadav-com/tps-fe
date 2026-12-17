
import React from "react";

import {
    Button,
    TextField,
    MenuItem,
    Card,
    CardContent,
    Typography,
    Divider,
    Snackbar,
    Alert
} from "@mui/material";

import ReferenceDataService from "./ReferenceDataService";


const FALLBACK_OPTIONS = {
    paymentTerms: [
        "Advance",
        "Against Delivery",
        "30 Days",
        "45 Days"
    ],
    deliveryMode: [
        "Door Delivery",
        "Through Transport"
    ],
    deliveryPaymentTerms: [
        "To Pay",
        "Paid"
    ],
    poDetails: [
        "PO Date",
        "Verbal"
    ]
};


class PurchaseTransactionPage extends React.Component {

    constructor(props) {
        super(props);

        const purchaseData = props.purchaseData || {};

        this.state = {
            transactionDate:
                purchaseData.transactionDate || this.getTodayDate(),

            paymentTerms:
                purchaseData.paymentTerms || "",

            paymentDueDate:
                purchaseData.paymentDueDate || null,

            deliveryMode:
                purchaseData.deliveryMode || "",

            deliveryPaymentTerms:
                purchaseData.deliveryPaymentTerms || "",

            poDetails:
                purchaseData.poDetails || "",

            poNumber:
                purchaseData.poNumber || "",

            poDate:
                purchaseData.poDate || "",

            paymentTermsOptions: [],
            deliveryModeOptions: [],
            deliveryPaymentTermsOptions: [],
            poDetailsOptions: [],

            referenceLoading: true,
            referenceError: "",

            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "error"
        };
    }


    componentDidMount() {
        this.loadReferenceData();
    }


    // ============================================================
    // DATE HELPERS
    // ============================================================

    getTodayDate = () => {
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


    addDays = (dateString, days) => {
        if (!dateString) {
            return null;
        }

        const parts = dateString.split("-");

        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
        );

        date.setDate(date.getDate() + days);

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };


    // ============================================================
    // REFERENCE DATA NORMALIZATION
    // ============================================================

    normalizeKey = (value) => {
        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    };


    getReferenceSources = (response) => {

        const sources = [];

        const addSource = (value) => {

            if (
                value &&
                typeof value === "object" &&
                !Array.isArray(value) &&
                !sources.includes(value)
            ) {
                sources.push(value);
            }
        };

        addSource(response);
        addSource(response?.data);
        addSource(response?.references);
        addSource(response?.referenceData);
        addSource(response?.result);
        addSource(response?.payload);

        addSource(response?.data?.references);
        addSource(response?.data?.referenceData);
        addSource(response?.data?.result);
        addSource(response?.data?.payload);

        return sources;
    };


    findReferenceList = (response, possibleNames) => {

        const wantedNames = possibleNames.map(
            (name) => this.normalizeKey(name)
        );

        const sources = this.getReferenceSources(response);

        for (const source of sources) {

            const entry = Object.entries(source).find(
                ([key, value]) => {

                    return (
                        wantedNames.includes(
                            this.normalizeKey(key)
                        ) &&
                        value !== null &&
                        value !== undefined
                    );
                }
            );

            if (entry) {
                return entry[1];
            }
        }

        return [];
    };


    normalizeOption = (option) => {

        if (
            typeof option === "string" ||
            typeof option === "number"
        ) {
            return String(option).trim();
        }

        if (!option || typeof option !== "object") {
            return "";
        }

        const possibleLabels = [
            "referenceValue",
            "refValue",
            "referenceName",
            "value",
            "label",
            "name",
            "description",
            "termValue",
            "termName",
            "deliveryMode",
            "poDetails",
            "optionValue"
        ];

        const normalizedLabels = possibleLabels.map(
            (name) => this.normalizeKey(name)
        );

        const entry = Object.entries(option).find(
            ([key, value]) => {

                return (
                    normalizedLabels.includes(
                        this.normalizeKey(key)
                    ) &&
                    value !== null &&
                    value !== undefined &&
                    String(value).trim() !== ""
                );
            }
        );

        return entry
            ? String(entry[1]).trim()
            : "";
    };


    normalizeOptions = (rawOptions) => {

        if (Array.isArray(rawOptions)) {

            return rawOptions
                .map((option) => this.normalizeOption(option))
                .filter(Boolean);

        }

        if (!rawOptions || typeof rawOptions !== "object") {
            return [];
        }

        if (Array.isArray(rawOptions.content)) {
            return this.normalizeOptions(rawOptions.content);
        }

        if (Array.isArray(rawOptions.items)) {
            return this.normalizeOptions(rawOptions.items);
        }

        if (Array.isArray(rawOptions.values)) {
            return this.normalizeOptions(rawOptions.values);
        }

        if (Array.isArray(rawOptions.data)) {
            return this.normalizeOptions(rawOptions.data);
        }

        // Support reference responses returned as key/value objects.
        return Object.values(rawOptions)
            .map((option) => this.normalizeOption(option))
            .filter(Boolean);
    };


    // ============================================================
    // LOAD REFERENCE DATA
    // ============================================================

    loadReferenceData = () => {

        this.setState({
            referenceLoading: true,
            referenceError: ""
        });

        ReferenceDataService.getReferenceData()

            .then((response) => {

                console.log(
                    "Purchase Reference Data:",
                    response
                );

                const paymentTermsOptions =
                    this.normalizeOptions(
                        this.findReferenceList(
                            response,
                            [
                                "PAYMENT_TERMS",
                                "paymentTerms",
                                "paymentTerm",
                                "paymentTermsList"
                            ]
                        )
                    );

                const deliveryModeOptions =
                    this.normalizeOptions(
                        this.findReferenceList(
                            response,
                            [
                                "DELIEVERY_MODE",
                                "DELIVERY_MODE",
                                "deliveryMode",
                                "deliveryModes",
                                "delieveryMode"
                            ]
                        )
                    );

                const deliveryPaymentTermsOptions =
                    this.normalizeOptions(
                        this.findReferenceList(
                            response,
                            [
                                "DELIVERY_PAYMENT_TERMS",
                                "deliveryPaymentTerms",
                                "deliveryPaymentTerm"
                            ]
                        )
                    );

                const poDetailsOptions =
                    this.normalizeOptions(
                        this.findReferenceList(
                            response,
                            [
                                "PO_DETAILS",
                                "poDetails",
                                "poDetail",
                                "poDetailsList"
                            ]
                        )
                    );


                /*
                 * Use known project values as a fallback if the
                 * API returns an empty list. The backend response
                 * remains the preferred source of dropdown values.
                 */

                const finalPaymentTerms =
                    paymentTermsOptions.length > 0
                        ? paymentTermsOptions
                        : FALLBACK_OPTIONS.paymentTerms;

                const finalDeliveryModes =
                    deliveryModeOptions.length > 0
                        ? deliveryModeOptions
                        : FALLBACK_OPTIONS.deliveryMode;

                const finalDeliveryPaymentTerms =
                    deliveryPaymentTermsOptions.length > 0
                        ? deliveryPaymentTermsOptions
                        : FALLBACK_OPTIONS.deliveryPaymentTerms;

                const finalPODetails =
                    poDetailsOptions.length > 0
                        ? poDetailsOptions
                        : FALLBACK_OPTIONS.poDetails;


                const hasFallback =
                    paymentTermsOptions.length === 0 ||
                    deliveryModeOptions.length === 0 ||
                    deliveryPaymentTermsOptions.length === 0 ||
                    poDetailsOptions.length === 0;


                this.setState({
                    paymentTermsOptions: finalPaymentTerms,
                    deliveryModeOptions: finalDeliveryModes,
                    deliveryPaymentTermsOptions: finalDeliveryPaymentTerms,
                    poDetailsOptions: finalPODetails,

                    referenceLoading: false,

                    referenceError: hasFallback
                        ? "Some dropdown values are using fallback options because the reference API returned an empty list."
                        : ""
                });

            })

            .catch((error) => {

                console.error(
                    "Purchase Reference API Error:",
                    error
                );

                let message =
                    "Unable to load reference data.";

                if (error.response?.status === 401) {
                    message =
                        "Your session has expired. Please log in again.";
                } else if (error.response?.status === 403) {
                    message =
                        "You do not have permission to load reference data.";
                } else if (error.response?.data?.message) {
                    message = error.response.data.message;
                }

                /*
                 * Keep the transaction form usable with the
                 * known project dropdown values if the request fails.
                 */

                this.setState({
                    paymentTermsOptions: FALLBACK_OPTIONS.paymentTerms,
                    deliveryModeOptions: FALLBACK_OPTIONS.deliveryMode,
                    deliveryPaymentTermsOptions:
                        FALLBACK_OPTIONS.deliveryPaymentTerms,
                    poDetailsOptions: FALLBACK_OPTIONS.poDetails,

                    referenceLoading: false,
                    referenceError: message
                });

            });
    };


    // ============================================================
    // SNACKBAR
    // ============================================================

    showSnackbar = (message, severity = "error") => {

        this.setState({
            snackbarOpen: true,
            snackbarMessage: message,
            snackbarSeverity: severity
        });

    };


    closeSnackbar = (event, reason) => {

        if (reason === "clickaway") {
            return;
        }

        this.setState({
            snackbarOpen: false
        });

    };


    // ============================================================
    // PAYMENT DUE DATE
    // ============================================================

    calculateDueDate = (
        paymentTerms,
        transactionDate = this.state.transactionDate
    ) => {

        if (!transactionDate) {
            return null;
        }

        const normalizedTerms =
            String(paymentTerms || "")
                .trim()
                .toLowerCase();

        switch (normalizedTerms) {

            case "advance":
                return null;

            case "against delivery":
                return transactionDate;

            case "30 days":
                return this.addDays(transactionDate, 30);

            case "45 days":
                return this.addDays(transactionDate, 45);

            default:
                return null;
        }

    };


    handlePaymentTermsChange = (event) => {

        const paymentTerms = event.target.value;

        const paymentDueDate = this.calculateDueDate(
            paymentTerms
        );

        this.setState({
            paymentTerms,
            paymentDueDate
        });

    };


    // ============================================================
    // FIELD CHANGE HANDLERS
    // ============================================================

    handlePODetailsChange = (event) => {

        const poDetails = event.target.value;

        this.setState({

            poDetails,

            poNumber:
                poDetails === "Verbal"
                    ? ""
                    : this.state.poNumber,

            poDate:
                poDetails === "Verbal"
                    ? ""
                    : this.state.poDate

        });

    };


    // ============================================================
    // NEXT
    // ============================================================

    handleNext = () => {

        const {
            transactionDate,
            paymentTerms,
            deliveryMode,
            deliveryPaymentTerms,
            poDetails,
            poNumber,
            poDate
        } = this.state;


        if (!transactionDate) {
            this.showSnackbar("Transaction Date is missing.");
            return;
        }

        if (!paymentTerms) {
            this.showSnackbar("Please select Payment Terms.");
            return;
        }

        if (!deliveryMode) {
            this.showSnackbar("Please select Delivery Mode.");
            return;
        }

        if (!deliveryPaymentTerms) {
            this.showSnackbar("Please select Delivery Payment Terms.");
            return;
        }

        if (!poDetails) {
            this.showSnackbar("Please select PO Details.");
            return;
        }

        if (poDetails === "PO Date") {

            if (!poNumber.trim()) {
                this.showSnackbar("Please enter PO Number.");
                return;
            }

            if (!poDate) {
                this.showSnackbar("Please select PO Date.");
                return;
            }

            if (poDate > transactionDate) {
                this.showSnackbar(
                    "PO Date cannot be after Transaction Date."
                );
                return;
            }

        }


        const apiData = {

            paymentTerms,

            deliveryMode,

            deliveryPaymentTerms,

            poDetails,

            poNumber:
                poDetails === "PO Date"
                    ? poNumber.trim()
                    : "",

            poDate:
                poDetails === "PO Date"
                    ? poDate
                    : ""

        };


        const localData = {

            paymentTerms,

            paymentDueDate: this.calculateDueDate(
                paymentTerms,
                transactionDate
            ),

            deliveryMode,

            deliveryPaymentTerms,

            poDetails,

            poNumber:
                poDetails === "PO Date"
                    ? poNumber.trim()
                    : "",

            poDate:
                poDetails === "PO Date"
                    ? poDate
                    : ""

        };


        this.props.saveStepAndNext(
            apiData,
            localData
        );

    };


    // ============================================================
    // DROPDOWN OPTIONS
    // ============================================================

    renderOptions = (options, placeholder) => {

        return [

            <MenuItem
                key="empty-option"
                value=""
            >
                <em>{placeholder}</em>
            </MenuItem>,

            ...options.map((option) => (

                <MenuItem
                    key={option}
                    value={option}
                >
                    {option}
                </MenuItem>

            ))

        ];

    };


    // ============================================================
    // RENDER
    // ============================================================

    render() {

        const isPODateSelected =
            this.state.poDetails === "PO Date";


        return (

            <div className="sales-card">

                <Typography
                    variant="h5"
                    style={{
                        fontWeight: 600,
                        color: "#1e293b"
                    }}
                >
                    Transaction Details
                </Typography>


                <Typography
                    variant="body2"
                    style={{
                        color: "#64748b",
                        marginTop: "5px",
                        marginBottom: "25px"
                    }}
                >
                    Enter the basic information for this purchase transaction.
                </Typography>


                {this.state.referenceLoading && (

                    <Alert
                        severity="info"
                        sx={{ marginBottom: "15px" }}
                    >
                        Loading transaction dropdown options...
                    </Alert>

                )}


                {this.state.referenceError && (

                    <Alert
                        severity="warning"
                        sx={{ marginBottom: "15px" }}
                    >
                        {this.state.referenceError}
                    </Alert>

                )}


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
                            Transaction Information
                        </Typography>


                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "25px"
                            }}
                        />


                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: "20px"
                            }}
                        >

                            <TextField
                                label="Transaction Date"
                                type="date"
                                value={this.state.transactionDate}
                                InputLabelProps={{ shrink: true }}
                                disabled
                                fullWidth
                            />


                            <TextField
                                select
                                label="Payment Terms"
                                value={this.state.paymentTerms}
                                onChange={this.handlePaymentTermsChange}
                                disabled={this.state.referenceLoading}
                                fullWidth
                            >
                                {this.renderOptions(
                                    this.state.paymentTermsOptions,
                                    "Select Payment Terms"
                                )}
                            </TextField>


                            <TextField
                                label="Payment Due Date"
                                type="date"
                                value={this.state.paymentDueDate || ""}
                                InputLabelProps={{ shrink: true }}
                                disabled
                                fullWidth
                            />


                            <TextField
                                select
                                label="Delivery Mode"
                                value={this.state.deliveryMode}
                                onChange={(event) => {
                                    this.setState({
                                        deliveryMode: event.target.value
                                    });
                                }}
                                disabled={this.state.referenceLoading}
                                fullWidth
                            >
                                {this.renderOptions(
                                    this.state.deliveryModeOptions,
                                    "Select Delivery Mode"
                                )}
                            </TextField>


                            <TextField
                                select
                                label="Delivery Payment Terms"
                                value={this.state.deliveryPaymentTerms}
                                onChange={(event) => {
                                    this.setState({
                                        deliveryPaymentTerms: event.target.value
                                    });
                                }}
                                disabled={this.state.referenceLoading}
                                fullWidth
                            >
                                {this.renderOptions(
                                    this.state.deliveryPaymentTermsOptions,
                                    "Select Delivery Payment Terms"
                                )}
                            </TextField>


                            <TextField
                                select
                                label="PO Details"
                                value={this.state.poDetails}
                                onChange={this.handlePODetailsChange}
                                disabled={this.state.referenceLoading}
                                fullWidth
                            >
                                {this.renderOptions(
                                    this.state.poDetailsOptions,
                                    "Select PO Details"
                                )}
                            </TextField>


                            <TextField
                                label="PO Number"
                                value={this.state.poNumber}
                                onChange={(event) => {
                                    this.setState({
                                        poNumber: event.target.value
                                    });
                                }}
                                disabled={!isPODateSelected}
                                fullWidth
                            />


                            <TextField
                                label="PO Date"
                                type="date"
                                value={this.state.poDate}
                                onChange={(event) => {
                                    this.setState({
                                        poDate: event.target.value
                                    });
                                }}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{
                                    max:
                                        this.state.transactionDate ||
                                        this.getTodayDate()
                                }}
                                disabled={!isPODateSelected}
                                fullWidth
                            />

                        </div>

                    </CardContent>

                </Card>


                <div
                    style={{
                        marginTop: "25px",
                        display: "flex",
                        justifyContent: "flex-end"
                    }}
                >

                    <Button
                        variant="contained"
                        onClick={this.handleNext}
                    >
                        Next
                    </Button>

                </div>


                <Snackbar
                    open={this.state.snackbarOpen}
                    autoHideDuration={4000}
                    onClose={this.closeSnackbar}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >

                    <Alert
                        onClose={this.closeSnackbar}
                        severity={this.state.snackbarSeverity}
                        variant="filled"
                        sx={{ width: "100%" }}
                    >
                        {this.state.snackbarMessage}
                    </Alert>

                </Snackbar>

            </div>

        );

    }

}


export default PurchaseTransactionPage;
