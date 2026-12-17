
import React from "react";
import api from "./services/api";

import { DataGrid } from "@mui/x-data-grid";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Snackbar,
    TextField,
    Typography
} from "@mui/material";

import SearchParty from "./SearchParty";


class PurchaseSupplierPage extends React.Component {

    constructor(props) {
        super(props);

        const purchaseData = props.purchaseData || {};
        const supplier = purchaseData.supplier || null;

        this.state = {
            supplierCode: supplier ? supplier.partyCode : "",
            selectedSupplier: supplier,

            allSuppliers: [],
            searchResults: [],

            openSearchDialog: false,
            loading: false,

            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "error"
        };
    }


    componentDidMount() {
        this.loadAllSuppliers();
    }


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


    getErrorMessage = (error, defaultMessage) => {

        if (error.response?.status === 401) {
            return "Your session has expired. Please log in again.";
        }

        if (error.response?.status === 403) {
            return "You do not have permission to view suppliers.";
        }

        if (typeof error.response?.data === "string") {
            return error.response.data;
        }

        return error.response?.data?.message || defaultMessage;
    };


    // ============================================================
    // LOAD ALL SUPPLIERS
    // ============================================================

    loadAllSuppliers = () => {

        this.setState({
            loading: true
        });

        api.get("/party/getAllParty")

            .then((response) => {

                const suppliers = Array.isArray(response.data)
                    ? response.data
                    : [];

                this.setState({
                    allSuppliers: suppliers,
                    searchResults: suppliers,
                    loading: false
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load suppliers:",
                    error
                );

                this.setState({
                    loading: false
                });

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to load suppliers. Please try again."
                    )
                );

            });
    };


    // ============================================================
    // SUPPLIER CODE
    // ============================================================

    handleSupplierCodeChange = (event) => {
        this.setState({
            supplierCode: event.target.value
        });
    };


    handleSupplierCodeBlur = () => {

        const code = String(
            this.state.supplierCode
        ).trim();

        if (!code) {
            return;
        }

        const supplier = this.state.allSuppliers.find(
            (party) =>
                String(party.partyCode) === code
        );

        if (!supplier) {

            this.setState({
                selectedSupplier: null
            });

            this.showSnackbar(
                "Supplier not found. Please check the Supplier Code."
            );

            return;
        }

        this.selectSupplier(supplier);
    };


    // ============================================================
    // SEARCH DIALOG
    // ============================================================

    openSupplierSearch = () => {

        this.setState({
            openSearchDialog: true
        });

        this.loadAllSuppliers();
    };


    closeSupplierSearch = () => {
        this.setState({
            openSearchDialog: false
        });
    };


    handleSearchResults = (results) => {

        this.setState({
            searchResults: Array.isArray(results)
                ? results
                : []
        });

    };


    // ============================================================
    // SELECT SUPPLIER
    // ============================================================

    selectSupplier = (supplier) => {

        if (!supplier || supplier.partyCode == null) {

            this.showSnackbar(
                "Invalid supplier record. Please select another supplier."
            );

            return;
        }

        this.setState({
            selectedSupplier: supplier,
            supplierCode: supplier.partyCode,
            openSearchDialog: false,
            snackbarOpen: false
        });

    };


    // ============================================================
    // NEXT
    // ============================================================

    handleNext = () => {

        const supplier = this.state.selectedSupplier;

        if (!supplier) {
            this.showSnackbar(
                "Please select a supplier before continuing."
            );
            return;
        }

        const apiData = {
            partyCode: supplier.partyCode
        };

        const localData = {
            supplier: supplier
        };

        if (typeof this.props.saveStepAndNext !== "function") {

            this.showSnackbar(
                "Unable to continue. The Purchase navigation handler is missing."
            );

            return;
        }

        this.props.saveStepAndNext(
            apiData,
            localData
        );

    };


    // ============================================================
    // RENDER
    // ============================================================

    render() {

        const supplier = this.state.selectedSupplier;

        const columns = [

            {
                field: "partyCode",
                headerName: "Supplier Code",
                width: 130
            },

            {
                field: "partyName",
                headerName: "Supplier Name",
                width: 220
            },

            {
                field: "partyState",
                headerName: "State",
                width: 150
            },

            {
                field: "gstNo",
                headerName: "GST No",
                width: 180
            },

            {
                field: "contactNo",
                headerName: "Contact No",
                width: 150
            },

            {
                field: "select",
                headerName: "Action",
                width: 120,
                sortable: false,
                filterable: false,

                renderCell: (params) => (

                    <Button
                        variant="contained"
                        size="small"
                        onClick={() => this.selectSupplier(params.row)}
                    >
                        Select
                    </Button>

                )
            }

        ];


        return (

            <div className="sales-card">

                {/* PAGE TITLE */}

                <Typography
                    variant="h5"
                    style={{
                        fontWeight: 600,
                        color: "#1e293b"
                    }}
                >
                    Supplier Selection
                </Typography>


                <Typography
                    variant="body2"
                    style={{
                        color: "#64748b",
                        marginTop: "5px",
                        marginBottom: "25px"
                    }}
                >
                    Select the supplier associated with this purchase transaction.
                </Typography>


                {this.state.loading && (

                    <Alert
                        severity="info"
                        sx={{ marginBottom: "15px" }}
                    >
                        Loading suppliers...
                    </Alert>

                )}


                {/* SUPPLIER CARD */}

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
                            Supplier Selection
                        </Typography>


                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />


                        <div
                            style={{
                                display: "flex",
                                gap: "15px",
                                alignItems: "center",
                                flexWrap: "wrap"
                            }}
                        >

                            <TextField
                                label="Supplier Code"
                                type="number"
                                size="small"
                                value={this.state.supplierCode}
                                onChange={this.handleSupplierCodeChange}
                                onBlur={this.handleSupplierCodeBlur}
                                style={{
                                    width: "200px"
                                }}
                            />


                            <Button
                                variant="contained"
                                onClick={this.openSupplierSearch}
                            >
                                Search Supplier
                            </Button>

                        </div>


                        {/* SELECTED SUPPLIER */}

                        {supplier && (

                            <div
                                style={{
                                    marginTop: "25px",
                                    padding: "20px",
                                    backgroundColor: "#f8fafc",
                                    borderRadius: "8px"
                                }}
                            >

                                <Typography
                                    variant="subtitle1"
                                    style={{
                                        fontWeight: 600,
                                        marginBottom: "15px"
                                    }}
                                >
                                    Selected Supplier
                                </Typography>


                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                        gap: "12px 30px"
                                    }}
                                >

                                    <Typography>
                                        <b>Supplier Code:</b>{" "}
                                        {supplier.partyCode}
                                    </Typography>

                                    <Typography>
                                        <b>Supplier Name:</b>{" "}
                                        {supplier.partyName || "—"}
                                    </Typography>

                                    <Typography>
                                        <b>Contact:</b>{" "}
                                        {supplier.contactNo || "—"}
                                    </Typography>

                                    <Typography>
                                        <b>GST No:</b>{" "}
                                        {supplier.gstNo || "—"}
                                    </Typography>

                                    <Typography>
                                        <b>State:</b>{" "}
                                        {supplier.partyState || "—"}
                                    </Typography>

                                    <Typography>
                                        <b>Payment Terms:</b>{" "}
                                        {supplier.paymentTerms || "—"}
                                    </Typography>

                                </div>

                            </div>

                        )}

                    </CardContent>

                </Card>


                {/* SEARCH SUPPLIER DIALOG */}

                <Dialog
                    open={this.state.openSearchDialog}
                    onClose={this.closeSupplierSearch}
                    fullWidth
                    maxWidth="lg"
                >

                    <DialogTitle>
                        Search Supplier
                    </DialogTitle>


                    <DialogContent>

                        <SearchParty
                            onSearchResults={this.handleSearchResults}
                        />


                        <div
                            style={{
                                marginTop: "20px"
                            }}
                        >

                            <Typography
                                variant="subtitle1"
                                style={{
                                    fontWeight: 600,
                                    marginBottom: "10px"
                                }}
                            >
                                Supplier List
                            </Typography>


                            <div
                                style={{
                                    height: 400,
                                    width: "100%"
                                }}
                            >

                                <DataGrid
                                    rows={this.state.searchResults}
                                    columns={columns}
                                    getRowId={(row) => row.partyCode}
                                    pageSizeOptions={[5, 10, 20]}
                                    disableRowSelectionOnClick
                                    loading={this.state.loading}
                                />

                            </div>

                        </div>

                    </DialogContent>


                    <DialogActions>

                        <Button onClick={this.closeSupplierSearch}>
                            Close
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* NAVIGATION */}

                <div
                    style={{
                        marginTop: "25px",
                        display: "flex",
                        justifyContent: "space-between"
                    }}
                >

                    <Button
                        variant="outlined"
                        onClick={this.props.previousStep}
                    >
                        Back
                    </Button>


                    <Button
                        variant="contained"
                        onClick={this.handleNext}
                    >
                        Next
                    </Button>

                </div>


                {/* SNACKBAR */}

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


export default PurchaseSupplierPage;
