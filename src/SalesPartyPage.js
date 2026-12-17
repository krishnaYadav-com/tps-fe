import React from "react";

import {
    DataGrid
} from "@mui/x-data-grid";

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
    DialogActions
} from "@mui/material";

import SearchParty from "./SearchParty";
import api from "./services/api";


class SalesPartyPage extends React.Component {

    constructor(props) {
        super(props);

        const existingParty =
            this.props.salesData?.party || null;

        this.state = {

            partyCode: existingParty
                ? String(existingParty.partyCode)
                : "",

            selectedParty: existingParty,

            searchResults: [],

            openSearchDialog: false,

            partyLookupStatus: existingParty
                ? "success"
                : "idle",

            partyLookupMessage: ""

        };


        // Used to prevent duplicate and outdated API requests.

        this.lookupRequestId = 0;

        this.lookupInProgressCode = null;

        this.lastLookupCode = null;

    }


    // =====================================================
    // PARTY CODE CHANGE
    // =====================================================

    handlePartyCodeChange = (event) => {

        const partyCode = event.target.value;

        /*
         * Invalidate any previous request when the user
         * changes the Party Code.
         */

        this.lookupRequestId++;

        this.lookupInProgressCode = null;

        this.lastLookupCode = null;


        const existingPartyCode =
            this.state.selectedParty?.partyCode;


        this.setState({

            partyCode,

            /*
             * Clear the previously selected party if the
             * entered code no longer matches it.
             */

            selectedParty:
                String(existingPartyCode || "") === String(partyCode)
                    ? this.state.selectedParty
                    : null,

            partyLookupStatus: "idle",

            partyLookupMessage: ""

        });

    };


    // =====================================================
    // LOOKUP PARTY BY PARTY CODE
    // =====================================================

    lookupPartyByCode = () => {

        const partyCode =
            String(this.state.partyCode || "").trim();


        // Empty code

        if (!partyCode) {

            this.setState({

                selectedParty: null,

                partyLookupStatus: "idle",

                partyLookupMessage: ""

            });

            return;

        }


        // Validate numeric Party Code

        if (!/^[0-9]+$/.test(partyCode)) {

            this.setState({

                selectedParty: null,

                partyLookupStatus: "invalid",

                partyLookupMessage:
                    "Please enter a valid numeric Party Code."

            });

            return;

        }


        // Avoid unnecessary repeated requests.

        if (
            this.state.selectedParty &&
            String(this.state.selectedParty.partyCode) === partyCode
        ) {

            return;

        }


        // Avoid duplicate requests for the same code.

        if (
            this.lookupInProgressCode === partyCode
        ) {

            return;

        }


        if (this.lastLookupCode === partyCode) {

            return;

        }


        const requestId = ++this.lookupRequestId;

        this.lookupInProgressCode = partyCode;


        this.setState({

            partyLookupStatus: "loading",

            partyLookupMessage: "Looking up party..."

        });


        /*
         * IMPORTANT:
         *
         * Backend mapping:
         * GET /party/getPartyById/{id}
         *
         * Correct:
         * /party/getPartyById/2
         *
         * Incorrect:
         * /party/getPartyById?id=2
         */

        api.get(`/party/getPartyById/${encodeURIComponent(partyCode)}`)

            .then((response) => {

                /*
                 * Ignore this response if the user has
                 * already changed the Party Code.
                 */

                if (
                    requestId !== this.lookupRequestId ||
                    String(this.state.partyCode).trim() !== partyCode
                ) {

                    return;

                }


                const party = response.data;


                // Backend returns null when Party ID doesn't exist.

                if (
                    !party ||
                    !party.partyCode
                ) {

                    this.lastLookupCode = null;

                    this.setState({

                        selectedParty: null,

                        partyLookupStatus: "notFound",

                        partyLookupMessage:
                            `No party found with Party Code ${partyCode}. Please check the code or use Search Party.`

                    });

                    return;

                }


                // Confirm that the returned record matches the code.

                if (
                    String(party.partyCode) !== partyCode
                ) {

                    this.setState({

                        selectedParty: null,

                        partyLookupStatus: "notFound",

                        partyLookupMessage:
                            "The requested party could not be identified. Please try again."

                    });

                    return;

                }


                // Successfully found the party.

                this.lastLookupCode = partyCode;


                this.setState({

                    selectedParty: party,

                    partyLookupStatus: "success",

                    partyLookupMessage:
                        "Party found and selected successfully."

                });

            })


            .catch((error) => {

                console.error(
                    "Party lookup error:",
                    error
                );


                if (
                    requestId !== this.lookupRequestId ||
                    String(this.state.partyCode).trim() !== partyCode
                ) {

                    return;

                }


                this.setState({

                    selectedParty: null,

                    partyLookupStatus: "error",

                    partyLookupMessage:
                        error.response?.status === 404

                            ? `No party found with Party Code ${partyCode}. Please check the code.`

                            : error.response?.status === 500

                                ? "The server could not retrieve this party. Please try again or use Search Party."

                                : "Unable to retrieve party details. Please check your connection and try again."

                });

            })


            .finally(() => {

                if (
                    requestId === this.lookupRequestId
                ) {

                    this.lookupInProgressCode = null;

                }

            });

    };


