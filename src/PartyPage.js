import React from "react";

import { Button, Alert } from "@mui/material";
import { useNavigate } from "react-router-dom";

import SearchParty from "./SearchParty";
import Party from "./Party";

import api from "./services/api";
import "./Item.css";


class PartyPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            searchResults: [],

            hasSearched: false,

            columns: [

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

            ]

        };
    }


    componentDidMount() {

        this.loadItems();

    }


    // =====================================================
    // SEARCH RESULTS
    // =====================================================

    handleSearchResults = (results) => {

        this.setState({

            searchResults: Array.isArray(results)
                ? results
                : [],

            hasSearched: true

        });

    };


    // =====================================================
    // LOAD ALL PARTIES
    // =====================================================

    loadItems = () => {

        api.get("/party/getAllParty")

            .then((response) => {

                this.setState({

                    searchResults: response.data || [],

                    hasSearched: false

                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load parties:",
                    error
                );

            });

    };


    // =====================================================
    // BACK TO DASHBOARD
    // =====================================================

    handleBackToDashboard = () => {

        this.props.navigate("/dashboard", {
            replace: true
        });

    };


    // =====================================================
    // RENDER
    // =====================================================

    render() {

        const noPartiesFound =
            this.state.hasSearched &&
            this.state.searchResults.length === 0;


        return (

            <div className="party-page">

                <div className="party-page-toolbar">

                    <Button
                        variant="outlined"
                        onClick={this.handleBackToDashboard}
                        className="party-back-button"
                    >
                        ← Back to Dashboard
                    </Button>

                </div>


                <div className="party-page-content">


                    {/* SEARCH SECTION */}

                    <section className="search-section party-search-section">

                        <div className="item-section-heading">

                            <div>

                                <h2>
                                    Search Parties
                                </h2>

                                <p>
                                    Find parties using name, state, payment terms or freight terms.
                                </p>

                            </div>

                        </div>


                        <SearchParty
                            onSearchResults={this.handleSearchResults}
                        />

                    </section>


                    {/* NO SEARCH RESULTS MESSAGE */}

                    {noPartiesFound && (

                        <Alert
                            severity="info"
                            variant="outlined"
                            className="party-no-results-alert"
                        >
                            <strong>No parties found.</strong>

                            {" "}No parties match your search criteria.
                            Please modify your filters and try again.
                        </Alert>

                    )}


                    {/* PARTY MASTER TABLE */}

                    <section className="result-section">

                        <Party
                            parties={this.state.searchResults}
                            columns={this.state.columns}
                            loadItems={this.loadItems}
                        />

                    </section>

                </div>

            </div>

        );

    }

}


/* React Router wrapper */

function PartyPageWithNavigation(props) {

    const navigate = useNavigate();

    return (

        <PartyPage
            {...props}
            navigate={navigate}
        />

    );

}


export default PartyPageWithNavigation;