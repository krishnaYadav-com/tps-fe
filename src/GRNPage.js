
import React from "react";
import api from "./services/api";

import {
    Box,
    Button,
    TextField,
    Typography
} from "@mui/material";

import {
    DataGrid
} from "@mui/x-data-grid";

import {
    Search,
    Add
} from "@mui/icons-material";

import {
    useNavigate
} from "react-router-dom";


class GRNPage extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            searchText: "",
            grns: [],
            loading: true
        };
    }


    /* ========================================= */
    /* LOAD ALL GRN */
    /* ========================================= */

    componentDidMount() {
        this.fetchAllGRN();
    }


    fetchAllGRN = () => {

        this.setState({
            loading: true
        });

        api.get("/grn/getAllGRN")

            .then((response) => {

                console.log(
                    "GRN data:",
                    response.data
                );

                this.setState({
                    grns: response.data,
                    loading: false
                });

            })

            .catch((error) => {

                console.log(
                    "Unable to load GRN:",
                    error
                );

                this.setState({
                    grns: [],
                    loading: false
                });

                let message = "Unable to load GRN list.";

                if (error.response && error.response.data) {

                    if (typeof error.response.data === "string") {
                        message = error.response.data;
                    } else if (error.response.data.message) {
                        message = error.response.data.message;
                    }
                }

                alert(message);

            });

    };


    /* ========================================= */
    /* SEARCH */
    /* ========================================= */

    handleSearch = (event) => {

        this.setState({
            searchText: event.target.value
        });

    };


    getFilteredGRNs = () => {

        const {
            grns,
            searchText
        } = this.state;

        if (searchText.trim() === "") {
            return grns;
        }

        const search = searchText.toLowerCase();

        return grns.filter((grn) => {

            return (

                (grn.grnNumber || "")
                    .toLowerCase()
                    .includes(search)

                ||

                String(grn.supplierPartyCode || "")
                    .toLowerCase()
                    .includes(search)

                ||

                (grn.supplierInvoiceNo || "")
                    .toLowerCase()
                    .includes(search)

                ||

                (grn.status || "")
                    .toLowerCase()
                    .includes(search)

            );

        });

    };


    /* ========================================= */
    /* CREATE GRN */
    /* ========================================= */

    handleCreateGRN = () => {

        this.props.navigate("/grn/create");

    };


    /* ========================================= */
    /* VIEW GRN */
    /* ========================================= */

    handleViewGRN = (id) => {

        this.props.navigate("/grn/view/" + id);

    };


    /* ========================================= */
    /* VIEW BUTTON */
    /* ========================================= */

    renderActions = (params) => {

        return (

            <Button
                variant="outlined"
                size="small"
                onClick={() =>
                    this.handleViewGRN(params.row.grnId)
                }
            >
                View
            </Button>

        );

    };


    /* ========================================= */
    /* RENDER */
    /* ========================================= */

    render() {

        const columns = [

            {
                field: "grnNumber",
                headerName: "GRN No.",
                flex: 1.3,
                minWidth: 130
            },

            {
                field: "grnDate",
                headerName: "GRN Date",
                flex: 1.1,
                minWidth: 120
            },

            {
                field: "supplierPartyCode",
                headerName: "Supplier Code",
                flex: 1.2,
                minWidth: 130
            },

            {
                field: "supplierInvoiceNo",
                headerName: "Supplier Invoice",
                flex: 1.5,
                minWidth: 150
            },

            {
                field: "supplierInvoiceDate",
                headerName: "Invoice Date",
                flex: 1.1,
                minWidth: 120
            },

            {
                field: "totalQty",
                headerName: "Total Qty",
                flex: 1,
                minWidth: 100
            },

            {
                field: "totalAmount",
                headerName: "Total Amount",
                flex: 1.3,
                minWidth: 130,

                valueFormatter: (value) =>
                    value !== null && value !== undefined
                        ? "₹ " + Number(value).toFixed(2)
                        : ""
            },

            {
                field: "status",
                headerName: "Status",
                flex: 1.3,
                minWidth: 140
            },

            {
                field: "action",
                headerName: "Action",
                flex: 0.9,
                minWidth: 100,
                sortable: false,
                filterable: false,
                renderCell: this.renderActions
            }

        ];


        return (

            <Box
                sx={{
                    padding: "25px"
                }}
            >

                {/* PAGE TITLE */}

                <Typography
                    variant="h5"
                    sx={{
                        fontWeight: "bold",
                        marginBottom: "20px"
                    }}
                >
                    Goods Receipt Notes
                </Typography>


                {/* SEARCH + CREATE */}

                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "20px"
                    }}
                >

                    {/* SEARCH */}

                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px"
                        }}
                    >

                        <TextField
                            label="Search GRN / Invoice / Status"
                            variant="outlined"
                            size="small"
                            value={this.state.searchText}
                            onChange={this.handleSearch}
                            sx={{
                                width: "350px"
                            }}
                        />

                        <Button
                            variant="contained"
                            startIcon={<Search />}
                            onClick={this.fetchAllGRN}
                        >
                            Search
                        </Button>

                    </Box>


                    {/* CREATE GRN */}

                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={this.handleCreateGRN}
                    >
                        Create GRN
                    </Button>

                </Box>


                {/* GRID */}

                <Box
                    sx={{
                        height: 400,
                        width: "100%"
                    }}
                >

                    <DataGrid
                        rows={this.getFilteredGRNs()}
                        columns={columns}
                        getRowId={(row) => row.grnId}
                        loading={this.state.loading}
                        pageSizeOptions={[5, 10, 20]}
                        initialState={{
                            pagination: {
                                paginationModel: {
                                    pageSize: 5,
                                    page: 0
                                }
                            }
                        }}
                    />

                </Box>

            </Box>

        );

    }

}


/* ========================================= */
/* NAVIGATION WRAPPER */
/* ========================================= */

function GRNPageWithNavigation() {

    const navigate = useNavigate();

    return (
        <GRNPage
            navigate={navigate}
        />
    );

}


export default GRNPageWithNavigation;
