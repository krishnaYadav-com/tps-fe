
import React from "react";
import api from "./services/api";

import { useParams, Navigate } from "react-router-dom";

import {
    Alert,
    Card,
    CardContent,
    CircularProgress,
    Typography
} from "@mui/material";

import SalesProgress from "./SalesProgress";
import SalesTransactionPage from "./SalesTransactionPage";
import SalesPartyPage from "./SalesPartyPage";
import SalesItemPage from "./SalesItemPage";
import SalesSummaryPage from "./SalesSummaryPage";
import SalesInvoicePreviewStep from "./SalesInvoicePreviewStep";

class SalesWizard extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            loading: true,
            error: "",
            saving: false,
            step: 1,
            redirectTo: "",

            salesData: {
                transactionId: null,
                transactionNo: "",
                transactionDate: "",
                transactionType: "SALES",
                paymentTerms: "",
                paymentDueDate: null,
                deliveryMode: "",
                deliveryPaymentTerms: "",
                poDetails: "",
                poNumber: "",
                poDate: "",
                party: null,
                items: [],
                subtotal: 0,
                gstAmount: 0,
                totalAmount: 0
            }
        };
    }

    componentDidMount() {

        if (!this.props.transactionId) {
            this.setState({
                loading: false,
                error: "Transaction ID is missing."
            });
            return;
        }

        this.claimTransaction(this.props.transactionId);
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
     * Determine the correct page from the saved business process.
     * The business-process stage takes priority over currentStep.
     */
    getStagePath = (transaction) => {

        const transactionId = transaction.transactionId;

        const processStep = String(
            transaction.processStep || ""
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

        if (processStep === "DATA_INPUT") {
            return `/sales/${transactionId}`;
        }

        if (transaction.activityStatus === "D") {
            return `/sales/${transactionId}`;
        }

        return "/sales";
    };

    /*
     * Database current_step is the frontend step to reopen.
     * Do not add 1 because SalesService already stores 1 to 5.
     */
    getFrontendStep = (databaseStep) => {

        const savedStep = Number(databaseStep);

        if (
            databaseStep === null ||
            databaseStep === undefined ||
            !Number.isFinite(savedStep)
        ) {
            return 1;
        }

        return Math.min(
            Math.max(savedStep, 1),
            5
        );
    };

    /*
     * Load and resume the transaction.
     */
    claimTransaction = (transactionId) => {

        this.setState({
            loading: true,
            error: "",
            redirectTo: ""
        });

        api.get(`/sales/claim/${transactionId}`)
            .then((response) => {

                const data = response.data || {};

                const transaction =
                    data.transaction ||
                    data.transactionHeader ||
                    data;

                /*
                 * Redirect to the saved business-process page
                 * rather than reopening the Data Input wizard.
                 */
                const processStep = String(
                    transaction.processStep || ""
                ).toUpperCase();

                if (
                    transaction.activityStatus === "A" ||
                    processStep === "AWAITING_DELIVERY" ||
                    processStep === "AWAITING_PAYMENT" ||
                    processStep === "COMPLETED"
                ) {

                    this.setState({
                        loading: false,
                        redirectTo: this.getStagePath(transaction)
                    });

                    return;
                }

                const details =
                    data.details ||
                    data.transactionDetails ||
                    data.items ||
                    [];

                const party =
                    data.party ||
                    transaction.party ||
                    null;

                const items = Array.isArray(details)
                    ? details.map((detail) => ({
                        itemCode: detail.itemCode,
                        itemName: detail.itemName,
                        unitOfMeasure: detail.unitOfMeasure,
                        hsn: detail.hsn,
                        quantity: detail.quantity,
                        rate: detail.rate,
                        gstPer: detail.gstPer,
                        subAmount: detail.subAmount,
                        taxAmount: detail.taxAmount,
                        inclusiveAmount: detail.inclusiveAmount
                    }))
                    : [];

                this.setState({

                    loading: false,
                    error: "",
                    saving: false,

                    step: this.getFrontendStep(
                        transaction.currentStep
                    ),

                    salesData: {

                        transactionId:
                            transaction.transactionId ||
                            transactionId,

                        transactionNo:
                            transaction.transactionNo || "",

                        transactionDate:
                            transaction.transactionDate || "",

                        transactionType:
                            transaction.transactionType || "SALES",

                        paymentTerms:
                            transaction.paymentTerms || "",

                        paymentDueDate:
                            transaction.paymentDueDate || null,

                        deliveryMode:
                            transaction.deliveryMode || "",

                        deliveryPaymentTerms:
                            transaction.deliveryPaymentTerms || "",

                        poDetails:
                            transaction.poDetails || "",

                        poNumber:
                            transaction.poNumber || "",

                        poDate:
                            transaction.poDate || "",

                        party,
                        items,

                        subtotal:
                            transaction.subtotal || 0,

                        gstAmount:
                            transaction.gstAmount || 0,

                        totalAmount:
                            transaction.totalAmount || 0
                    }

                });

            })
            .catch((error) => {

                console.error(
                    "Unable to claim Sales transaction:",
                    error
                );

                this.setState({

                    loading: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to load Sales transaction."
                    )

                });

            });
    };

    /*
     * Save Steps 1, 2, 3 and 4.
     */
    saveStepAndNext = (apiData, localData = {}) => {

        const currentStep = this.state.step;

        const transactionId =
            this.state.salesData.transactionId;

        if (!transactionId) {
            alert("Transaction ID is missing.");
            return;
        }

        if (currentStep < 1 || currentStep > 4) {
            alert("Invalid Data Input step.");
            return;
        }

        if (this.state.saving) {
            return;
        }

        const request = {
            transactionId,
            step: currentStep,
            data: apiData || {}
        };

        this.setState({
            saving: true,
            error: ""
        });

        api.post(
            "/sales/next",
            request
        )
            .then((response) => {

                const responseData = response.data || {};

                const transaction =
                    responseData.transaction ||
                    responseData.transactionHeader ||
                    responseData;

                const backendStep = Number(
                    transaction.currentStep
                );

                const nextStep =
                    Number.isFinite(backendStep) &&
                        backendStep >= 1 &&
                        backendStep <= 5
                        ? backendStep
                        : currentStep + 1;

                this.setState((previousState) => {

                    const updatedSalesData = {
                        ...previousState.salesData,
                        ...localData
                    };

                    const fields = [
                        "transactionId",
                        "transactionNo",
                        "transactionDate",
                        "transactionType",
                        "paymentTerms",
                        "paymentDueDate",
                        "deliveryMode",
                        "deliveryPaymentTerms",
                        "poDetails",
                        "poNumber",
                        "poDate",
                        "subtotal",
                        "gstAmount",
                        "totalAmount"
                    ];

                    fields.forEach((field) => {

                        if (
                            transaction[field] !== undefined &&
                            transaction[field] !== null
                        ) {
                            updatedSalesData[field] =
                                transaction[field];
                        }

                    });

                    return {
                        saving: false,
                        error: "",
                        step: nextStep,
                        salesData: updatedSalesData
                    };

                });

            })
            .catch((error) => {

                console.error(
                    "Error while processing Sales step:",
                    error
                );

                this.setState({

                    saving: false,

                    error: this.getErrorMessage(
                        error,
                        "Unable to process Sales step."
                    )

                });

            });
    };

    /*
     * Back navigation inside Data Input.
     */
    previousStep = () => {

        if (this.state.saving) {
            return;
        }

        if (this.state.step > 1) {

            this.setState({
                step: this.state.step - 1,
                error: ""
            });

        }
    };

    renderLoading = () => (

        <div className="sales-card">

            <Card>

                <CardContent
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "15px"
                    }}
                >

                    <CircularProgress size={25} />

                    <Typography>
                        Loading Sales transaction...
                    </Typography>

                </CardContent>

            </Card>

        </div>
    );

    renderError = () => (

        <div className="sales-card">

            <Alert severity="error">
                {this.state.error}
            </Alert>

        </div>
    );

    render() {

        const {
            loading,
            error,
            saving,
            step,
            salesData,
            redirectTo
        } = this.state;

        if (redirectTo) {
            return <Navigate to={redirectTo} replace />;
        }

        if (loading) {
            return this.renderLoading();
        }

        if (error && !salesData.transactionId) {
            return this.renderError();
        }

        return (


            <div>
                <SalesProgress
                    step={step}
                    transactionId={salesData.transactionNo}
                />

                {error && (

                    <Alert
                        severity="error"
                        style={{ marginBottom: "16px" }}
                    >
                        {error}
                    </Alert>

                )}

                {saving && (

                    <Alert
                        severity="info"
                        style={{ marginBottom: "16px" }}
                    >
                        Saving transaction details...
                    </Alert>

                )}

                {step === 1 && (
                    <SalesTransactionPage
                        salesData={salesData}
                        saveStepAndNext={this.saveStepAndNext}
                    />
                )}

                {step === 2 && (
                    <SalesPartyPage
                        salesData={salesData}
                        saveStepAndNext={this.saveStepAndNext}
                        previousStep={this.previousStep}
                    />
                )}

                {step === 3 && (
                    <SalesItemPage
                        salesData={salesData}
                        saveStepAndNext={this.saveStepAndNext}
                        previousStep={this.previousStep}
                    />
                )}

                {step === 4 && (
                    <SalesSummaryPage
                        transactionId={salesData.transactionId}
                        salesData={salesData}
                        previousStep={this.previousStep}
                        saveStepAndNext={this.saveStepAndNext}
                        saving={saving}
                    />
                )}

                {step === 5 && (
                    <SalesInvoicePreviewStep
                        transactionId={salesData.transactionId}
                        transactionNo={salesData.transactionNo}
                        previousStep={this.previousStep}
                    />
                )}

                {(step < 1 || step > 5) && (
                    <Alert severity="error">
                        Invalid Sales transaction step.
                    </Alert>
                )}

            </div>
        );
    }
}

function SalesPageWithNavigation() {

    const { transactionNo } = useParams();

    return (
        <SalesWizard
            transactionId={transactionNo}
        />
    );
}

export default SalesPageWithNavigation;