    // =====================================================
    // ENTER KEY HANDLER
    // =====================================================

    handlePartyCodeKeyDown = (event) => {

        if (event.key === "Enter") {

            event.preventDefault();

            this.lookupPartyByCode();

        }

    };


    // =====================================================
    // LOAD ALL PARTIES
    // =====================================================

    loadAllParties = () => {

        api.get("/party/getAllParty")

            .then((response) => {

                this.setState({

                    searchResults:
                        Array.isArray(response.data)
                            ? response.data
                            : []

                });

            })

            .catch((error) => {

                console.error(
                    "Error loading parties:",
                    error
                );

                alert(
                    "Unable to load the Party Master. Please try again."
                );

            });

    };


    // =====================================================
    // OPEN PARTY SEARCH POPUP
    // =====================================================

    openPartySearch = () => {

        this.loadAllParties();

        this.setState({

            openSearchDialog: true

        });

    };


    // =====================================================
    // CLOSE PARTY SEARCH POPUP
    // =====================================================

    closePartySearch = () => {

        this.setState({

            openSearchDialog: false

        });

    };


    // =====================================================
    // HANDLE SEARCH RESULTS
    // =====================================================

    handleSearchResults = (results) => {

        this.setState({

            searchResults:
                Array.isArray(results)
                    ? results
                    : []

        });

    };


    // =====================================================
    // SELECT PARTY FROM POPUP
    // =====================================================

    selectParty = (party) => {

        if (!party || !party.partyCode) {

            return;

        }


        this.lookupRequestId++;

        this.lookupInProgressCode = null;

        this.lastLookupCode = String(party.partyCode);


        this.setState({

            selectedParty: party,

            partyCode: String(party.partyCode),

            openSearchDialog: false,

            partyLookupStatus: "success",

            partyLookupMessage:
                "Party selected successfully."

        });

    };


    // =====================================================
    // SELECT BUTTON INSIDE DATA GRID
    // =====================================================

    renderSelectButton = (params) => {

        return (
            <Button
                variant="contained"
                size="small"
                onClick={() => this.selectParty(params.row)}
                sx={{
                    backgroundColor: "#A87916",
                    color: "#FFFFFF",
                    borderRadius: "6px",
                    fontWeight: 600,
                    textTransform: "none",
                    boxShadow: "none",
                    "&:hover": {
                        backgroundColor: "#805A10"
                    }
                }}
            >
                Select
            </Button>
        );
    };


    // =====================================================
    // NEXT STEP
    // =====================================================

    handleNext = () => {

        const party = this.state.selectedParty;


        if (!party) {

            alert(
                "Please select a valid party before continuing."
            );

            return;

        }


        /*
         * Additional validation:
         * The selected party code must match the textbox.
         */

        if (
            String(party.partyCode) !==
            String(this.state.partyCode).trim()
        ) {

            alert(
                "The selected Party Code does not match the entered code. Please select the party again."
            );

            return;

        }


        const apiData = {

            partyCode: party.partyCode

        };


        const localData = {

            party: party

        };


        this.props.saveStepAndNext(

            apiData,

            localData

        );

    };


    // =====================================================
    // RENDER
    // =====================================================

