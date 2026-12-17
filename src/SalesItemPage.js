
import React from "react";
import { DataGrid } from "@mui/x-data-grid";

import {
    Button,
    TextField,
    Card,
    CardContent,
    Typography,
    Divider,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar,
    Alert
} from "@mui/material";

import SearchItem from "./SearchItem";
import api from "./services/api";

const MAX_INVOICE_ITEMS = 5;


class SalesItemPage extends React.Component {

    constructor(props) {
        super(props);

        // Normalize previously selected quantities.
        // Every selected item must have a valid quantity of at least 1.
        const initialItems = (this.props.salesData.items || []).map(
            (item) => {
                const parsedQuantity = Number(item.quantity);

                const quantity =
                    Number.isFinite(parsedQuantity) && parsedQuantity >= 1
                        ? parsedQuantity
                        : 1;

                return {
                    ...item,
                    quantity,
                    amount: quantity * Number(item.rate || 0)
                };
            }
        );

        // Keep temporary input values separate from actual transaction data.
        const quantityInputs = {};

        initialItems.forEach((item) => {
            quantityInputs[item.itemCode] = String(item.quantity);
        });

        this.state = {
            itemCode: "",
            searchResults: [],
            selectedItems: initialItems,
            quantityInputs,

            openSearchDialog: false,

            inventoryMap: {},
            inventoryLoaded: false,

            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "error"
        };
    }


    componentDidMount() {
        this.loadInventory();
    }


    // =================================================
    // SHOW SNACKBAR
    // =================================================

