import React from "react";
import "./Item.css";

import { DataGrid } from "@mui/x-data-grid";

import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";

import ReferenceDataService from "./ReferenceDataService";
import api from "./services/api";


class Item extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            items: [],

            openUpdateDialog: false,
            openDeleteDialog: false,
            openAddDialog: false,

            selectedItem: this.getEmptyItem(),

            validationErrors: this.getEmptyValidationErrors(),

            referenceData: {
                unitOfMeasure: []
            }
        };
    }


    componentDidMount() {

        this.loadReferenceData();

        if (
            !this.props.items ||
            this.props.items.length === 0
        ) {
            this.fetchAllItems();
        }
    }


    loadReferenceData = () => {

        ReferenceDataService
            .getReferenceData()

            .then((data) => {

                this.setState({
                    referenceData: {
                        unitOfMeasure: data.unitOfMeasure || []
                    }
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load reference data:",
                    error
                );

            });
    };


    getEmptyItem = () => ({

        itemCode: "",
        itemName: "",
        unitOfMeasure: "",
        hsn: "",
        itemRate: "",
        gstPer: ""

    });


    getEmptyValidationErrors = () => ({

        itemName: "",
        unitOfMeasure: "",
        hsn: "",
        itemRate: "",
        gstPer: ""

    });


    fetchAllItems = () => {

        api
            .get("/item/getAllItems")

            .then((response) => {

                this.setState({
                    items: response.data
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to fetch items:",
                    error
                );

            });
    };


    handleAddItem = () => {

        this.setState({

            openAddDialog: true,

            selectedItem: this.getEmptyItem(),

            validationErrors: this.getEmptyValidationErrors()

        });
    };


    handleItemFieldChange = (field, value) => {

        const error = this.validateItemField(
            field,
            value
        );

        this.setState((previousState) => ({

            selectedItem: {
                ...previousState.selectedItem,
                [field]: value
            },

            validationErrors: {
                ...previousState.validationErrors,
                [field]: error
            }

        }));
    };


    validateItemField = (field, value) => {

        const fieldValue = value || "";

        switch (field) {

            case "itemName":

                if (
                    fieldValue &&
                    !/^[A-Za-z][A-Za-z0-9\s&.\-/]*$/.test(fieldValue)
                ) {

                    return "Item Name must start with an alphabet and can contain letters, numbers, spaces, &, ., - and /.";

                }

                return "";


            case "unitOfMeasure":

                return "";


            case "hsn":

                if (!/^[0-9]*$/.test(fieldValue)) {

                    return "Only numbers are allowed in HSN.";

                }

                if (fieldValue.length > 8) {

                    return "HSN cannot be more than 8 digits.";

                }

                return "";


            case "itemRate":

                if (!/^[0-9]*\.?[0-9]*$/.test(fieldValue)) {

                    return "Only numbers and one decimal point are allowed.";

                }

                if (
                    fieldValue !== "" &&
                    fieldValue !== "." &&
                    Number(fieldValue) < 0
                ) {

                    return "Item Rate cannot be negative.";

                }

                return "";


            case "gstPer":

                if (!/^[0-9]*\.?[0-9]*$/.test(fieldValue)) {

                    return "Only numbers and one decimal point are allowed for GST %.";

                }

                if (
                    fieldValue !== "" &&
                    fieldValue !== "." &&
                    Number(fieldValue) > 100
                ) {

                    return "GST Percentage cannot be more than 100.";

                }

                return "";


            default:

                return "";
        }
    };


    getItemValidationErrors = (
        item,
        checkRequired = false
    ) => {

        const errors = this.getEmptyValidationErrors();

        Object.keys(errors).forEach((field) => {

            errors[field] = this.validateItemField(
                field,
                item[field] || ""
            );

        });


        if (checkRequired) {

            if (
                !item.itemName ||
                !item.itemName.trim()
            ) {

                errors.itemName = "Item Name is required.";

            }


            if (
                !item.unitOfMeasure ||
                !item.unitOfMeasure.trim()
            ) {

                errors.unitOfMeasure = "Unit Of Measure is required.";

            }


            if (
                !item.hsn ||
                !item.hsn.trim()
            ) {

                errors.hsn = "HSN is required.";

            } else if (!/^[0-9]{4,8}$/.test(item.hsn)) {

                errors.hsn = "HSN must contain 4 to 8 digits.";

            }


            if (
                item.itemRate === "" ||
                item.itemRate === null ||
                item.itemRate === undefined
            ) {

                errors.itemRate = "Item Rate is required.";

            } else if (
                isNaN(Number(item.itemRate)) ||
                Number(item.itemRate) <= 0
            ) {

                errors.itemRate = "Item Rate must be a number greater than 0.";

            }


            if (
                item.gstPer === "" ||
                item.gstPer === null ||
                item.gstPer === undefined
            ) {

                errors.gstPer = "GST Percentage is required.";

            } else if (
                isNaN(Number(item.gstPer)) ||
                Number(item.gstPer) < 0 ||
                Number(item.gstPer) > 100
            ) {

                errors.gstPer = "GST Percentage must be between 0 and 100.";

            }

        }

        return errors;
    };


    hasValidationErrors = (errors) => {

        return Object.values(errors).some(
            (error) => Boolean(error)
        );
    };


    closeUpdateDialog = () => {

        this.setState({

            openUpdateDialog: false,

            validationErrors: this.getEmptyValidationErrors()

        });
    };


    closeAddDialog = () => {

        this.setState({

            openAddDialog: false,

            validationErrors: this.getEmptyValidationErrors()

        });
    };


    openDeleteConfirmation = () => {

        this.setState({
            openDeleteDialog: true
        });
    };


    closeDeleteConfirmation = () => {

        this.setState({
            openDeleteDialog: false
        });
    };


    renderTextFieldError = (field) => ({

        error: Boolean(
            this.state.validationErrors[field]
        ),

        helperText:
            this.state.validationErrors[field] || " "

    });


    getUnitOfMeasures = () => {

        return this.state.referenceData.unitOfMeasure.length > 0

            ? this.state.referenceData.unitOfMeasure

            : [
                "PCS",
                "KG",
                "GRAM",
                "LITRE",
                "METER",
                "BOX",
                "MM",
                "FEET"
            ];
    };


    renderItemFields = () => {

        const item = this.state.selectedItem;

        const unitOfMeasures = this.getUnitOfMeasures();

        return (

            <>

                <TextField
                    label="Item Name"
                    fullWidth
                    margin="normal"
                    value={item.itemName || ""}
                    onChange={(e) =>
                        this.handleItemFieldChange(
                            "itemName",
                            e.target.value
                        )
                    }
                    {...this.renderTextFieldError("itemName")}
                />


                <FormControl
                    fullWidth
                    margin="normal"
                    error={Boolean(
                        this.state.validationErrors.unitOfMeasure
                    )}
                >

                    <InputLabel>
                        Unit Of Measure
                    </InputLabel>


                    <Select
                        value={item.unitOfMeasure || ""}
                        label="Unit Of Measure"
                        onChange={(e) =>
                            this.handleItemFieldChange(
                                "unitOfMeasure",
                                e.target.value
                            )
                        }
                    >

                        {unitOfMeasures.map((uom) => (

                            <MenuItem
                                key={uom}
                                value={uom}
                            >
                                {uom}
                            </MenuItem>

                        ))}

                    </Select>


                    {this.state.validationErrors.unitOfMeasure && (

                        <div className="item-field-error">

                            {this.state.validationErrors.unitOfMeasure}

                        </div>

                    )}

                </FormControl>


                <TextField
                    label="HSN"
                    fullWidth
                    margin="normal"
                    value={item.hsn || ""}
                    onChange={(e) =>
                        this.handleItemFieldChange(
                            "hsn",
                            e.target.value
                        )
                    }
                    inputProps={{
                        maxLength: 8,
                        inputMode: "numeric"
                    }}
                    {...this.renderTextFieldError("hsn")}
                />


                <TextField
                    label="Item Rate"
                    fullWidth
                    margin="normal"
                    value={item.itemRate ?? ""}
                    onChange={(e) =>
                        this.handleItemFieldChange(
                            "itemRate",
                            e.target.value
                        )
                    }
                    inputProps={{
                        inputMode: "decimal"
                    }}
                    {...this.renderTextFieldError("itemRate")}
                />


                <TextField
                    label="GST Percentage"
                    fullWidth
                    margin="normal"
                    value={item.gstPer ?? ""}
                    onChange={(e) =>
                        this.handleItemFieldChange(
                            "gstPer",
                            e.target.value
                        )
                    }
                    inputProps={{
                        inputMode: "decimal"
                    }}
                    {...this.renderTextFieldError("gstPer")}
                />

            </>

        );
    };


    getLatestItems = () => {

        if (this.props.loadItems) {

            this.props.loadItems();

        } else {

            this.fetchAllItems();

        }
    };


    deleteItem = () => {

        api
            .delete(
                `/item/deleteItem/${this.state.selectedItem.itemCode}`
            )

            .then(() => {

                alert("Item Deleted Successfully");

                this.setState({

                    openDeleteDialog: false,

                    openUpdateDialog: false,

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.getLatestItems();

            })

            .catch((error) => {

                console.error("Unable to delete item:", error);

                const message =
                    error.response?.data?.message ||
                    "Unable to delete this item. Please check whether it is being used in existing transactions.";

                alert(message);

            });
    };


    updateItem = () => {

        const item = this.state.selectedItem;

        const validationErrors = this.getItemValidationErrors(
            item,
            true
        );

        this.setState({
            validationErrors
        });

        if (this.hasValidationErrors(validationErrors)) {

            alert(
                "Please correct the validation errors before updating the item."
            );

            return;
        }


        api
            .post(
                `/item/updateItemById/${item.itemCode}`,
                item,
                {
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            )

            .then(() => {

                alert("Item Updated Successfully");

                this.setState({

                    openUpdateDialog: false,

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.getLatestItems();

            })

            .catch((error) => {

                console.error("Unable to update item:", error);

                alert(
                    error.response?.data?.message ||
                    "Unable to update item. Please try again."
                );

            });
    };


    addItem = () => {

        const item = this.state.selectedItem;

        const validationErrors = this.getItemValidationErrors(
            item,
            true
        );

        this.setState({
            validationErrors
        });

        if (this.hasValidationErrors(validationErrors)) {

            alert(
                "Please correct the validation errors before adding the item."
            );

            return;
        }


        api
            .post(
                "/item/addItem",
                item,
                {
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            )

            .then(() => {

                alert("New Item Added Successfully");

                this.setState({

                    openAddDialog: false,

                    selectedItem: this.getEmptyItem(),

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.getLatestItems();

            })

            .catch((error) => {

                console.error("Unable to add item:", error);

                alert(
                    error.response?.data?.message ||
                    "Unable to add item. Please try again."
                );

            });
    };


    render() {

        return (

            <div className="item-container">

                <div className="table-card">

                    <div className="table-card-header">

                        <div>

                            <h2 className="inventory-title">
                                Items
                            </h2>

                            <p className="inventory-subtitle">
                                View and manage your item master records.
                            </p>

                        </div>


                        <Button
                            variant="contained"
                            disableElevation
                            className="item-primary-button add-item-button"
                            onClick={this.handleAddItem}
                        >
                            + Add Item
                        </Button>

                    </div>


                    <div className="inventory-content">

                        <DataGrid
                            rows={this.props.items || []}
                            columns={this.props.columns || []}
                            getRowId={(row) => row.itemCode}
                            pageSize={5}
                            autoHeight
                            rowHeight={58}
                            columnHeaderHeight={54}
                            onRowClick={(params) => {

                                this.setState({

                                    selectedItem: {
                                        ...params.row
                                    },

                                    openUpdateDialog: true,

                                    validationErrors:
                                        this.getItemValidationErrors(
                                            params.row
                                        )

                                });

                            }}
                            className="inventory-table"
                        />

                    </div>

                </div>


                {/* UPDATE ITEM DIALOG */}

                <Dialog
                    open={this.state.openUpdateDialog}
                    onClose={this.closeUpdateDialog}
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        className: "item-dialog-paper"
                    }}
                >

                    <DialogTitle className="item-dialog-title">
                        Update Item
                    </DialogTitle>


                    <DialogContent className="item-dialog-content">

                        {this.renderItemFields()}

                    </DialogContent>


                    <DialogActions className="item-dialog-actions">

                        <Button
                            className="item-danger-button"
                            color="error"
                            onClick={this.openDeleteConfirmation}
                        >
                            Delete
                        </Button>


                        <Button
                            className="item-secondary-button"
                            onClick={this.closeUpdateDialog}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disableElevation
                            className="item-primary-button"
                            onClick={this.updateItem}
                        >
                            Update
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ADD ITEM DIALOG */}

                <Dialog
                    open={this.state.openAddDialog}
                    onClose={this.closeAddDialog}
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        className: "item-dialog-paper"
                    }}
                >

                    <DialogTitle className="item-dialog-title">
                        Add New Item
                    </DialogTitle>


                    <DialogContent className="item-dialog-content">

                        {this.renderItemFields()}

                    </DialogContent>


                    <DialogActions className="item-dialog-actions">

                        <Button
                            className="item-secondary-button"
                            onClick={this.closeAddDialog}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disableElevation
                            className="item-primary-button"
                            onClick={this.addItem}
                        >
                            Add Item
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* DELETE CONFIRMATION DIALOG */}

                <Dialog
                    open={this.state.openDeleteDialog}
                    onClose={this.closeDeleteConfirmation}
                    maxWidth="xs"
                    fullWidth
                    PaperProps={{
                        className: "item-dialog-paper"
                    }}
                >

                    <DialogTitle className="item-dialog-title">
                        Confirm Delete
                    </DialogTitle>


                    <DialogContent className="item-delete-content">

                        Are you sure you want to delete this item?

                    </DialogContent>


                    <DialogActions className="item-dialog-actions">

                        <Button
                            className="item-secondary-button"
                            onClick={this.closeDeleteConfirmation}
                        >
                            Cancel
                        </Button>


                        <Button
                            color="error"
                            variant="contained"
                            disableElevation
                            className="item-delete-confirm-button"
                            onClick={this.deleteItem}
                        >
                            Yes, Delete
                        </Button>

                    </DialogActions>

                </Dialog>

            </div>

        );
    }
}


export default Item;