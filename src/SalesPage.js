import React from "react";

import {
    Typography,
    Card,
    CardContent
} from "@mui/material";

import SalesProgress from "./SalesProgress";
import SalesTransactionPage from "./SalesTransactionPage";
import SalesPartyPage from "./SalesPartyPage";
import SalesItemPage from "./SalesItemPage";
import SalesSummaryPage from "./SalesSummaryPage";


class SalesPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            loading: true,

            error: "",

            step: 1,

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


    /*
     * Gets the transaction ID from:
     *
     * http://localhost:3000/sales/32
     *
     * Result:
     * 32
     */
    getTransactionIdFromUrl = () => {

        const parts =
            window.location.pathname
                .split("/")
                .filter(Boolean);

        return parts[parts.length - 1];
    };


    /*
     * When SalesPage opens, we NEVER create
     * a new transaction.
     *
     * We only claim/load an existing one.
     */
    componentDidMount() {

        const transactionId =
            this.getTransactionIdFromUrl();

        if (!transactionId) {

            this.setState({
                loading: false,
                error: "Transaction ID is missing."
            });

            return;
        }

        this.claimTransaction(transactionId);
    }


    /*
     * Fetch existing transaction from backend.
     */
    claimTransaction = (transactionId) => {

        this.setState({
            loading: true,
            error: ""
        });

        api.get(`/sales/claim/${transactionId}`)
            .then((response) => {

                console.log(
                    "Claimed Sales transaction:",
                    response.data
                );

                const data = response.data;


                /*
                 * Expected response:
                 *
                 * {
                 *     transaction: {...},
                 *     details: [...],
                 *     party: {...}
                 * }
                 */

                const transaction =
                    data.transaction || data;

                const details =
                    data.details || data.items || [];

                const party =
                    data.party || null;


                /*
                 * Convert backend transaction details
                 * into the structure used by SalesItemPage.
                 */
                const items =
                    details.map((detail) => {

                        return {

                            itemCode:
                                detail.itemCode,

                            itemName:
                                detail.itemName,

                            unitOfMeasure:
                                detail.unitOfMeasure,

                            hsn:
                                detail.hsn,

                            quantity:
                                detail.quantity,

                            rate:
                                detail.rate,

                            gstPer:
                                detail.gstPer,

                            subAmount:
                                detail.subAmount,

                            taxAmount:
                                detail.taxAmount,

                            inclusiveAmount:
                                detail.inclusiveAmount

                        };

                    });


                this.setState({

                    loading: false,

                    error: "",

                    step:
                        transaction.currentStep || 1,

                    salesData: {

                        transactionId:
                            transaction.transactionId,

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

                        party:
                            party,

                        items:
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

                console.log(
                    "Unable to claim Sales transaction:",
                    error
                );


                let message =
                    "Unable to load Sales transaction.";


                if (
                    error.response &&
                    error.response.data
                ) {

                    if (
                        typeof error.response.data ===
                        "string"
                    ) {

                        message =
                            error.response.data;

                    } else if (
                        error.response.data.message
                    ) {

                        message =
                            error.response.data.message;

                    }

                }


                this.setState({

                    loading: false,

                    error: message

                });

            });

    };


    /*
     * Called by every Sales step.
     *
     * This does NOT create a transaction.
     * It updates the already existing transaction.
     */
    saveStepAndNext = (
        apiData,
        localData = {}
    ) => {

        const currentStep =
            this.state.step;


        if (!this.state.salesData.transactionId) {

            alert(
                "Transaction ID is missing."
            );

            return;
        }


        const request = {

            transactionId:
                this.state.salesData.transactionId,

            step:
                currentStep,

            data:
                apiData

        };


        api.post(

            "/sales/next",

            request

        )
            .then((response) => {

                console.log(
                    "Sales step response:",
                    response.data
                );


                const transaction =
                    response.data;


                this.setState({

                    step:
                        transaction.currentStep,

                    salesData: {

                        ...this.state.salesData,

                        ...localData,

                        transactionId:
                            transaction.transactionId,

                        transactionNo:
                            transaction.transactionNo ||
                            this.state.salesData.transactionNo,

                        transactionDate:
                            transaction.transactionDate,

                        transactionType:
                            transaction.transactionType,

                        paymentTerms:
                            transaction.paymentTerms,

                        paymentDueDate:
                            transaction.paymentDueDate,

                        deliveryMode:
                            transaction.deliveryMode,

                        deliveryPaymentTerms:
                            transaction.deliveryPaymentTerms,

                        poDetails:
                            transaction.poDetails,

                        poNumber:
                            transaction.poNumber,

                        poDate:
                            transaction.poDate,

                        subtotal:
                            transaction.subtotal,

                        gstAmount:
                            transaction.gstAmount,

                        totalAmount:
                            transaction.totalAmount

                    }

                });

            })

            .catch((error) => {

                console.log(
                    "Error while processing Sales step:",
                    error
                );


                let message =
                    "Unable to process transaction.";


                if (
                    error.response &&
                    error.response.data
                ) {

                    if (
                        typeof error.response.data ===
                        "string"
                    ) {

                        message =
                            error.response.data;

                    } else if (
                        error.response.data.message
                    ) {

                        message =
                            error.response.data.message;

                    }

                }


                alert(message);

            });

    };


    /*
     * Back only changes the screen.
     * It does not delete backend data.
     */
    previousStep = () => {

        if (this.state.step > 1) {

            this.setState({

                step:
                    this.state.step - 1

            });

        }

    };


    render() {

        /*
         * Loading while Claim API is running.
         */
        if (this.state.loading) {

            return (

                <div className="sales-card">

                    <Card
                        elevation={0}
                        style={{
                            border:
                                "1px solid #e2e8f0",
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
                                Loading Sales Transaction...
                            </Typography>

                        </CardContent>

                    </Card>

                </div>

            );

        }


        /*
         * Claim failed.
         */
        if (this.state.error) {

            return (

                <div className="sales-card">

                    <Card
                        elevation={0}
                        style={{
                            border:
                                "1px solid #e2e8f0",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                color="error"
                            >
                                {this.state.error}
                            </Typography>

                        </CardContent>

                    </Card>

                </div>

            );

        }


        /*
         * Step 1
         */
        switch (this.state.step) {

            case 1:

                return (

                    <div>

                        <SalesProgress
                            step={1}
                        />

                        <SalesTransactionPage

                            salesData={
                                this.state.salesData
                            }

                            saveStepAndNext={
                                this.saveStepAndNext
                            }

                        />

                    </div>

                );


            /*
             * Step 2
             */
            case 2:

                return (

                    <div>

                        <SalesProgress
                            step={2}
                        />

                        <SalesPartyPage

                            salesData={
                                this.state.salesData
                            }

                            saveStepAndNext={
                                this.saveStepAndNext
                            }

                            previousStep={
                                this.previousStep
                            }

                        />

                    </div>

                );


            /*
             * Step 3
             */
            case 3:

                return (

                    <div>

                        <SalesProgress
                            step={3}
                        />

                        <SalesItemPage

                            salesData={
                                this.state.salesData
                            }

                            saveStepAndNext={
                                this.saveStepAndNext
                            }

                            previousStep={
                                this.previousStep
                            }

                        />

                    </div>

                );


            /*
             * Step 4
             */
            case 4:

                return (

                    <div>

                        <SalesProgress
                            step={4}
                        />

                        <SalesSummaryPage

                            transactionId={
                                this.state.salesData
                                    .transactionId
                            }

                            salesData={
                                this.state.salesData
                            }

                            previousStep={
                                this.previousStep
                            }

                        />

                    </div>

                );


            default:

                return (

                    <div className="sales-card">

                        <Card
                            elevation={0}
                            style={{
                                border:
                                    "1px solid #e2e8f0",
                                borderRadius: "10px"
                            }}
                        >

                            <CardContent>

                                <Typography
                                    variant="h6"
                                    color="error"
                                >
                                    Invalid Sales transaction step.
                                </Typography>

                            </CardContent>

                        </Card>

                    </div>

                );

        }

    }

}

export default SalesPage;