import React from "react";

import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";

import ReferenceDataService from "./ReferenceDataService";
import api from "./services/api";

import "./Item.css";


const FALLBACK_STATES = [
    "Jammu and Kashmir",
    "Himachal Pradesh",
    "Punjab",
    "Chandigarh",
    "Uttarakhand",
    "Haryana",
    "Delhi",
    "Rajasthan",
    "Uttar Pradesh",
    "Bihar",
    "Sikkim",
    "Arunachal Pradesh",
    "Nagaland",
    "Manipur",
    "Mizoram",
    "Tripura",
    "Meghalaya",
    "Assam",
    "West Bengal",
    "Jharkhand",
    "Odisha",
    "Chhattisgarh",
    "Madhya Pradesh",
    "Gujarat",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Maharashtra",
    "Karnataka",
    "Goa",
    "Lakshadweep",
    "Kerala",
    "Tamil Nadu",
    "Puducherry",
    "Andaman and Nicobar Islands",
    "Telangana",
    "Andhra Pradesh",
    "Ladakh",
    "Other Territory",
    "Other Country"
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


class SearchParty extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            partyName: "",
            state: "",
            paymentTerms: "",
            freightTerms: "",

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
    // REFERENCE DATA NORMALIZATION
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

            .map((state) => {

                if (typeof state === "string") {
                    return state.trim();
                }

                if (!state || typeof state !== "object") {
                    return "";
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

                return stateValue === undefined ||
                    stateValue === null
                    ? ""
                    : String(stateValue).trim();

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
    // LOAD SAME REFERENCE DATA AS PARTY FORM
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
                    "Unable to load party search reference data:",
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
    // SEARCH FIELD HANDLERS
    // =====================================================

    handlePartyNameChange = (event) => {

        this.setState({
            partyName: event.target.value
        });

    };


    handleStateChange = (event, value) => {

        this.setState({
            state: value || ""
        });

    };


    handlePaymentTermsChange = (event, value) => {

        this.setState({
            paymentTerms: value || ""
        });

    };


    handleFreightTermsChange = (event, value) => {

        this.setState({
            freightTerms: value || ""
        });

    };


    // =====================================================
    // SEARCH
    // =====================================================

    handleSearch = () => {

        const searchModel = {

            partyName: this.state.partyName.trim(),

            state: this.state.state,

            paymentTerms: this.state.paymentTerms,

            freightTerms: this.state.freightTerms

        };


        api.post(
            "/party/searchParty",
            searchModel
        )

            .then((response) => {

                this.props.onSearchResults(
                    response.data || []
                );

            })

            .catch((error) => {

                console.error(
                    "Party search failed:",
                    error
                );

                const message =
                    error.response?.data?.message ||
                    (
                        typeof error.response?.data === "string"
                            ? error.response.data
                            : "Unable to search parties."
                    );

                alert(message);

            });

    };


    // =====================================================
    // RENDER
    // =====================================================

    render() {

        const {
            partyName,
            state,
            paymentTerms,
            freightTerms,
            referenceData
        } = this.state;


        return (

            <div className="party-search-container">

                {/* PARTY NAME */}

                <div className="party-search-field">

                    <TextField
                        label="Party Name"
                        placeholder="Enter party name"
                        fullWidth
                        size="small"
                        value={partyName}
                        onChange={this.handlePartyNameChange}
                    />

                </div>


                {/* SEARCHABLE STATE DROPDOWN */}

                <div className="party-search-field">

                    <Autocomplete
                        options={referenceData.states}
                        value={state || null}
                        onChange={this.handleStateChange}
                        isOptionEqualToValue={(option, value) =>
                            option === value
                        }
                        renderInput={(params) => (

                            <TextField
                                {...params}
                                label="Party State"
                                placeholder="Search state"
                                size="small"
                                fullWidth
                            />

                        )}
                    />

                </div>


                {/* SEARCHABLE PAYMENT TERMS DROPDOWN */}

                <div className="party-search-field">

                    <Autocomplete
                        options={referenceData.paymentTerms}
                        value={paymentTerms || null}
                        onChange={this.handlePaymentTermsChange}
                        isOptionEqualToValue={(option, value) =>
                            option === value
                        }
                        renderInput={(params) => (

                            <TextField
                                {...params}
                                label="Payment Terms"
                                placeholder="Search payment terms"
                                size="small"
                                fullWidth
                            />

                        )}
                    />

                </div>


                {/* SEARCHABLE FREIGHT TERMS DROPDOWN */}

                <div className="party-search-field">

                    <Autocomplete
                        options={referenceData.freight}
                        value={freightTerms || null}
                        onChange={this.handleFreightTermsChange}
                        isOptionEqualToValue={(option, value) =>
                            option === value
                        }
                        renderInput={(params) => (

                            <TextField
                                {...params}
                                label="Freight Terms"
                                placeholder="Search freight terms"
                                size="small"
                                fullWidth
                            />

                        )}
                    />

                </div>


                {/* SEARCH BUTTON */}

                <div className="party-search-button-container">

                    <Button
                        variant="contained"
                        disableElevation
                        className="party-primary-button"
                        onClick={this.handleSearch}
                    >
                        Search
                    </Button>

                </div>

            </div>

        );

    }

}


export default SearchParty;