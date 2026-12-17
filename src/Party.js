import React from "react";

import "./Item.css";

import { DataGrid } from "@mui/x-data-grid";

import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";

import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";

import RefreshIcon from "@mui/icons-material/Refresh";

import ReferenceDataService from "./ReferenceDataService";
import api from "./services/api";


const FALLBACK_STATES = [
    { stateCode: "01", stateValue: "Jammu and Kashmir" },
    { stateCode: "02", stateValue: "Himachal Pradesh" },
    { stateCode: "03", stateValue: "Punjab" },
    { stateCode: "04", stateValue: "Chandigarh" },
    { stateCode: "05", stateValue: "Uttarakhand" },
    { stateCode: "06", stateValue: "Haryana" },
    { stateCode: "07", stateValue: "Delhi" },
    { stateCode: "08", stateValue: "Rajasthan" },
    { stateCode: "09", stateValue: "Uttar Pradesh" },
    { stateCode: "10", stateValue: "Bihar" },
    { stateCode: "11", stateValue: "Sikkim" },
    { stateCode: "12", stateValue: "Arunachal Pradesh" },
    { stateCode: "13", stateValue: "Nagaland" },
    { stateCode: "14", stateValue: "Manipur" },
    { stateCode: "15", stateValue: "Mizoram" },
    { stateCode: "16", stateValue: "Tripura" },
    { stateCode: "17", stateValue: "Meghalaya" },
    { stateCode: "18", stateValue: "Assam" },
    { stateCode: "19", stateValue: "West Bengal" },
    { stateCode: "20", stateValue: "Jharkhand" },
    { stateCode: "21", stateValue: "Odisha" },
    { stateCode: "22", stateValue: "Chhattisgarh" },
    { stateCode: "23", stateValue: "Madhya Pradesh" },
    { stateCode: "24", stateValue: "Gujarat" },
    {
        stateCode: "26",
        stateValue: "Dadra and Nagar Haveli and Daman and Diu"
    },
    { stateCode: "27", stateValue: "Maharashtra" },
    { stateCode: "29", stateValue: "Karnataka" },
    { stateCode: "30", stateValue: "Goa" },
    { stateCode: "31", stateValue: "Lakshadweep" },
    { stateCode: "32", stateValue: "Kerala" },
    { stateCode: "33", stateValue: "Tamil Nadu" },
    { stateCode: "34", stateValue: "Puducherry" },
    {
        stateCode: "35",
        stateValue: "Andaman and Nicobar Islands"
    },
    { stateCode: "36", stateValue: "Telangana" },
    { stateCode: "37", stateValue: "Andhra Pradesh" },
    { stateCode: "38", stateValue: "Ladakh" },
    { stateCode: "97", stateValue: "Other Territory" },
    { stateCode: "99", stateValue: "Other Country" }
];

const FALLBACK_PAYMENT_TERMS = [
    "Advance",
    "Against Delivery",
    "30 Days",
    "45 Days"
];

const FALLBACK_FREIGHT_TERMS = [
    "To Pay",
    "Paid"
];


