import React from "react";
import { Button } from "@mui/material";
import { useNavigate } from "react-router-dom";

import SearchItem from "./SearchItem";
import Item from "./Item";

import api from "./services/api";


class ItemPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {

            searchResults: [],

            columns: [

                {
                    field: "itemCode",
                    headerName: "Item Code",
                    minWidth: 110,
                    flex: 0.8
                },

                {
                    field: "itemName",
                    headerName: "Item Name",
                    minWidth: 180,
                    flex: 1.5
                },

                {
                    field: "unitOfMeasure",
                    headerName: "Unit of Measure",
                    minWidth: 145,
                    flex: 1
                },

                {
                    field: "hsn",
                    headerName: "HSN Code",
                    minWidth: 130,
                    flex: 1
                },

                {
                    field: "itemRate",
                    headerName: "Item Rate",
                    minWidth: 120,
                    flex: 0.9,
                    align: "right",
                    headerAlign: "right"
                },

                {
                    field: "gstPer",
                    headerName: "GST %",
                    minWidth: 100,
                    flex: 0.7,
                    align: "center",
                    headerAlign: "center"
                }

            ]

        };
    }


    componentDidMount() {

        this.loadItems();

    }


    handleSearchResults = (results) => {

        this.setState({

            searchResults: results || []

        });

    };


    loadItems = () => {

        api
            .get("/item/getAllItems")

            .then((response) => {

                this.setState({

                    searchResults: response.data || []

                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load item records:",
                    error
                );

            });
    };


    handleBackToDashboard = () => {

        this.props.navigate("/dashboard", {
            replace: true
        });

    };


    render() {

        return (

            <div className="item-page">

                {/* BACK TO DASHBOARD */}

                <div className="item-page-toolbar">

                    <Button
                        variant="outlined"
                        onClick={this.handleBackToDashboard}
                        sx={{
                            color: "#805A10",
                            borderColor: "#B99A5D",
                            borderRadius: "8px",
                            padding: "9px 18px",
                            fontSize: "13px",
                            fontWeight: 600,
                            textTransform: "none",
                            backgroundColor: "#FFFEFC",

                            "&:hover": {
                                backgroundColor: "#F5EEDC",
                                borderColor: "#805A10"
                            }
                        }}
                    >
                        ← Back to Dashboard
                    </Button>

                </div>


                <div className="item-search-card">


                    {/* SEARCH SECTION */}

                    <section className="search-section">

                        <div className="item-section-heading">

                            <div>

                                <h2>
                                    Search Items
                                </h2>

                                <p>
                                    Find items using their name or amount range.
                                </p>

                            </div>

                        </div>


                        <SearchItem
                            onSearchResults={this.handleSearchResults}
                        />

                    </section>


                    {/* ITEM TABLE SECTION */}

                    <section className="result-section">

                        <Item
                            items={this.state.searchResults}
                            columns={this.state.columns}
                            loadItems={this.loadItems}
                        />

                    </section>

                </div>

            </div>

        );

    }

}


/* React Router navigation wrapper for the class component */

function ItemPageWithNavigation(props) {

    const navigate = useNavigate();

    return (
        <ItemPage
            {...props}
            navigate={navigate}
        />
    );

}


export default ItemPageWithNavigation;