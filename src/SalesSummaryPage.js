    import React from "react";
    import api from "./services/api";

    import {
        Alert,
        Button,
        Card,
        CardContent,
        CircularProgress,
        Divider,
        Table,
        TableBody,
        TableCell,
        TableContainer,
        TableHead,
        TableRow,
        Typography
    } from "@mui/material";

    class SalesSummaryPage extends React.Component {

        constructor(props) {
            super(props);

            this.state = {
                summary: null,
                loading: true,
                error: ""
            };
        }

        componentDidMount() {
            this.loadSummary();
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

        loadSummary = () => {

            const transactionId =
                this.props.transactionId ||
                this.props.salesData?.transactionId;

            if (!transactionId) {

                this.setState({
                    loading: false,
                    error: "Transaction ID is missing."
                });

                return;
            }

            this.setState({
                loading: true,
                error: ""
            });

            api.get(`/sales/summary/${transactionId}`)
                .then((response) => {

                    this.setState({
                        summary: response.data,
                        loading: false,
                        error: ""
                    });

                })
                .catch((error) => {

                    this.setState({

                        loading: false,

                        error: this.getErrorMessage(
                            error,
                            "Unable to load Sales summary."
                        )

                    });

                });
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

        renderInfo = (label, value) => (

            <div style={{ marginBottom: "15px" }}>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                >
                    {label}
                </Typography>

                <Typography
                    variant="body1"
                    fontWeight={500}
                    color="#1e293b"
                >
                    {value !== null &&
                    value !== undefined &&
                    value !== ""
                        ? value
                        : "—"}
                </Typography>

            </div>

        );

        /*
        * Step 4 -> Step 5.
        *
        * The parent SalesWizard saves Step 4 and opens
        * SalesInvoicePreviewStep.
        */
        handleContinue = () => {

            if (
                this.props.saveStepAndNext &&
                !this.props.saving &&
                !this.state.loading
            ) {

                this.props.saveStepAndNext({}, {});

            }

        };

        render() {

            if (this.state.loading) {

                return (

                    <div className="sales-card">

                        <CircularProgress />

                        <Typography style={{ marginTop: "12px" }}>
                            Loading Sales Summary...
                        </Typography>

                    </div>

                );

            }

            if (this.state.error) {

                return (

                    <div className="sales-card">

                        <Alert severity="error">
                            {this.state.error}
                        </Alert>

                        <Button
                            variant="outlined"
                            onClick={this.loadSummary}
                            style={{ marginTop: "15px" }}
                        >
                            Retry
                        </Button>

                    </div>

                );

            }

            if (!this.state.summary) {

                return (

                    <Alert severity="warning">
                        No summary data available.
                    </Alert>

                );

            }

            const summary = this.state.summary;

            const transaction =
                summary.transaction ||
                summary.transactionHeader ||
                summary;

            const party =
                summary.party || null;

            const items =
                summary.details ||
                summary.transactionDetail ||
                summary.items ||
                [];

            const safeItems = Array.isArray(items) ? items : [];

            return (

                <div className="sales-card">

                    {/* Page Heading */}

                    <div style={{ marginBottom: "22px" }}>

                        <Typography
                            variant="h5"
                            fontWeight="bold"
                            color="#1e293b"
                        >
                            Sales Summary
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            style={{ marginTop: "5px" }}
                        >
                            Review all transaction details before
                            proceeding to the invoice preview.
                        </Typography>

                    </div>

                    {/* Transaction Details */}

                    <Card
                        variant="outlined"
                        style={{ borderRadius: "10px" }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                fontWeight="bold"
                            >
                                Transaction Details
                            </Typography>

                            <Divider
                                style={{ margin: "15px 0 20px" }}
                            />

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(auto-fit, minmax(220px, 1fr))",
                                    gap: "10px 30px"
                                }}
                            >

                                {this.renderInfo(
                                    "Transaction Number",
                                    transaction.transactionNo ||
                                    this.props.salesData?.transactionNo
                                )}

                                {this.renderInfo(
                                    "Transaction Date",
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
                                    "Delivery Payment Terms",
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

                    {/* Party Details */}

                    <Card
                        variant="outlined"
                        style={{
                            marginTop: "18px",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                fontWeight="bold"
                            >
                                Party Details
                            </Typography>

                            <Divider
                                style={{ margin: "15px 0 20px" }}
                            />

                            {party ? (

                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "repeat(auto-fit, minmax(220px, 1fr))",
                                        gap: "10px 30px"
                                    }}
                                >

                                    {this.renderInfo(
                                        "Party Code",
                                        party.partyCode
                                    )}

                                    {this.renderInfo(
                                        "Party Name",
                                        party.partyName
                                    )}

                                    {this.renderInfo(
                                        "Contact No",
                                        party.contactNo
                                    )}

                                    {this.renderInfo(
                                        "GST No",
                                        party.gstNo
                                    )}

                                    {this.renderInfo(
                                        "State",
                                        party.partyState
                                    )}

                                    {this.renderInfo(
                                        "Email",
                                        party.emailId
                                    )}

                                </div>

                            ) : (

                                <Alert severity="warning">
                                    Party details are not available.
                                </Alert>

                            )}

                        </CardContent>

                    </Card>

                    {/* Item Details */}

                    <Card
                        variant="outlined"
                        style={{
                            marginTop: "18px",
                            borderRadius: "10px"
                        }}
                    >

                        <CardContent>

                            <Typography
                                variant="h6"
                                fontWeight="bold"
                            >
                                Item Details
                            </Typography>

                            <Divider
                                style={{ margin: "15px 0 20px" }}
                            />

                            <TableContainer>

                                <Table size="small">

                                    <TableHead>

                                        <TableRow>

                                            <TableCell>
                                                Item Code
                                            </TableCell>

                                            <TableCell>
                                                Item Name
                                            </TableCell>

                                            <TableCell>
                                                UOM
                                            </TableCell>

                                            <TableCell align="right">
                                                Qty
                                            </TableCell>

                                            <TableCell align="right">
                                                Rate
                                            </TableCell>

                                            <TableCell align="right">
                                                GST %
                                            </TableCell>

                                            <TableCell align="right">
                                                Sub Amount
                                            </TableCell>

                                            <TableCell align="right">
                                                Tax Amount
                                            </TableCell>

                                            <TableCell align="right">
                                                Total
                                            </TableCell>

                                        </TableRow>

                                    </TableHead>

                                    <TableBody>

                                        {safeItems.length === 0 ? (

                                            <TableRow>

                                                <TableCell
                                                    colSpan={9}
                                                    align="center"
                                                >
                                                    No items found.
                                                </TableCell>

                                            </TableRow>

                                        ) : (

                                            safeItems.map((item, index) => (

                                                <TableRow
                                                    key={
                                                        item.transactionDetailId ||
                                                        `${item.itemCode}-${index}`
                                                    }
                                                >

                                                    <TableCell>
                                                        {item.itemCode}
                                                    </TableCell>

                                                    <TableCell>
                                                        {item.itemName}
                                                    </TableCell>

                                                    <TableCell>
                                                        {item.unitOfMeasure}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {item.quantity}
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
                                                        {this.formatAmount(
                                                            item.subAmount
                                                        )}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {this.formatAmount(
                                                            item.taxAmount
                                                        )}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        {this.formatAmount(
                                                            item.inclusiveAmount
                                                        )}
                                                    </TableCell>

                                                </TableRow>

                                            ))

                                        )}

                                    </TableBody>

                                </Table>

                            </TableContainer>

                        </CardContent>

                    </Card>

                    {/* Invoice Totals */}

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginTop: "18px"
                        }}
                    >

                        <Card
                            variant="outlined"
                            style={{
                                width: "360px",
                                maxWidth: "100%",
                                borderRadius: "10px"
                            }}
                        >

                            <CardContent>

                                <Typography
                                    variant="h6"
                                    fontWeight="bold"
                                >
                                    Invoice Summary
                                </Typography>

                                <Divider
                                    style={{ margin: "14px 0" }}
                                />

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        marginBottom: "12px"
                                    }}
                                >

                                    <Typography>
                                        Subtotal
                                    </Typography>

                                    <Typography fontWeight={500}>
                                        {this.formatAmount(
                                            transaction.subtotal
                                        )}
                                    </Typography>

                                </div>

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        marginBottom: "12px"
                                    }}
                                >

                                    <Typography>
                                        Total Tax
                                    </Typography>

                                    <Typography fontWeight={500}>
                                        {this.formatAmount(
                                            transaction.gstAmount
                                        )}
                                    </Typography>

                                </div>

                                <Divider
                                    style={{ margin: "14px 0" }}
                                />

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between"
                                    }}
                                >

                                    <Typography
                                        variant="h6"
                                        fontWeight="bold"
                                    >
                                        Final Amount
                                    </Typography>

                                    <Typography
                                        variant="h6"
                                        fontWeight="bold"
                                    >
                                        {this.formatAmount(
                                            transaction.totalAmount
                                        )}
                                    </Typography>

                                </div>

                            </CardContent>

                        </Card>

                    </div>

                    {/* Navigation */}

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "12px",
                            marginTop: "25px"
                        }}
                    >

                        <Button
                            variant="outlined"
                            onClick={this.props.previousStep}
                            disabled={this.props.saving}
                        >
                            Back
                        </Button>

                        <Button
                            variant="contained"
                            onClick={this.handleContinue}
                            disabled={this.props.saving}
                        >
                            {this.props.saving
                                ? "Saving..."
                                : "Next: Invoice Preview"}
                        </Button>

                    </div>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        style={{ marginTop: "12px" }}
                    >
                        You can return to previous steps to correct
                        transaction details before submitting the final invoice.
                    </Typography>

                </div>

            );
        }
    }

    export default SalesSummaryPage;