class Party extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            parties: Array.isArray(props.parties)
                ? props.parties
                : [],

            openUpdateDialog: false,
            openDeleteDialog: false,
            openAddDialog: false,

            selectedParty: this.getEmptyParty(),

            validationErrors: this.getEmptyValidationErrors(),

            referenceData: {
                states: FALLBACK_STATES,
                paymentTerms: FALLBACK_PAYMENT_TERMS,
                freight: FALLBACK_FREIGHT_TERMS
            }

        };
    }


    componentDidMount() {

        this.loadReferenceData();

    }


    // =====================================================
    // EMPTY PARTY MODEL
    // =====================================================

    getEmptyParty = () => ({

        partyCode: "",
        partyName: "",
        partyAddress: "",
        contactNo: "",
        emailId: "",
        partyState: "",
        gstNo: "",
        bankAccountNo: "",
        ifscCode: "",
        paymentTerms: "",
        freightTerms: ""

    });


    getEmptyValidationErrors = () => ({

        partyName: "",
        partyAddress: "",
        contactNo: "",
        emailId: "",
        partyState: "",
        gstNo: "",
        bankAccountNo: "",
        ifscCode: "",
        paymentTerms: "",
        freightTerms: ""

    });


    // =====================================================
    // REFERENCE DATA HELPERS
    // =====================================================

    normalizeKey = (value) => {

        return String(value || "")
            .toLowerCase()
            .replace(/[_\s-]/g, "");

    };


    getObjectValue = (object, possibleNames) => {

        if (!object || typeof object !== "object") {
            return undefined;
        }

        const wantedNames = possibleNames.map(
            (name) => this.normalizeKey(name)
        );

        const entry = Object.entries(object).find(
            ([key]) => wantedNames.includes(
                this.normalizeKey(key)
            )
        );

        return entry ? entry[1] : undefined;

    };


    getReferenceSources = (response) => {

        const sources = [];

        const addSource = (value) => {

            if (
                value &&
                typeof value === "object" &&
                !sources.includes(value)
            ) {
                sources.push(value);
            }

        };

        addSource(response);
        addSource(response?.data);
        addSource(response?.data?.data);
        addSource(response?.result);
        addSource(response?.references);
        addSource(response?.referenceData);

        addSource(response?.data?.result);
        addSource(response?.data?.references);
        addSource(response?.data?.referenceData);
        addSource(response?.data?.payload);

        return sources;

    };


    findReferenceList = (response, possibleNames) => {

        const wantedNames = possibleNames.map(
            (name) => this.normalizeKey(name)
        );

        const sources = this.getReferenceSources(response);

        for (const source of sources) {

            if (Array.isArray(source)) {
                continue;
            }

            const entry = Object.entries(source).find(
                ([key, value]) =>

                    wantedNames.includes(
                        this.normalizeKey(key)
                    ) &&

                    (
                        Array.isArray(value) ||
                        (
                            value &&
                            typeof value === "object"
                        )
                    )
            );

            if (entry) {
                return entry[1];
            }

        }

        return [];

    };


    normalizeList = (rawList) => {

        if (Array.isArray(rawList)) {
            return rawList;
        }

        if (!rawList || typeof rawList !== "object") {
            return [];
        }

        if (Array.isArray(rawList.content)) {
            return rawList.content;
        }

        if (Array.isArray(rawList.items)) {
            return rawList.items;
        }

        if (Array.isArray(rawList.values)) {
            return rawList.values;
        }

        return Object.entries(rawList).map(
            ([key, value]) => {

                if (
                    typeof value === "string" ||
                    typeof value === "number"
                ) {
                    return {
                        code: key,
                        value: String(value)
                    };
                }

                return value;

            }
        );

    };


    normalizeStates = (rawStates) => {

        return this.normalizeList(rawStates)

            .map((state, index) => {

                if (typeof state === "string") {

                    return {
                        stateCode: String(index + 1),
                        stateValue: state.trim()
                    };

                }

                if (!state || typeof state !== "object") {
                    return null;
                }

                const stateValue = this.getObjectValue(
                    state,
                    [
                        "stateValue",
                        "stateName",
                        "state_name",
                        "name",
                        "value",
                        "label",
                        "description",
                        "referenceValue",
                        "refValue"
                    ]
                );

                const stateCode = this.getObjectValue(
                    state,
                    [
                        "stateCode",
                        "state_code",
                        "code",
                        "id",
                        "key"
                    ]
                );

                if (
                    stateValue === undefined ||
                    stateValue === null ||
                    String(stateValue).trim() === ""
                ) {
                    return null;
                }

                return {

                    ...state,

                    stateCode:
                        stateCode === undefined ||
                        stateCode === null
                            ? String(index + 1)
                            : String(stateCode),

                    stateValue: String(stateValue).trim()

                };

            })

            .filter(Boolean);

    };


    normalizeTextOptions = (rawOptions) => {

        return this.normalizeList(rawOptions)

            .map((option) => {

                if (
                    typeof option === "string" ||
                    typeof option === "number"
                ) {
                    return String(option).trim();
                }

                if (!option || typeof option !== "object") {
                    return "";
                }

                const value = this.getObjectValue(
                    option,
                    [
                        "value",
                        "label",
                        "name",
                        "description",
                        "referenceValue",
                        "refValue",
                        "termValue",
                        "termName",
                        "freightValue",
                        "freightName"
                    ]
                );

                return value === undefined || value === null
                    ? ""
                    : String(value).trim();

            })

            .filter(Boolean);

    };


    // =====================================================
    // LOAD REFERENCE DATA
    // =====================================================

    loadReferenceData = () => {

        ReferenceDataService.getReferenceData()

            .then((response) => {

                const rawStates = this.findReferenceList(
                    response,
                    [
                        "states",
                        "STATES",
                        "stateList",
                        "stateOptions",
                        "stateValues"
                    ]
                );

                const rawPaymentTerms = this.findReferenceList(
                    response,
                    [
                        "paymentTerms",
                        "PAYMENT_TERMS",
                        "paymentTerm",
                        "paymentTermsList",
                        "paymentTermOptions"
                    ]
                );

                const rawFreightTerms = this.findReferenceList(
                    response,
                    [
                        "freight",
                        "FREIGHT",
                        "freightTerms",
                        "FREIGHT_TERMS",
                        "freightOptions"
                    ]
                );

                const states = this.normalizeStates(rawStates);

                const paymentTerms =
                    this.normalizeTextOptions(rawPaymentTerms);

                const freight =
                    this.normalizeTextOptions(rawFreightTerms);


                this.setState({

                    referenceData: {

                        states: states.length
                            ? states
                            : FALLBACK_STATES,

                        paymentTerms: paymentTerms.length
                            ? paymentTerms
                            : FALLBACK_PAYMENT_TERMS,

                        freight: freight.length
                            ? freight
                            : FALLBACK_FREIGHT_TERMS

                    }

                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load reference data:",
                    error
                );

                this.setState({

                    referenceData: {
                        states: FALLBACK_STATES,
                        paymentTerms: FALLBACK_PAYMENT_TERMS,
                        freight: FALLBACK_FREIGHT_TERMS
                    }

                });

            });

    };


    // =====================================================
    // PARTY DATA
    // =====================================================

    fetchAllParty = () => {

        api.get("/party/getAllParty")

            .then((response) => {

                this.setState({
                    parties: Array.isArray(response.data)
                        ? response.data
                        : []
                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load Party Master:",
                    error
                );

            });

    };


    refreshParty = () => {

        if (typeof this.props.loadItems === "function") {

            this.props.loadItems();

        } else {

            this.fetchAllParty();

        }

    };


    // =====================================================
    // OPEN AND CLOSE DIALOGS
    // =====================================================

    handleAddParty = () => {

        this.setState({

            openAddDialog: true,

            selectedParty: this.getEmptyParty(),

            validationErrors: this.getEmptyValidationErrors()

        });

    };


    closeAddDialog = () => {

        this.setState({

            openAddDialog: false,

            validationErrors: this.getEmptyValidationErrors()

        });

    };


    closeUpdateDialog = () => {

        this.setState({

            openUpdateDialog: false,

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


    // =====================================================
    // FIELD CHANGE HANDLER
    // =====================================================

    handlePartyFieldChange = (field, value) => {

        let updatedValue = value;

        if (
            field === "gstNo" ||
            field === "ifscCode"
        ) {
            updatedValue = String(value || "").toUpperCase();
        }

        const error = this.validatePartyField(
            field,
            updatedValue
        );

        this.setState((previousState) => ({

            selectedParty: {
                ...previousState.selectedParty,
                [field]: updatedValue
            },

            validationErrors: {
                ...previousState.validationErrors,
                [field]: error
            }

        }));

    };


    // =====================================================
    // VALIDATION
    // =====================================================

    validatePartyField = (field, value) => {

        const fieldValue = String(value || "");

        if (fieldValue.trim() === "") {
            return "";
        }

        switch (field) {

            case "partyName":

                if (!/^[A-Za-z][A-Za-z\s&.-]*$/.test(fieldValue)) {

                    return (
                        "Only alphabets, spaces, &, . and - are allowed. " +
                        "The name must start with an alphabet."
                    );

                }

                return "";


            case "partyAddress":

                if (!/^[A-Za-z0-9\s,./#()&-]*$/.test(fieldValue)) {

                    return (
                        "Only letters, numbers, spaces and common " +
                        "address characters are allowed."
                    );

                }

                return "";


            case "contactNo":

                if (!/^[0-9]*$/.test(fieldValue)) {
                    return "Only numbers are allowed.";
                }

                if (fieldValue.length > 10) {
                    return "Contact Number cannot exceed 10 digits.";
                }

                return "";


            case "emailId":

                if (
                    !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
                        .test(fieldValue)
                ) {
                    return "Enter a valid Email ID.";
                }

                return "";


            case "partyState":

                if (!/^[A-Za-z\s&().-]+$/.test(fieldValue)) {
                    return "Enter a valid state name.";
                }

                return "";


            case "gstNo":

                if (!/^[0-9A-Z]*$/.test(fieldValue)) {
                    return "Only letters and numbers are allowed in GSTIN.";
                }

                if (fieldValue.length > 15) {
                    return "GSTIN cannot exceed 15 characters.";
                }

                if (
                    fieldValue.length === 15 &&
                    !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]{3}$/
                        .test(fieldValue)
                ) {
                    return "Invalid GSTIN format.";
                }

                return "";


            case "bankAccountNo":

                if (!/^[0-9]*$/.test(fieldValue)) {
                    return "Only numbers are allowed in Bank Account Number.";
                }

                return "";


            case "ifscCode":

                if (!/^[A-Z0-9]*$/.test(fieldValue)) {
                    return "Only letters and numbers are allowed in IFSC Code.";
                }

                if (fieldValue.length > 11) {
                    return "IFSC Code cannot exceed 11 characters.";
                }

                if (
                    fieldValue.length === 11 &&
                    !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(fieldValue)
                ) {
                    return "Invalid IFSC Code format.";
                }

                return "";


            case "paymentTerms":

                if (!/^[A-Za-z0-9\s-]*$/.test(fieldValue)) {
                    return "Enter valid Payment Terms.";
                }

                return "";


            case "freightTerms":

                if (!/^[A-Za-z0-9\s&./-]*$/.test(fieldValue)) {
                    return "Enter valid Freight Terms.";
                }

                return "";


            default:

                return "";

        }

    };


    getPartyValidationErrors = (
        party,
        checkRequired = false
    ) => {

        const errors = this.getEmptyValidationErrors();

        Object.keys(errors).forEach((field) => {

            errors[field] = this.validatePartyField(
                field,
                party[field] || ""
            );

        });


        if (checkRequired) {

            const requiredFields = [

                ["partyName", "Party Name"],
                ["partyAddress", "Party Address"],
                ["contactNo", "Contact Number"],
                ["emailId", "Email ID"],
                ["partyState", "Party State"],
                ["gstNo", "GSTIN Number"],
                ["bankAccountNo", "Bank Account Number"],
                ["ifscCode", "IFSC Code"],
                ["paymentTerms", "Payment Terms"],
                ["freightTerms", "Freight Terms"]

            ];


            requiredFields.forEach(([field, label]) => {

                if (
                    !party[field] ||
                    !String(party[field]).trim()
                ) {

                    errors[field] = `${label} is required.`;

                }

            });


            if (
                party.contactNo &&
                String(party.contactNo).length !== 10
            ) {

                errors.contactNo =
                    "Contact Number must contain exactly 10 digits.";

            }


            if (
                party.emailId &&
                !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
                    .test(party.emailId)
            ) {

                errors.emailId = "Enter a valid Email ID.";

            }


            if (
                party.gstNo &&
                !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]{3}$/
                    .test(String(party.gstNo).toUpperCase())
            ) {

                errors.gstNo =
                    "GSTIN must be a valid 15-character GSTIN.";

            }


            if (
                party.ifscCode &&
                !/^[A-Z]{4}0[A-Z0-9]{6}$/
                    .test(String(party.ifscCode).toUpperCase())
            ) {

                errors.ifscCode =
                    "IFSC Code must be 11 characters in valid format.";

            }

        }

        return errors;

    };


    hasValidationErrors = (errors) => {

        return Object.values(errors).some(Boolean);

    };


    renderTextFieldError = (field) => ({

        error: Boolean(this.state.validationErrors[field]),

        helperText: this.state.validationErrors[field] || " "

    });


    // =====================================================
    // ADD / UPDATE FORM FIELDS
    // =====================================================

    renderPartyFields = () => {

        const party = this.state.selectedParty;

        const states = this.state.referenceData.states;

        const paymentTerms =
            this.state.referenceData.paymentTerms;

        const freightTerms =
            this.state.referenceData.freight;


        return (

            <>

                <TextField
                    label="Party Name"
                    fullWidth
                    margin="normal"
                    value={party.partyName || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "partyName",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("partyName")}
                />


                <TextField
                    label="Party Address"
                    fullWidth
                    margin="normal"
                    value={party.partyAddress || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "partyAddress",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("partyAddress")}
                />


                <TextField
                    label="Contact No"
                    fullWidth
                    margin="normal"
                    value={party.contactNo || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "contactNo",
                            event.target.value
                        )
                    }
                    inputProps={{
                        maxLength: 10,
                        inputMode: "numeric"
                    }}
                    {...this.renderTextFieldError("contactNo")}
                />


                <TextField
                    label="Email ID"
                    fullWidth
                    margin="normal"
                    value={party.emailId || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "emailId",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("emailId")}
                />


                {/* PARTY STATE */}

                <TextField
                    select
                    label="Party State"
                    fullWidth
                    margin="normal"
                    value={party.partyState || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "partyState",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("partyState")}
                >

                    <MenuItem value="">
                        <em>Select State</em>
                    </MenuItem>

                    {states.map((state) => (

                        <MenuItem
                            key={state.stateCode}
                            value={state.stateValue}
                        >
                            {state.stateValue}
                        </MenuItem>

                    ))}

                </TextField>


                <TextField
                    label="GSTIN No."
                    fullWidth
                    margin="normal"
                    value={party.gstNo || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "gstNo",
                            event.target.value
                        )
                    }
                    inputProps={{
                        maxLength: 15
                    }}
                    {...this.renderTextFieldError("gstNo")}
                />


                <TextField
                    label="Bank Account No."
                    fullWidth
                    margin="normal"
                    value={party.bankAccountNo || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "bankAccountNo",
                            event.target.value
                        )
                    }
                    inputProps={{
                        inputMode: "numeric"
                    }}
                    {...this.renderTextFieldError("bankAccountNo")}
                />


                <TextField
                    label="IFSC Code"
                    fullWidth
                    margin="normal"
                    value={party.ifscCode || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "ifscCode",
                            event.target.value
                        )
                    }
                    inputProps={{
                        maxLength: 11
                    }}
                    {...this.renderTextFieldError("ifscCode")}
                />


                {/* PAYMENT TERMS */}

                <TextField
                    select
                    label="Payment Terms"
                    fullWidth
                    margin="normal"
                    value={party.paymentTerms || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "paymentTerms",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("paymentTerms")}
                >

                    <MenuItem value="">
                        <em>Select Payment Terms</em>
                    </MenuItem>

                    {paymentTerms.map((term) => (

                        <MenuItem key={term} value={term}>
                            {term}
                        </MenuItem>

                    ))}

                </TextField>


                {/* FREIGHT TERMS */}

                <TextField
                    select
                    label="Freight Terms"
                    fullWidth
                    margin="normal"
                    value={party.freightTerms || ""}
                    onChange={(event) =>
                        this.handlePartyFieldChange(
                            "freightTerms",
                            event.target.value
                        )
                    }
                    {...this.renderTextFieldError("freightTerms")}
                >

                    <MenuItem value="">
                        <em>Select Freight Terms</em>
                    </MenuItem>

                    {freightTerms.map((term) => (

                        <MenuItem key={term} value={term}>
                            {term}
                        </MenuItem>

                    ))}

                </TextField>

            </>

        );

    };


    // =====================================================
    // SELECT PARTY FOR UPDATE
    // =====================================================

    selectPartyForUpdate = (party) => {

        this.setState({

            selectedParty: {
                ...this.getEmptyParty(),
                ...party
            },

            validationErrors:
                this.getPartyValidationErrors(party),

            openUpdateDialog: true

        });

    };


    // =====================================================
    // DELETE PARTY
    // =====================================================

    deleteParty = () => {

        const partyCode = this.state.selectedParty.partyCode;

        if (!partyCode) {

            alert("Party Code is missing.");
            return;

        }


        api.post(`/party/deleteById/${partyCode}`)

            .then(() => {

                alert("Party Deleted Successfully");

                this.setState({

                    openDeleteDialog: false,

                    openUpdateDialog: false,

                    selectedParty: this.getEmptyParty(),

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.refreshParty();

            })

            .catch((error) => {

                console.error(
                    "Unable to delete party:",
                    error
                );

                const message =
                    error.response?.data?.message ||
                    (
                        typeof error.response?.data === "string"
                            ? error.response.data
                            : "Unable to delete party."
                    );

                alert(message);

            });

    };


    // =====================================================
    // UPDATE PARTY
    // =====================================================

    updateParty = () => {

        const party = this.state.selectedParty;

        const validationErrors =
            this.getPartyValidationErrors(party, true);

        this.setState({
            validationErrors
        });


        if (this.hasValidationErrors(validationErrors)) {

            alert(
                "Please correct the validation errors before updating the party."
            );

            return;

        }


        api.post(
            `/party/updateParty/${party.partyCode}`,
            party,
            {
                headers: {
                    "Content-Type": "application/json"
                }
            }
        )

            .then(() => {

                alert("Party Updated Successfully");

                this.setState({

                    openUpdateDialog: false,

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.refreshParty();

            })

            .catch((error) => {

                console.error(
                    "Unable to update party:",
                    error
                );

                const message =
                    error.response?.data?.message ||
                    (
                        typeof error.response?.data === "string"
                            ? error.response.data
                            : "Unable to update party."
                    );

                alert(message);

            });

    };


    // =====================================================
    // ADD PARTY
    // =====================================================

    addParty = () => {

        const party = this.state.selectedParty;

        const validationErrors =
            this.getPartyValidationErrors(party, true);

        this.setState({
            validationErrors
        });


        if (this.hasValidationErrors(validationErrors)) {

            alert(
                "Please correct the validation errors before adding the party."
            );

            return;

        }


        api.post(
            "/party/addParty",
            party,
            {
                headers: {
                    "Content-Type": "application/json"
                }
            }
        )

            .then(() => {

                alert("New Party Added Successfully");

                this.setState({

                    openAddDialog: false,

                    selectedParty: this.getEmptyParty(),

                    validationErrors: this.getEmptyValidationErrors()

                });

                this.refreshParty();

            })

            .catch((error) => {

                console.error(
                    "Unable to add party:",
                    error
                );

                const message =
                    error.response?.data?.message ||
                    (
                        typeof error.response?.data === "string"
                            ? error.response.data
                            : "Unable to add party."
                    );

                alert(message);

            });

    };


    // =====================================================
    // RENDER
    // =====================================================

    render() {

        /*
         * The parent page supplies the current search results.
         * An empty array is a valid search result and must not
         * be replaced with the unfiltered local party list.
         */

        const parties = Array.isArray(this.props.parties)
            ? this.props.parties
            : this.state.parties;


        const columns = this.props.columns || [

            {
                field: "partyCode",
                headerName: "Party Code",
                minWidth: 105,
                flex: 0.7
            },

            {
                field: "partyName",
                headerName: "Party Name",
                minWidth: 165,
                flex: 1.1
            },

            {
                field: "partyAddress",
                headerName: "Party Address",
                minWidth: 190,
                flex: 1.3
            },

            {
                field: "contactNo",
                headerName: "Contact No.",
                minWidth: 125,
                flex: 0.9
            },

            {
                field: "emailId",
                headerName: "Email ID",
                minWidth: 175,
                flex: 1.2
            },

            {
                field: "partyState",
                headerName: "Party State",
                minWidth: 135,
                flex: 0.9
            },

            {
                field: "gstNo",
                headerName: "GST No.",
                minWidth: 160,
                flex: 1
            },

            {
                field: "bankAccountNo",
                headerName: "Bank Account No.",
                minWidth: 165,
                flex: 1
            },

            {
                field: "ifscCode",
                headerName: "IFSC Code",
                minWidth: 130,
                flex: 0.9
            },

            {
                field: "paymentTerms",
                headerName: "Payment Terms",
                minWidth: 135,
                flex: 0.9
            },

            {
                field: "freightTerms",
                headerName: "Freight Terms",
                minWidth: 125,
                flex: 0.8
            }

        ];


        return (

            <div className="item-container">

                <div className="table-card party-table-card">


                    {/* PARTIES CARD HEADER */}

                    <div className="table-card-header party-table-header">

                        <div className="party-heading-group">

                            <div>

                                <h2 className="inventory-title">
                                    Parties
                                </h2>

                                <p className="inventory-subtitle">
                                    View and manage customer and supplier records.
                                </p>

                            </div>


                            <IconButton
                                onClick={this.refreshParty}
                                title="Refresh parties"
                                className="party-refresh-button"
                            >
                                <RefreshIcon />
                            </IconButton>

                        </div>


                        <Button
                            variant="contained"
                            disableElevation
                            className="party-primary-button"
                            onClick={this.handleAddParty}
                        >
                            + Add Party
                        </Button>

                    </div>


                    {/* PARTY DATA GRID */}

                    <div className="inventory-content">

                        <DataGrid
                            rows={parties}
                            columns={columns}
                            getRowId={(row) => row.partyCode}
                            autoHeight
                            pageSizeOptions={[5, 10, 25]}
                            initialState={{
                                pagination: {
                                    paginationModel: {
                                        pageSize: 5,
                                        page: 0
                                    }
                                }
                            }}
                            disableRowSelectionOnClick
                            onRowClick={(params) =>
                                this.selectPartyForUpdate(params.row)
                            }
                            className="inventory-table party-inventory-table"
                        />

                    </div>

                </div>


                {/* UPDATE PARTY DIALOG */}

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
                        Update Party
                    </DialogTitle>


                    <DialogContent className="item-dialog-content">

                        {this.renderPartyFields()}

                    </DialogContent>


                    <DialogActions className="item-dialog-actions">

                        <Button
                            color="error"
                            className="item-danger-button"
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
                            className="party-primary-button"
                            onClick={this.updateParty}
                        >
                            Update
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* ADD PARTY DIALOG */}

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
                        Add Party
                    </DialogTitle>


                    <DialogContent className="item-dialog-content">

                        {this.renderPartyFields()}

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
                            className="party-primary-button"
                            onClick={this.addParty}
                        >
                            Add Party
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* DELETE CONFIRMATION */}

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

                        Are you sure you want to delete this party?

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
                            onClick={this.deleteParty}
                        >
                            Yes, Delete
                        </Button>

                    </DialogActions>

                </Dialog>

            </div>

        );

    }

}


export default Party;