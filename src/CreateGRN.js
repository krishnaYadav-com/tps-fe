
import React from "react";
import api from "./services/api";

import {
    Box,
    Button,
    TextField,
    Typography,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar,
    Alert
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";
import { Add, Delete } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";


class CreateGRN extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            grnDate: new Date().toISOString().split("T")[0],
            supplierPartyCode: "",
            supplierInvoiceNo: "",
            supplierInvoiceDate: "",
            receivedBy: "Ananya Kulkarni",
            remarks: "",

            parties: [],
            itemsMaster: [],
            items: [],

            openConfirmDialog: false,
            snackbarOpen: false,
            snackbarMessage: "",
            snackbarSeverity: "success",

            loading: false
        };
    }


    componentDidMount() {
        this.loadParties();
        this.loadItems();
    }


    // ---------------------------------------------------
    // LOAD PARTY MASTER
    // ---------------------------------------------------

    loadParties = () => {

        api.get("/party/getAllParty")
            .then((response) => {

                console.log("Party data:", response.data);

                this.setState({
                    parties: Array.isArray(response.data)
                        ? response.data
                        : []
                });

            })
            .catch((error) => {

                console.error("Error loading parties:", error);

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to load Party Master."
                    ),
                    "error"
                );

            });
    };


    // ---------------------------------------------------
    // LOAD ITEM MASTER
    // ---------------------------------------------------

    loadItems = () => {

        api.get("/item/getAllItems")
            .then((response) => {

                console.log("Item data:", response.data);

                this.setState({
                    itemsMaster: Array.isArray(response.data)
                        ? response.data
                        : []
                });

            })
            .catch((error) => {

                console.error("Error loading items:", error);

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Unable to load Item Master."
                    ),
                    "error"
                );

            });
    };


    // ---------------------------------------------------
    // COMMON API ERROR MESSAGE
    // ---------------------------------------------------

    getErrorMessage = (error, defaultMessage) => {

        if (error.response && error.response.data) {

            if (typeof error.response.data === "string") {
                return error.response.data;
            }

            if (error.response.data.message) {
                return error.response.data.message;
            }
        }

        if (error.response?.status === 401) {
            return "Your session has expired or is no longer valid. Please log in again.";
        }

        if (error.response?.status === 403) {
            return "You do not have permission to perform this operation.";
        }

        return defaultMessage;
    };


    // ---------------------------------------------------
    // ADD ITEM ROW
    // ---------------------------------------------------

    handleAddItem = () => {

        const newItem = {
            id: Date.now(),
            itemCode: "",
            itemName: "",
            unitOfMeasure: "",
            hsn: "",
            quantity: 0,
            rejectedQty: 0,
            rate: 0,
            gstPer: 0,
            remarks: ""
        };

        this.setState((prevState) => ({
            items: [...prevState.items, newItem]
        }));
    };


    // ---------------------------------------------------
    // ITEM MASTER SELECTION
    // ---------------------------------------------------

    handleItemSelect = (rowId, itemCode) => {

        const selectedItem = this.state.itemsMaster.find(
            (item) => String(item.itemCode) === String(itemCode)
        );

        if (!selectedItem) {
            return;
        }

        this.setState((prevState) => ({
            items: prevState.items.map((item) =>
                item.id === rowId
                    ? {
                        ...item,
                        itemCode: selectedItem.itemCode,
                        itemName: selectedItem.itemName,
                        unitOfMeasure: selectedItem.unitOfMeasure,
                        hsn: selectedItem.hsn,
                        rate: selectedItem.itemRate,
                        gstPer: selectedItem.gstPer
                    }
                    : item
            )
        }));
    };


    // ---------------------------------------------------
    // ITEM FIELD CHANGE
    // ---------------------------------------------------

    handleItemChange = (rowId, field, value) => {

        this.setState((prevState) => ({
            items: prevState.items.map((item) =>
                item.id === rowId
                    ? {
                        ...item,
                        [field]: value
                    }
                    : item
            )
        }));
    };


    // ---------------------------------------------------
    // DELETE ITEM
    // ---------------------------------------------------

    handleDeleteItem = (rowId) => {

        this.setState((prevState) => ({
            items: prevState.items.filter(
                (item) => item.id !== rowId
            )
        }));
    };


    // ---------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------

    validateGRN = () => {

        const {
            grnDate,
            supplierPartyCode,
            supplierInvoiceNo,
            receivedBy,
            items
        } = this.state;

        if (!grnDate) {
            this.showSnackbar(
                "Please select GRN Date.",
                "error"
            );
            return false;
        }

        if (!supplierPartyCode) {
            this.showSnackbar(
                "Please select Supplier.",
                "error"
            );
            return false;
        }

        if (!supplierInvoiceNo.trim()) {
            this.showSnackbar(
                "Please enter Supplier Invoice No.",
                "error"
            );
            return false;
        }

        if (!receivedBy.trim()) {
            this.showSnackbar(
                "Please enter Received By.",
                "error"
            );
            return false;
        }

        if (items.length === 0) {
            this.showSnackbar(
                "Please add at least one item.",
                "error"
            );
            return false;
        }

        for (let i = 0; i < items.length; i++) {

            const item = items[i];

            if (!item.itemCode) {
                this.showSnackbar(
                    `Please select item in row ${i + 1}.`,
                    "error"
                );
                return false;
            }

            if (
                item.quantity === "" ||
                Number(item.quantity) <= 0
            ) {
                this.showSnackbar(
                    `Received quantity must be greater than 0 in row ${i + 1}.`,
                    "error"
                );
                return false;
            }

            if (
                item.rejectedQty === "" ||
                Number(item.rejectedQty) < 0
            ) {
                this.showSnackbar(
                    `Rejected quantity cannot be negative in row ${i + 1}.`,
                    "error"
                );
                return false;
            }

            if (Number(item.rejectedQty) > Number(item.quantity)) {
                this.showSnackbar(
                    `Rejected quantity cannot exceed received quantity in row ${i + 1}.`,
                    "error"
                );
                return false;
            }
        }

        return true;
    };


    // ---------------------------------------------------
    // OPEN CONFIRM DIALOG
    // ---------------------------------------------------

    handleSaveClick = () => {

        if (!this.validateGRN()) {
            return;
        }

        this.setState({
            openConfirmDialog: true
        });
    };


    // ---------------------------------------------------
    // SAVE GRN
    // ---------------------------------------------------

    handleConfirmSave = () => {

        this.setState({
            openConfirmDialog: false,
            loading: true
        });

        const requestData = {

            grnDate: this.state.grnDate,

            supplierPartyCode:
                Number(this.state.supplierPartyCode),

            supplierInvoiceNo:
                this.state.supplierInvoiceNo.trim(),

            supplierInvoiceDate:
                this.state.supplierInvoiceDate || null,

            receivedBy:
                this.state.receivedBy.trim(),

            remarks:
                this.state.remarks.trim(),

            items: this.state.items.map((item) => ({
                itemCode: Number(item.itemCode),
                quantity: Number(item.quantity),
                rejectedQty: Number(item.rejectedQty),
                rate: Number(item.rate),
                remarks: item.remarks || ""
            }))
        };


        api.post("/grn/addGRN", requestData)

            .then((response) => {

                console.log("GRN creation response:", response.data);

                this.setState({
                    loading: false
                });

                this.showSnackbar(
                    "GRN created successfully.",
                    "success"
                );

                setTimeout(() => {
                    this.props.navigate("/grn");
                }, 1000);

            })

            .catch((error) => {

                console.error("GRN creation error:", error);

                this.setState({
                    loading: false
                });

                this.showSnackbar(
                    this.getErrorMessage(
                        error,
                        "Failed to create GRN."
                    ),
                    "error"
                );

            });
    };


    // ---------------------------------------------------
    // SNACKBAR
    // ---------------------------------------------------

    showSnackbar = (message, severity) => {

        this.setState({
            snackbarOpen: true,
            snackbarMessage: message,
            snackbarSeverity: severity
        });
    };


    handleSnackbarClose = () => {

        this.setState({
            snackbarOpen: false
        });
    };


    render() {

        const {
            grnDate,
            supplierPartyCode,
            supplierInvoiceNo,
            supplierInvoiceDate,
            receivedBy,
            remarks,
            parties,
            itemsMaster,
            items,
            openConfirmDialog,
            snackbarOpen,
            snackbarMessage,
            snackbarSeverity,
            loading
        } = this.state;


        // ---------------------------------------------------
        // ITEM GRID COLUMNS
        // ---------------------------------------------------

        const itemColumns = [

            {
                field: "itemCode",
                headerName: "Item",
                flex: 1.4,
                minWidth: 180,

                renderCell: (params) => (

                    <FormControl
                        fullWidth
                        size="small"
                    >

                        <Select
                            value={params.row.itemCode || ""}
                            displayEmpty
                            onChange={(event) =>
                                this.handleItemSelect(
                                    params.row.id,
                                    event.target.value
                                )
                            }
                        >

                            <MenuItem value="">
                                Select Item
                            </MenuItem>

                            {itemsMaster.map((item) => (

                                <MenuItem
                                    key={item.itemCode}
                                    value={item.itemCode}
                                >
                                    {String(item.itemCode).padStart(6, "0")} - {item.itemName}
                                </MenuItem>

                            ))}

                        </Select>

                    </FormControl>
                )
            },


            {
                field: "itemName",
                headerName: "Item Name",
                flex: 1.2,
                minWidth: 150
            },


            {
                field: "unitOfMeasure",
                headerName: "UOM",
                flex: 0.7,
                minWidth: 90
            },


            {
                field: "quantity",
                headerName: "Received Qty",
                flex: 0.9,
                minWidth: 120,

                renderCell: (params) => (

                    <TextField
                        type="number"
                        size="small"
                        fullWidth
                        value={params.row.quantity}
                        onChange={(event) =>
                            this.handleItemChange(
                                params.row.id,
                                "quantity",
                                event.target.value
                            )
                        }
                        inputProps={{
                            min: 0
                        }}
                    />

                )
            },


            {
                field: "rejectedQty",
                headerName: "Rejected Qty",
                flex: 0.9,
                minWidth: 120,

                renderCell: (params) => (

                    <TextField
                        type="number"
                        size="small"
                        fullWidth
                        value={params.row.rejectedQty}
                        onChange={(event) =>
                            this.handleItemChange(
                                params.row.id,
                                "rejectedQty",
                                event.target.value
                            )
                        }
                        inputProps={{
                            min: 0
                        }}
                    />

                )
            },


            {
                field: "rate",
                headerName: "Rate",
                flex: 0.8,
                minWidth: 100
            },


            {
                field: "gstPer",
                headerName: "GST %",
                flex: 0.7,
                minWidth: 90
            },


            {
                field: "remarks",
                headerName: "Remarks",
                flex: 1.1,
                minWidth: 140,

                renderCell: (params) => (

                    <TextField
                        size="small"
                        fullWidth
                        value={params.row.remarks}
                        onChange={(event) =>
                            this.handleItemChange(
                                params.row.id,
                                "remarks",
                                event.target.value
                            )
                        }
                    />

                )
            },


            {
                field: "action",
                headerName: "Action",
                flex: 0.6,
                minWidth: 90,
                sortable: false,

                renderCell: (params) => (

                    <Button
                        color="error"
                        onClick={() =>
                            this.handleDeleteItem(params.row.id)
                        }
                    >
                        <Delete />
                    </Button>

                )
            }
        ];


        return (

            <Box
                sx={{
                    padding: "30px",
                    backgroundColor: "#f7f7f7",
                    minHeight: "100vh"
                }}
            >

                {/* PAGE TITLE */}

                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: "bold",
                        marginBottom: "30px"
                    }}
                >
                    Create Goods Receipt Note
                </Typography>


                {/* GRN DETAILS */}

                <Box
                    sx={{
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "25px",
                        backgroundColor: "#fff",
                        marginBottom: "32px"
                    }}
                >

                    <Typography
                        variant="h5"
                        sx={{
                            fontWeight: "bold",
                            marginBottom: "28px"
                        }}
                    >
                        GRN Details
                    </Typography>


                    {/* HEADER FIELDS */}

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns:
                                "1fr 1.5fr 1.4fr 1.4fr 1.3fr 1.3fr",
                            gap: "20px",
                            alignItems: "start",

                            "@media (max-width: 1200px)": {
                                gridTemplateColumns: "repeat(3, 1fr)"
                            },

                            "@media (max-width: 700px)": {
                                gridTemplateColumns: "1fr"
                            }
                        }}
                    >

                        {/* GRN DATE */}

                        <TextField
                            fullWidth
                            type="date"
                            label="GRN Date"
                            value={grnDate}
                            onChange={(event) =>
                                this.setState({
                                    grnDate: event.target.value
                                })
                            }
                            slotProps={{
                                inputLabel: {
                                    shrink: true
                                }
                            }}
                        />


                        {/* SUPPLIER */}

                        <FormControl
                            fullWidth
                            sx={{
                                minWidth: "180px"
                            }}
                        >

                            <InputLabel id="supplier-label">
                                Supplier Name
                            </InputLabel>

                            <Select
                                labelId="supplier-label"
                                value={supplierPartyCode}
                                label="Supplier Name"
                                onChange={(event) =>
                                    this.setState({
                                        supplierPartyCode: event.target.value
                                    })
                                }
                            >

                                {parties.map((party) => (

                                    <MenuItem
                                        key={party.partyCode}
                                        value={party.partyCode}
                                    >
                                        {party.partyName}
                                    </MenuItem>

                                ))}

                            </Select>

                        </FormControl>


                        {/* SUPPLIER INVOICE NO */}

                        <TextField
                            fullWidth
                            label="Supplier Invoice No."
                            value={supplierInvoiceNo}
                            onChange={(event) =>
                                this.setState({
                                    supplierInvoiceNo: event.target.value
                                })
                            }
                        />


                        {/* SUPPLIER INVOICE DATE */}

                        <TextField
                            fullWidth
                            type="date"
                            label="Supplier Invoice Date"
                            value={supplierInvoiceDate}
                            onChange={(event) =>
                                this.setState({
                                    supplierInvoiceDate: event.target.value
                                })
                            }
                            slotProps={{
                                inputLabel: {
                                    shrink: true
                                }
                            }}
                        />


                        {/* RECEIVED BY */}

                        <TextField
                            fullWidth
                            label="Received By"
                            value={receivedBy}
                            onChange={(event) =>
                                this.setState({
                                    receivedBy: event.target.value
                                })
                            }
                        />


                        {/* REMARKS */}

                        <TextField
                            fullWidth
                            label="Remarks"
                            multiline
                            minRows={2}
                            value={remarks}
                            onChange={(event) =>
                                this.setState({
                                    remarks: event.target.value
                                })
                            }
                        />

                    </Box>

                </Box>


                {/* ITEM RECEIPT DETAILS */}

                <Box
                    sx={{
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "25px",
                        backgroundColor: "#fff"
                    }}
                >

                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "25px"
                        }}
                    >

                        <Typography
                            variant="h5"
                            sx={{
                                fontWeight: "bold"
                            }}
                        >
                            Item Receipt Details
                        </Typography>


                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={this.handleAddItem}
                        >
                            ADD ITEM
                        </Button>

                    </Box>


                    {/* ITEM GRID */}

                    <Box
                        sx={{
                            width: "100%"
                        }}
                    >

                        <DataGrid
                            rows={items}
                            columns={itemColumns}
                            getRowId={(row) => row.id}
                            autoHeight
                            disableRowSelectionOnClick
                            hideFooterPagination
                            sx={{
                                width: "100%",

                                "& .MuiDataGrid-columnHeaders": {
                                    backgroundColor: "#fafafa",
                                    fontWeight: "bold"
                                },

                                "& .MuiDataGrid-cell": {
                                    display: "flex",
                                    alignItems: "center"
                                }
                            }}
                        />

                    </Box>


                    {/* SAVE BUTTON */}

                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginTop: "25px"
                        }}
                    >

                        <Button
                            variant="contained"
                            onClick={this.handleSaveClick}
                            disabled={loading}
                        >
                            {loading ? "Saving..." : "SAVE GRN"}
                        </Button>

                    </Box>

                </Box>


                {/* CONFIRM DIALOG */}

                <Dialog
                    open={openConfirmDialog}
                    onClose={() =>
                        this.setState({
                            openConfirmDialog: false
                        })
                    }
                >

                    <DialogTitle>
                        Confirm GRN
                    </DialogTitle>

                    <DialogContent>
                        Are you sure you want to create this
                        Goods Receipt Note?
                    </DialogContent>

                    <DialogActions>

                        <Button
                            onClick={() =>
                                this.setState({
                                    openConfirmDialog: false
                                })
                            }
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            onClick={this.handleConfirmSave}
                            disabled={loading}
                        >
                            Confirm
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* SNACKBAR */}

                <Snackbar
                    open={snackbarOpen}
                    autoHideDuration={4000}
                    onClose={this.handleSnackbarClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "center"
                    }}
                >

                    <Alert
                        onClose={this.handleSnackbarClose}
                        severity={snackbarSeverity}
                        sx={{ width: "100%" }}
                    >
                        {snackbarMessage}
                    </Alert>

                </Snackbar>

            </Box>
        );
    }
}


// ---------------------------------------------------
// NAVIGATION WRAPPER
// ---------------------------------------------------

function CreateGRNWithNavigation() {

    const navigate = useNavigate();

    return (
        <CreateGRN
            navigate={navigate}
        />
    );
}


export default CreateGRNWithNavigation;