    showSnackbar = (message, severity = "error") => {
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


    // =================================================
    // LOAD INVENTORY
    // =================================================

    loadInventory = () => {
        this.loadItemsWithStock()
            .then((result) => {
                const inventoryMap = result.inventoryMap;

                this.setState((previousState) => {
                    const updatedSelectedItems =
                        previousState.selectedItems.map(
                            (selectedItem) => {
                                const availableQuantity =
                                    inventoryMap[
                                    Number(selectedItem.itemCode)
                                    ];

                                return {
                                    ...selectedItem,
                                    availableQuantity:
                                        availableQuantity !== undefined
                                            ? availableQuantity
                                            : 0
                                };
                            }
                        );

                    return {
                        inventoryMap,
                        inventoryLoaded: true,
                        selectedItems: updatedSelectedItems
                    };
                });
            })
            .catch((error) => {
                console.error(
                    "Error loading inventory:",
                    error
                );

                this.setState({
                    inventoryLoaded: false
                });

                this.showSnackbar(
                    "Unable to load inventory information.",
                    "error"
                );
            });
    };


    // =================================================
    // ENRICH ITEM WITH INVENTORY
    // =================================================

    addInventoryQuantity = (item) => {
        const availableQuantity =
            this.state.inventoryMap[item.itemCode];

        return {
            ...item,
            id: item.itemCode,
            availableQuantity:
                availableQuantity !== undefined
                    ? availableQuantity
                    : Number(item.availableQuantity || 0)
        };
    };


    // =================================================
    // SEARCH ITEM BY ITEM CODE
    // =================================================

    handleItemCodeBlur = () => {
        const itemCode = this.state.itemCode;

        if (!itemCode) {
            return;
        }

        if (!this.state.inventoryLoaded) {
            this.loadInventory();

            this.showSnackbar(
                "Inventory information is still loading. Please try again.",
                "error"
            );

            return;
        }

        this.loadItemsWithStock()
            .then((result) => {
                const item = result.mergedItems.find(
                    (currentItem) =>
                        Number(currentItem.itemCode) === Number(itemCode)
                );

                if (!item) {
                    this.showSnackbar(
                        "Item not found.",
                        "error"
                    );
                    return;
                }

                this.setState({
                    inventoryMap: result.inventoryMap,
                    inventoryLoaded: true
                }, () => {
                    this.selectItem(item);
                });
            })
            .catch((error) => {
                console.error(
                    "Item lookup error:",
                    error
                );

                this.showSnackbar(
                    "Unable to find item.",
                    "error"
                );
            });
    };


    // =================================================
    // LOAD ALL ITEMS
    // =================================================

    loadAllItems = () => {
        this.loadItemsWithStock()
            .then((result) => {
                console.log(
                    "MERGED ITEMS WITH STOCK:",
                    result.mergedItems
                );

                this.setState({
                    searchResults: result.mergedItems,
                    inventoryMap: result.inventoryMap,
                    inventoryLoaded: true
                });
            })
            .catch((error) => {
                console.error(
                    "Error loading items with stock:",
                    error
                );

                this.showSnackbar(
                    "Unable to load items and inventory.",
                    "error"
                );
            });
    };


    // =================================================
    // LOAD ITEMS + INVENTORY
    // =================================================

    loadItemsWithStock = () => {
        return api.get("/item/getAllItems")
            .then((itemResponse) => {
                const items = itemResponse.data || [];

                return api.get("/inventory/items-with-stock")
                    .then((inventoryResponse) => {
                        const inventoryItems =
                            inventoryResponse.data || [];

                        const inventoryMap = {};

                        inventoryItems.forEach((inventoryItem) => {
                            inventoryMap[
                                Number(inventoryItem.itemCode)
                            ] = Number(
                                inventoryItem.availableQuantity
                            ) || 0;
                        });

                        const mergedItems = items.map((item) => {
                            const availableQuantity =
                                inventoryMap[Number(item.itemCode)];

                            return {
                                ...item,
                                id: item.itemCode,
                                availableQuantity:
                                    availableQuantity !== undefined
                                        ? availableQuantity
                                        : 0
                            };
                        });

                        return {
                            mergedItems,
                            inventoryMap
                        };
                    });
            });
    };


    // =================================================
    // OPEN ITEM SEARCH
    // =================================================

    openItemSearch = () => {
        this.loadAllItems();

        this.setState({
            openSearchDialog: true
        });
    };


    closeItemSearch = () => {
        this.setState({
            openSearchDialog: false
        });
    };


    // =================================================
    // HANDLE SEARCH RESULTS
    // =================================================

    handleSearchResults = (results) => {
        this.loadItemsWithStock()
            .then((result) => {
                const stockMap = result.inventoryMap;

                const formattedResults = (results || []).map(
                    (item) => {
                        const availableQuantity =
                            stockMap[Number(item.itemCode)];

                        return {
                            ...item,
                            id: item.itemCode,
                            availableQuantity:
                                availableQuantity !== undefined
                                    ? availableQuantity
                                    : 0
                        };
                    }
                );

                this.setState({
                    searchResults: formattedResults,
                    inventoryMap: stockMap,
                    inventoryLoaded: true
                });
            })
            .catch((error) => {
                console.error(
                    "Error loading inventory for search results:",
                    error
                );
            });
    };


    // =================================================
    // SELECT BUTTON
    // =================================================

    renderSelectButton = (params) => {
        return (
            <Button
                variant="contained"
                size="small"
                onClick={() => this.selectItem(params.row)}
            >
                Select
            </Button>
        );
    };


    // =================================================
    // SELECT ITEM
    // =================================================

    selectItem = (item) => {

        if (!this.state.inventoryLoaded) {
            this.showSnackbar(
                "Unable to verify inventory. Please try again.",
                "error"
            );
            return;
        }

        if (
            this.state.selectedItems.length >= MAX_INVOICE_ITEMS
        ) {
            this.showSnackbar(
                `An invoice can contain a maximum of ${MAX_INVOICE_ITEMS} items.`,
                "error"
            );
            return;
        }

        const availableQuantity = Number(
            item.availableQuantity !== undefined
                ? item.availableQuantity
                : this.state.inventoryMap[item.itemCode] || 0
        );

        if (availableQuantity <= 0) {
            this.showSnackbar(
                "Cannot be added. Insufficient inventory.",
                "error"
            );
            return;
        }

        const alreadySelected =
            this.state.selectedItems.some(
                (selectedItem) =>
                    Number(selectedItem.itemCode) ===
                    Number(item.itemCode)
            );

        if (alreadySelected) {
            this.showSnackbar(
                "This item has already been selected.",
                "error"
            );
            return;
        }

        const newItem = {
            itemCode: item.itemCode,
            itemName: item.itemName,
            unitOfMeasure: item.unitOfMeasure,
            hsn: item.hsn,
            quantity: 1,
            rate: Number(item.itemRate),
            gstPer: Number(item.gstPer),
            amount: Number(item.itemRate),
            availableQuantity
        };

        this.setState((previousState) => ({
            selectedItems: [
                ...previousState.selectedItems,
                newItem
            ],

            quantityInputs: {
                ...previousState.quantityInputs,
                [item.itemCode]: "1"
            },

            itemCode: item.itemCode,
            openSearchDialog: false
        }));
    };


    // =================================================
    // QUANTITY CHANGE
    // =================================================

    handleQuantityChange = (itemCode, quantityInput) => {

        const selectedItem =
            this.state.selectedItems.find(
                (item) =>
                    Number(item.itemCode) === Number(itemCode)
            );

        if (!selectedItem) {
            return;
        }

        /*
         * IMPORTANT:
         * When the user deletes the existing number, keep the
         * input temporarily blank.
         *
         * Do not change the actual transaction quantity to zero.
         */

        if (quantityInput === "") {

            this.setState((previousState) => ({
                quantityInputs: {
                    ...previousState.quantityInputs,
                    [itemCode]: ""
                }
            }));

            return;
        }

        const newQuantity = Number(quantityInput);

        /*
         * Reject zero, negative and invalid quantities.
         * The controlled input will retain the last valid value.
         */

        if (
            !Number.isFinite(newQuantity) ||
            newQuantity < 1
        ) {
            this.showSnackbar(
                "Quantity must be at least 1.",
                "error"
            );
            return;
        }

        const availableQuantity = Number(
            selectedItem.availableQuantity !== undefined
                ? selectedItem.availableQuantity
                : this.state.inventoryMap[selectedItem.itemCode] || 0
        );

        if (newQuantity > availableQuantity) {
            this.showSnackbar(
                `Insufficient inventory. Available quantity: ${availableQuantity}`,
                "error"
            );
            return;
        }

        const updatedItems =
            this.state.selectedItems.map((item) => {

                if (
                    Number(item.itemCode) === Number(itemCode)
                ) {
                    return {
                        ...item,
                        quantity: newQuantity,
                        amount:
                            newQuantity * Number(item.rate)
                    };
                }

                return item;
            });

        this.setState((previousState) => ({
            selectedItems: updatedItems,

            quantityInputs: {
                ...previousState.quantityInputs,
                [itemCode]: quantityInput
            }
        }));
    };


    // =================================================
    // QUANTITY FIELD BLUR
    // =================================================

    handleQuantityBlur = (itemCode) => {

        const selectedItem =
            this.state.selectedItems.find(
                (item) =>
                    Number(item.itemCode) === Number(itemCode)
            );

        if (!selectedItem) {
            return;
        }

        const inputValue =
            this.state.quantityInputs[itemCode];

        /*
         * If the user leaves the field empty, restore the
         * last valid transaction quantity.
         */

        if (
            inputValue === undefined ||
            inputValue === ""
        ) {
            this.setState((previousState) => ({
                quantityInputs: {
                    ...previousState.quantityInputs,
                    [itemCode]: String(selectedItem.quantity)
                }
            }));
        }
    };


    // =================================================
    // RATE CHANGE
    // =================================================

    handleRateChange = (itemCode, rate) => {
        const newRate = Number(rate);

        const updatedItems =
            this.state.selectedItems.map((item) => {
                if (
                    Number(item.itemCode) === Number(itemCode)
                ) {
                    return {
                        ...item,
                        rate: newRate,
                        amount:
                            Number(item.quantity) * newRate
                    };
                }

                return item;
            });

        this.setState({
            selectedItems: updatedItems
        });
    };


    // =================================================
    // REMOVE ITEM
    // =================================================

    removeItem = (itemCode) => {

        const updatedItems =
            this.state.selectedItems.filter(
                (item) =>
                    Number(item.itemCode) !== Number(itemCode)
            );

        const updatedQuantityInputs = {
            ...this.state.quantityInputs
        };

        delete updatedQuantityInputs[itemCode];

        this.setState({
            selectedItems: updatedItems,
            quantityInputs: updatedQuantityInputs
        });
    };


    // =================================================
    // CALCULATE SUBTOTAL
    // =================================================

    calculateSubtotal = () => {

        let subtotal = 0;

        this.state.selectedItems.forEach((item) => {
            subtotal +=
                Number(item.quantity) * Number(item.rate);
        });

        return subtotal;
    };


    // =================================================
    // HANDLE NEXT
    // =================================================

    handleNext = () => {

        if (this.state.selectedItems.length < 1) {
            this.showSnackbar(
                "Please select at least one item.",
                "error"
            );
            return;
        }

        if (
            this.state.selectedItems.length > MAX_INVOICE_ITEMS
        ) {
            this.showSnackbar(
                `An invoice can contain a maximum of ${MAX_INVOICE_ITEMS} items. Remove the extra items before continuing.`,
                "error"
            );
            return;
        }

        for (const item of this.state.selectedItems) {

            const quantity = Number(item.quantity);

            const quantityInput =
                this.state.quantityInputs[item.itemCode];

            const availableQuantity = Number(
                item.availableQuantity !== undefined
                    ? item.availableQuantity
                    : this.state.inventoryMap[item.itemCode] || 0
            );

            if (
                quantityInput === "" ||
                quantity < 1 ||
                !Number.isFinite(quantity)
            ) {
                this.showSnackbar(
                    `Please enter a valid quantity for item ${item.itemCode}.`,
                    "error"
                );
                return;
            }

            if (quantity > availableQuantity) {
                this.showSnackbar(
                    `Insufficient inventory for item ${item.itemCode}. Available quantity: ${availableQuantity}`,
                    "error"
                );
                return;
            }
        }

        const inventoryRequest = {
            transactionId: this.props.salesData.transactionId,

            items: this.state.selectedItems.map((item) => ({
                itemCode: item.itemCode,
                quantity: item.quantity
            }))
        };

        api.post(
            "/inventory/validate",
            inventoryRequest
        )
            .then(() => {

                this.props.saveStepAndNext(
                    {
                        items: this.state.selectedItems
                    },
                    {
                        items: this.state.selectedItems
                    }
                );

            })
            .catch((error) => {

                console.error(
                    "Inventory validation failed:",
                    error
                );

                let message = "Unable to validate inventory.";

                if (
                    error.response &&
                    error.response.data
                ) {
                    if (
                        typeof error.response.data === "string"
                    ) {
                        message = error.response.data;
                    } else if (error.response.data.message) {
                        message = error.response.data.message;
                    }
                }

                this.showSnackbar(message, "error");

            });
    };


    // =================================================
    // RENDER
    // =================================================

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
                width: 100
            },
            {
                field: "hsn",
                headerName: "HSN",
                width: 140
            },
            {
                field: "itemRate",
                headerName: "Rate",
                width: 120
            },
            {
                field: "gstPer",
                headerName: "GST %",
                width: 100
            },
            {
                field: "availableQuantity",
                headerName: "Available Qty",
                width: 140,
                renderCell: (params) => {
                    const quantity = Number(params.value || 0);
                    return <span>{quantity}</span>;
                }
            },
            {
                field: "select",
                headerName: "Action",
                width: 120,
                sortable: false,
                filterable: false,
                renderCell: this.renderSelectButton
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
                    Select items and enter the transaction
                    quantity and rate. An invoice must contain
                    1 to 5 items.
                </Typography>


                {/* ITEM SEARCH CARD */}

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
                                alignItems: "center"
                            }}
                        >

                            <TextField
                                label="Item Code"
                                type="number"
                                size="small"
                                value={this.state.itemCode}
                                onChange={(event) =>
                                    this.setState({
                                        itemCode: event.target.value
                                    })
                                }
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


                {/* SELECTED ITEMS */}

                <Card
                    elevation={0}
                    style={{
                        marginTop: "20px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px"
                    }}
                >

                    <CardContent>

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "10px"
                            }}
                        >

                            <Typography
                                variant="h6"
                                style={{
                                    fontWeight: 600,
                                    color: "#1e293b"
                                }}
                            >
                                Selected Items
                            </Typography>

                            <Typography
                                variant="body2"
                                style={{
                                    color:
                                        this.state.selectedItems.length >= MAX_INVOICE_ITEMS
                                            ? "#b91c1c"
                                            : "#64748b",
                                    fontWeight: 600
                                }}
                            >
                                {this.state.selectedItems.length} / {MAX_INVOICE_ITEMS} items
                            </Typography>

                        </div>

                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px"
                            }}
                        />

                        {this.state.selectedItems.length === 0 ? (

                            <Typography
                                variant="body2"
                                style={{
                                    color: "#64748b",
                                    padding: "20px 0"
                                }}
                            >
                                No items selected yet. Select at least
                                one item to continue.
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

                                        {this.state.selectedItems.map(
                                            (item) => (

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
                                                            value={
                                                                this.state.quantityInputs[item.itemCode] !== undefined
                                                                    ? this.state.quantityInputs[item.itemCode]
                                                                    : String(item.quantity)
                                                            }
                                                            inputProps={{
                                                                min: 1,
                                                                step: 1,
                                                                max:
                                                                    item.availableQuantity !== undefined
                                                                        ? item.availableQuantity
                                                                        : undefined,

                                                                // Prevent mouse-wheel and trackpad quantity changes.
                                                                // Blur the input without preventing normal page scrolling.
                                                                onWheel: (event) => {
                                                                    event.currentTarget.blur();
                                                                },

                                                                // Prevent keyboard arrow keys from changing quantity.
                                                                // The actual spinner buttons remain functional.
                                                                onKeyDown: (event) => {
                                                                    if (
                                                                        event.key === "ArrowUp" ||
                                                                        event.key === "ArrowDown"
                                                                    ) {
                                                                        event.preventDefault();
                                                                    }
                                                                }
                                                            }}
                                                            onFocus={(event) => {
                                                                // Select the existing quantity when clicked.
                                                                event.target.select();
                                                            }}
                                                            onChange={(event) =>
                                                                this.handleQuantityChange(
                                                                    item.itemCode,
                                                                    event.target.value
                                                                )
                                                            }
                                                            onBlur={() =>
                                                                this.handleQuantityBlur(item.itemCode)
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
                                                            Number(item.quantity) *
                                                            Number(item.rate)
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

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        )}

                        {this.state.selectedItems.length > 0 && (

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

                        )}

                    </CardContent>

                </Card>


                {/* ITEM SEARCH DIALOG */}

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
                        sx={{
                            width: "100%"
                        }}
                    >
                        {this.state.snackbarMessage}
                    </Alert>

                </Snackbar>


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

            </div>
        );
    }


    // =================================================
    // TABLE HEADER STYLE
    // =================================================

    headerStyle = {
        textAlign: "left",
        padding: "12px 10px",
        backgroundColor: "#f8fafc",
        color: "#475569",
        fontSize: "13px",
        fontWeight: 600,
        borderBottom: "1px solid #e2e8f0"
    };


    // =================================================
    // TABLE CELL STYLE
    // =================================================

    cellStyle = {
        padding: "12px 10px",
        color: "#334155",
        fontSize: "14px",
        borderBottom: "1px solid #f1f5f9"
    };

}

export default SalesItemPage;