    render() {

        const party = this.state.selectedParty;


        const columns = [

            {
                field: "partyCode",
                headerName: "Party Code",
                width: 120
            },

            {
                field: "partyName",
                headerName: "Party Name",
                width: 220
            },

            {
                field: "partyState",
                headerName: "State",
                width: 150
            },

            {
                field: "gstNo",
                headerName: "GST No.",
                width: 180
            },

            {
                field: "contactNo",
                headerName: "Contact No.",
                width: 150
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


        const lookupHasError =
            this.state.partyLookupStatus === "notFound" ||
            this.state.partyLookupStatus === "invalid" ||
            this.state.partyLookupStatus === "error";


        return (

            <div className="sales-card">

                <Typography
                    variant="h5"
                    style={{
                        fontWeight: 600,
                        color: "#382B16"
                    }}
                >
                    Party Selection
                </Typography>


                <Typography
                    variant="body2"
                    style={{
                        color: "#81745F",
                        marginTop: "5px",
                        marginBottom: "25px"
                    }}
                >
                    Select the party associated with this sales transaction.
                </Typography>


                {/* PARTY SELECTION CARD */}

                <Card
                    elevation={0}
                    style={{
                        border: "1px solid #E8DEC9",
                        borderRadius: "10px",
                        background: "#FFFEFC"
                    }}
                >

                    <CardContent>

                        <Typography
                            variant="h6"
                            style={{
                                fontWeight: 600,
                                color: "#382B16"
                            }}
                        >
                            Party Selection
                        </Typography>


                        <Divider
                            style={{
                                marginTop: "15px",
                                marginBottom: "20px",
                                borderColor: "#E8DEC9"
                            }}
                        />


                        {/* PARTY CODE INPUT */}

                        <div
                            style={{
                                display: "flex",
                                gap: "15px",
                                alignItems: "flex-start",
                                flexWrap: "wrap"
                            }}
                        >

                            <TextField

                                label="Party Code"

                                type="text"

                                size="small"

                                value={this.state.partyCode}

                                onChange={this.handlePartyCodeChange}

                                onBlur={this.lookupPartyByCode}

                                onKeyDown={this.handlePartyCodeKeyDown}

                                inputProps={{
                                    inputMode: "numeric"
                                }}

                                error={lookupHasError}

                                helperText={
                                    this.state.partyLookupMessage ||
                                    "Enter a Party Code and press Enter or move out of this field."
                                }

                                style={{
                                    width: "250px"
                                }}

                            />


                            {/* SEARCH PARTY BUTTON */}

                            <Button
                                variant="contained"
                                onClick={this.openPartySearch}
                                sx={{
                                    backgroundColor: "#A87916",
                                    color: "#FFFFFF",
                                    borderRadius: "8px",
                                    fontWeight: 600,
                                    textTransform: "none",
                                    boxShadow: "none",
                                    padding: "9px 20px",
                                    "&:hover": {
                                        backgroundColor: "#805A10",
                                        boxShadow: "0 4px 10px rgba(128, 90, 16, 0.18)"
                                    }
                                }}
                            >
                                Search Party
                            </Button>

                        </div>


                        {/* SELECTED PARTY DETAILS */}

                        {party && (

                            <div
                                style={{
                                    marginTop: "25px",
                                    padding: "20px",
                                    backgroundColor: "#F8F4EA",
                                    border: "1px solid #E8DEC9",
                                    borderRadius: "8px"
                                }}
                            >

                                <Typography
                                    variant="subtitle1"
                                    style={{
                                        fontWeight: 600,
                                        color: "#382B16",
                                        marginBottom: "15px"
                                    }}
                                >
                                    Selected Party
                                </Typography>


                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                        gap: "14px 30px"
                                    }}
                                >

                                    <Typography>
                                        <b>Party Code:</b>{" "}
                                        {party.partyCode}
                                    </Typography>


                                    <Typography>
                                        <b>Party Name:</b>{" "}
                                        {party.partyName}
                                    </Typography>


                                    <Typography>
                                        <b>Contact:</b>{" "}
                                        {party.contactNo}
                                    </Typography>


                                    <Typography>
                                        <b>GST No:</b>{" "}
                                        {party.gstNo}
                                    </Typography>


                                    <Typography>
                                        <b>State:</b>{" "}
                                        {party.partyState}
                                    </Typography>


                                    <Typography>
                                        <b>Payment Terms:</b>{" "}
                                        {party.paymentTerms}
                                    </Typography>


                                    <Typography>
                                        <b>Freight Terms:</b>{" "}
                                        {party.freightTerms}
                                    </Typography>


                                    <Typography>
                                        <b>Email ID:</b>{" "}
                                        {party.emailId}
                                    </Typography>

                                </div>

                            </div>

                        )}

                    </CardContent>

                </Card>


                {/* SEARCH PARTY DIALOG */}

                <Dialog
                    open={this.state.openSearchDialog}
                    onClose={this.closePartySearch}
                    fullWidth
                    maxWidth="lg"
                >

                    <DialogTitle>
                        Search Party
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
                                    marginBottom: "10px",
                                    color: "#382B16"
                                }}
                            >
                                Party List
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
                                    initialState={{
                                        pagination: {
                                            paginationModel: {
                                                pageSize: 5,
                                                page: 0
                                            }
                                        }
                                    }}
                                    disableRowSelectionOnClick
                                />

                            </div>

                        </div>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            onClick={this.closePartySearch}
                        >
                            Close
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* BACK AND NEXT NAVIGATION */}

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
                        sx={{
                            color: "#805A10",
                            borderColor: "#B99A5D",
                            borderRadius: "8px",
                            fontWeight: 600,
                            textTransform: "none",
                            padding: "9px 22px",
                            "&:hover": {
                                backgroundColor: "#F5EEDC",
                                borderColor: "#805A10"
                            }
                        }}
                    >
                        Back
                    </Button>


                    <Button
                        variant="contained"
                        onClick={this.handleNext}
                        sx={{
                            backgroundColor: "#A87916",
                            color: "#FFFFFF",
                            borderRadius: "8px",
                            fontWeight: 600,
                            textTransform: "none",
                            padding: "9px 24px",
                            boxShadow: "none",
                            "&:hover": {
                                backgroundColor: "#805A10",
                                boxShadow: "0 4px 10px rgba(128, 90, 16, 0.18)"
                            }
                        }}
                    >
                        Next
                    </Button>

                </div>

            </div>

        );

    }

}


export default SalesPartyPage;