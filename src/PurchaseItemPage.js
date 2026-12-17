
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

import SearchItem from "./SearchItem";


class PurchaseItemPage extends React.Component {

    constructor(props) {
        super(props);

        const purchaseData = props.purchaseData || {};

        this.state = {
            itemCode: "",

            allItems: [],
            searchResults: [],

            selectedItems: purchaseData.items || [],

            openSearchDialog: false,
            loading: false,

            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "error"
        };
    }


    componentDidMount() {
        this.loadAllItems();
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
            return "You do not have permission to view items.";
        }

        if (typeof error.response?.data === "string") {
            return error.response.data;
        }

        return error.response?.data?.message || defaultMessage;
    };


    // ============================================================
    // LOAD ALL ITEMS
    // ============================================================

    loadAllItems = () => {

        this.setState({
            loading: true
        });

        api.get("/item/getAllItems")

            .then((response) => {

                const items = Array.isArray(response.data)
                    ? response.data
                    : [];

                console.log("Purchase Item Master:", items);

                this.setState({
                    allItems: items,
                    searchResults: items,
                    loading: false
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load Item Master:",
                    error
                );

                this.setState({
                    loading: false
                });

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to load items. Please try again."
                    )
                );

            });

    };


    // ============================================================
    // ITEM CODE
    // ============================================================

    handleItemCodeChange = (event) => {

        this.setState({
            itemCode: event.target.value
        });

    };


    handleItemCodeBlur = () => {

        const code = String(
            this.state.itemCode
        ).trim();

        if (!code) {
            return;
        }

        const existingItem = this.state.allItems.find(
            (item) =>
                String(item.itemCode) === code
        );

        if (existingItem) {
            this.selectItem(existingItem);
            return;
        }

        /*
         * If the list is already loaded, do not make
         * an unnecessary second API request.
         */

        if (this.state.allItems.length > 0) {

            this.showSnackbar(
                "Item not found. Please check the Item Code."
            );

            return;
        }

        /*
         * Load the list if it has not yet been populated.
         */

        api.get("/item/getAllItems")

            .then((response) => {

                const items = Array.isArray(response.data)
                    ? response.data
                    : [];

                this.setState({
                    allItems: items,
                    searchResults: items
                });

                const item = items.find(
                    (currentItem) =>
                        String(currentItem.itemCode) === code
                );

                if (!item) {

                    this.showSnackbar(
                        "Item not found. Please check the Item Code."
                    );

                    return;
                }

                this.selectItem(item);

            })

            .catch((error) => {

                console.error(
                    "Item lookup failed:",
                    error
                );

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to find the item. Please try again."
                    )
                );

            });

    };


    // ============================================================
    // SEARCH DIALOG
    // ============================================================

    openItemSearch = () => {

        this.setState({
            openSearchDialog: true
        });

        this.loadAllItems();

    };


    closeItemSearch = () => {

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
    // SELECT ITEM
    // ============================================================

    selectItem = (item) => {

        if (!item || item.itemCode == null) {

            this.showSnackbar(
                "Invalid item record. Please select another item."
            );

            return;
        }

        const alreadySelected = this.state.selectedItems.some(
            (selectedItem) =>
                Number(selectedItem.itemCode) ===
                Number(item.itemCode)
        );

        if (alreadySelected) {

            this.showSnackbar(
                "This item has already been selected."
            );

            return;
        }

        const quantity = 1;
        const rate = Number(item.itemRate || 0);
        const gstPer = Number(item.gstPer || 0);

        const subAmount = quantity * rate;
        const taxAmount = (subAmount * gstPer) / 100;
        const inclusiveAmount = subAmount + taxAmount;

        const newItem = {

            itemCode: item.itemCode,
            itemName: item.itemName,
            unitOfMeasure: item.unitOfMeasure,
            hsn: item.hsn,

            quantity,
            rate,
            gstPer,

            subAmount,
            taxAmount,
            inclusiveAmount

        };


        this.setState((previousState) => ({

            selectedItems: [
                ...previousState.selectedItems,
                newItem
            ],

            itemCode: item.itemCode,

            openSearchDialog: false,

            snackbarOpen: false

        }));

    };


    // ============================================================
    // QUANTITY CHANGE
    // ============================================================

    handleQuantityChange = (itemCode, quantity) => {

        if (quantity === "") {

            this.setState((previousState) => ({

                selectedItems:
                    previousState.selectedItems.map((item) => {

                        if (
                            Number(item.itemCode) !==
                            Number(itemCode)
                        ) {
                            return item;
                        }

                        return {
                            ...item,
                            quantity: "",
                            subAmount: 0,
                            taxAmount: 0,
                            inclusiveAmount: 0
                        };

                    })

            }));

            return;
        }

        const newQuantity = Number(quantity);

        if (
            !Number.isFinite(newQuantity) ||
            newQuantity <= 0
        ) {

            this.showSnackbar(
                "Quantity must be greater than zero."
            );

            return;
        }


        this.setState((previousState) => ({

            selectedItems:
                previousState.selectedItems.map((item) => {

                    if (
                        Number(item.itemCode) !==
                        Number(itemCode)
                    ) {
                        return item;
                    }

                    const subAmount =
                        newQuantity * Number(item.rate || 0);

                    const taxAmount =
                        (
                            subAmount *
                            Number(item.gstPer || 0)
                        ) / 100;

                    return {
                        ...item,
                        quantity: newQuantity,
                        subAmount,
                        taxAmount,
                        inclusiveAmount: subAmount + taxAmount
                    };

                })

        }));

    };


    // ============================================================
    // RATE CHANGE
    // ============================================================

    handleRateChange = (itemCode, rate) => {

        if (rate === "") {

            this.setState((previousState) => ({

                selectedItems:
                    previousState.selectedItems.map((item) => {

                        if (
                            Number(item.itemCode) !==
                            Number(itemCode)
                        ) {
                            return item;
                        }

                        return {
                            ...item,
                            rate: "",
                            subAmount: 0,
                            taxAmount: 0,
                            inclusiveAmount: 0
                        };

                    })

            }));

            return;
        }

        const newRate = Number(rate);

        if (
            !Number.isFinite(newRate) ||
            newRate < 0
        ) {

            this.showSnackbar(
                "Rate cannot be negative."
            );

            return;
        }


        this.setState((previousState) => ({

            selectedItems:
                previousState.selectedItems.map((item) => {

                    if (
                        Number(item.itemCode) !==
                        Number(itemCode)
                    ) {
                        return item;
                    }

                    const subAmount =
                        Number(item.quantity || 0) * newRate;

                    const taxAmount =
                        (
                            subAmount *
                            Number(item.gstPer || 0)
                        ) / 100;

                    return {
                        ...item,
                        rate: newRate,
                        subAmount,
                        taxAmount,
                        inclusiveAmount: subAmount + taxAmount
                    };

                })

        }));

    };


    // ============================================================
    // REMOVE ITEM
    // ============================================================

    removeItem = (itemCode) => {

        this.setState((previousState) => ({

            selectedItems:
                previousState.selectedItems.filter(
                    (item) =>
                        Number(item.itemCode) !==
                        Number(itemCode)
                )

        }));

    };


    // ============================================================
    // SUBTOTAL
    // ============================================================

    calculateSubtotal = () => {

        return this.state.selectedItems.reduce(
            (subtotal, item) => {

                return (
                    subtotal +
                    Number(item.quantity || 0) *
                    Number(item.rate || 0)
                );

            },
            0
        );

    };


    // ============================================================
    // NEXT
    // ============================================================

    handleNext = () => {

        if (this.state.selectedItems.length === 0) {

            this.showSnackbar(
                "Please select at least one item."
            );

            return;
        }

        const invalidItem = this.state.selectedItems.find(
            (item) => {

                return (
                    !Number.isFinite(Number(item.quantity)) ||
                    Number(item.quantity) <= 0 ||
                    !Number.isFinite(Number(item.rate)) ||
                    Number(item.rate) < 0
                );

            }
        );

        if (invalidItem) {

            this.showSnackbar(
                "Enter a valid positive quantity and a valid purchase rate for every item."
            );

            return;
        }

        if (
            typeof this.props.saveStepAndNext !== "function"
        ) {

            this.showSnackbar(
                "Unable to continue. The Purchase navigation handler is missing."
            );

            return;
        }


        const apiData = {
            items: this.state.selectedItems
        };

        const localData = {
            items: this.state.selectedItems
        };


        this.props.saveStepAndNext(
            apiData,
            localData
        );

    };


    // ============================================================
    // TABLE STYLES
    // ============================================================

    headerStyle = {
        textAlign: "left",
        padding: "12px 10px",
        backgroundColor: "#f8fafc",
        color: "#475569",
        fontSize: "13px",
        fontWeight: 600,
        borderBottom: "1px solid #e2e8f0"
    };


    cellStyle = {
        padding: "12px 10px",
        color: "#334155",
        fontSize: "14px",
        borderBottom: "1px solid #f1f5f9"
    };


    // ============================================================
    // RENDER
    // ============================================================

    render() {

        const columns = [

            {
                field: "itemCode",
                headerName: "Item Code",
                width: 120
            },

            {
                field: "itemName",
                headerName: "Item Name",
                width: 220
            },

            {
                field: "unitOfMeasure",
                headerName: "UOM",
                width: 120
            },

            {
                field: "hsn",
                headerName: "HSN",
                width: 130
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
                        onClick={() => this.selectItem(params.row)}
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
                    Item Selection
                </Typography>


                <Typography
                    variant="body2"
                    style={{
                        color: "#64748b",
                        marginTop: "5px",
                        marginBottom: "25px"
                    }}
                >
                    Select items and enter the purchase quantity and rate.
                </Typography>


                {/* ITEM SELECTION CARD */}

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
                            Item Selection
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
                                label="Item Code"
                                type="number"
                                size="small"
                                value={this.state.itemCode}
                                onChange={this.handleItemCodeChange}
                                onBlur={this.handleItemCodeBlur}
                                style={{
                                    width: "200px"
                                }}
                            />


                            <Button
                                variant="contained"
                                onClick={this.openItemSearch}
                            >
                                Search Item
                            </Button>

                        </div>

                    </CardContent>

                </Card>


                {/* SELECTED ITEMS CARD */}

                <Card
                    elevation={0}
                    style={{
                        marginTop: "20px",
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
                            Selected Items
                        </Typography>


                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />


                        {this.state.loading && (

                            <Alert
                                severity="info"
                                sx={{ marginBottom: "15px" }}
                            >
                                Loading Item Master...
                            </Alert>

                        )}


                        {this.state.selectedItems.length === 0 ? (

                            <Typography
                                variant="body2"
                                style={{
                                    color: "#64748b",
                                    padding: "20px 0"
                                }}
                            >
                                No items selected yet.
                            </Typography>

                        ) : (

                            <div style={{ overflowX: "auto" }}>

                                <table
                                    style={{
                                        width: "100%",
                                        borderCollapse: "collapse",
                                        minWidth: "950px"
                                    }}
                                >

                                    <thead>

                                        <tr>

                                            <th style={this.headerStyle}>
                                                Item Code
                                            </th>

                                            <th style={this.headerStyle}>
                                                Item Name
                                            </th>

                                            <th style={this.headerStyle}>
                                                UOM
                                            </th>

                                            <th style={this.headerStyle}>
                                                Qty
                                            </th>

                                            <th style={this.headerStyle}>
                                                Rate
                                            </th>

                                            <th style={this.headerStyle}>
                                                GST %
                                            </th>

                                            <th style={this.headerStyle}>
                                                Sub Amount
                                            </th>

                                            <th style={this.headerStyle}>
                                                Action
                                            </th>

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {this.state.selectedItems.map((item) => (

                                            <tr key={item.itemCode}>

                                                <td style={this.cellStyle}>
                                                    {item.itemCode}
                                                </td>

                                                <td style={this.cellStyle}>
                                                    {item.itemName}
                                                </td>

                                                <td style={this.cellStyle}>
                                                    {item.unitOfMeasure}
                                                </td>

                                                <td style={this.cellStyle}>

                                                    <TextField
                                                        type="number"
                                                        size="small"
                                                        value={item.quantity}
                                                        inputProps={{ min: 1 }}
                                                        onChange={(event) =>
                                                            this.handleQuantityChange(
                                                                item.itemCode,
                                                                event.target.value
                                                            )
                                                        }
                                                        style={{
                                                            width: "85px"
                                                        }}
                                                    />

                                                </td>

                                                <td style={this.cellStyle}>

                                                    <TextField
                                                        type="number"
                                                        size="small"
                                                        value={item.rate}
                                                        inputProps={{
                                                            min: 0,
                                                            step: "0.01"
                                                        }}
                                                        onChange={(event) =>
                                                            this.handleRateChange(
                                                                item.itemCode,
                                                                event.target.value
                                                            )
                                                        }
                                                        style={{
                                                            width: "110px"
                                                        }}
                                                    />

                                                </td>

                                                <td style={this.cellStyle}>
                                                    {item.gstPer}%
                                                </td>

                                                <td
                                                    style={{
                                                        ...this.cellStyle,
                                                        fontWeight: 600
                                                    }}
                                                >
                                                    ₹{" "}
                                                    {(
                                                        Number(item.quantity || 0) *
                                                        Number(item.rate || 0)
                                                    ).toFixed(2)}
                                                </td>

                                                <td style={this.cellStyle}>

                                                    <Button
                                                        color="error"
                                                        size="small"
                                                        onClick={() =>
                                                            this.removeItem(item.itemCode)
                                                        }
                                                    >
                                                        Remove
                                                    </Button>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>


                                <div
                                    style={{
                                        marginTop: "20px",
                                        paddingTop: "15px",
                                        borderTop: "1px solid #e2e8f0",
                                        textAlign: "right"
                                    }}
                                >

                                    <Typography
                                        variant="h6"
                                        style={{
                                            fontWeight: 600
                                        }}
                                    >
                                        Subtotal: ₹{" "}
                                        {this.calculateSubtotal().toFixed(2)}
                                    </Typography>

                                </div>

                            </div>

                        )}

                    </CardContent>

                </Card>


                {/* SEARCH ITEM DIALOG */}

                <Dialog
                    open={this.state.openSearchDialog}
                    onClose={this.closeItemSearch}
                    fullWidth
                    maxWidth="lg"
                >

                    <DialogTitle>
                        Search Item
                    </DialogTitle>


                    <DialogContent>

                        <SearchItem
                            onSearchResults={this.handleSearchResults}
                        />


                        <div style={{ marginTop: "20px" }}>

                            <Typography
                                variant="subtitle1"
                                style={{
                                    fontWeight: 600,
                                    marginBottom: "10px"
                                }}
                            >
                                Item List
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
                                    getRowId={(row) => row.itemCode}
                                    pageSizeOptions={[5, 10, 20]}
                                    disableRowSelectionOnClick
                                    loading={this.state.loading}
                                />

                            </div>

                        </div>

                    </DialogContent>


                    <DialogActions>

                        <Button onClick={this.closeItemSearch}>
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


export default PurchaseItemPage;
