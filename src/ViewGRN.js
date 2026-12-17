
import React from "react";
import api from "./services/api";

import {
    Box,
    Button,
    Grid,
    Typography
} from "@mui/material";

import {
    useNavigate,
    useParams
} from "react-router-dom";


class ViewGRN extends React.Component {

    constructor(props) {
        super(props);

        this.state = {
            grn: null,
            items: [],
            supplierName: "",
            loading: true,
            error: ""
        };
    }


    /* ========================================= */
    /* LOAD GRN DETAILS, ITEMS AND SUPPLIER */
    /* ========================================= */

    componentDidMount() {
        this.loadGRN();
    }


    loadGRN = async () => {

        const grnId = this.props.grnId;

        if (!grnId) {
            this.setState({
                loading: false,
                error: "GRN ID is missing."
            });
            return;
        }

        this.setState({
            loading: true,
            error: ""
        });

        try {

            const [
                grnResponse,
                itemsResponse,
                partyResponse
            ] = await Promise.all([

                api.get(`/grn/getGRNById/${grnId}`),

                api.get(`/grn/getGRNItems/${grnId}`),

                api.get("/party/getAllParty")

            ]);


            const grn = grnResponse.data;

            const items = Array.isArray(itemsResponse.data)
                ? itemsResponse.data
                : [];

            const parties = Array.isArray(partyResponse.data)
                ? partyResponse.data
                : [];


            const supplier = parties.find(
                (party) =>
                    String(party.partyCode) ===
                    String(grn.supplierPartyCode)
            );


            this.setState({

                grn: grn,

                items: items,

                supplierName: supplier
                    ? supplier.partyName
                    : "",

                loading: false,

                error: ""

            });


        } catch (error) {

            console.error(
                "Unable to load GRN:",
                error
            );


            let message = "Unable to load GRN.";

            if (error.response?.status === 401) {

                message =
                    "Your session has expired or is invalid. Please log in again.";

            } else if (error.response?.status === 403) {

                message =
                    "You do not have permission to view this GRN.";

            } else if (error.response?.data) {

                if (typeof error.response.data === "string") {

                    message = error.response.data;

                } else if (error.response.data.message) {

                    message = error.response.data.message;

                }

            }


            this.setState({

                loading: false,

                error: message

            });

        }
    };


    /* ========================================= */
    /* BACK */
    /* ========================================= */

    handleBack = () => {

        this.props.navigate("/grn");

    };


    /* ========================================= */
    /* RENDER */
    /* ========================================= */

    render() {

        if (this.state.loading) {

            return (

                <Box
                    sx={{
                        padding: "25px"
                    }}
                >

                    <Typography variant="h6">
                        Loading GRN...
                    </Typography>

                </Box>

            );

        }


        if (this.state.error || !this.state.grn) {

            return (

                <Box
                    sx={{
                        padding: "25px"
                    }}
                >

                    <Typography
                        variant="h6"
                        color="error"
                    >
                        {this.state.error || "GRN not found."}
                    </Typography>


                    <Button
                        variant="outlined"
                        onClick={this.handleBack}
                        sx={{
                            marginTop: "15px"
                        }}
                    >
                        Back
                    </Button>

                </Box>

            );

        }


        const grn = this.state.grn;


        return (

            <Box
                sx={{
                    padding: "25px"
                }}
            >

                {/* ===================================== */}
                {/* TITLE */}
                {/* ===================================== */}

                <Typography
                    variant="h5"
                    sx={{
                        fontWeight: "bold",
                        marginBottom: "25px"
                    }}
                >
                    Goods Receipt Note
                </Typography>


                {/* ===================================== */}
                {/* GRN DETAILS */}
                {/* ===================================== */}

                <Box
                    sx={{
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "20px",
                        marginBottom: "25px"
                    }}
                >

                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: "bold",
                            marginBottom: "20px"
                        }}
                    >
                        GRN Details
                    </Typography>


                    <Grid container spacing={2}>

                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>GRN Number:</strong>{" "}
                                {grn.grnNumber}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>GRN Date:</strong>{" "}
                                {grn.grnDate}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Supplier:</strong>{" "}
                                {
                                    this.state.supplierName ||
                                    grn.supplierPartyCode
                                }
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Supplier Invoice:</strong>{" "}
                                {grn.supplierInvoiceNo}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Invoice Date:</strong>{" "}
                                {grn.supplierInvoiceDate || "-"}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Received By:</strong>{" "}
                                {grn.receivedBy}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Status:</strong>{" "}
                                {grn.status}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Total Quantity:</strong>{" "}
                                {grn.totalQty}
                            </Typography>
                        </Grid>


                        <Grid item xs={12} md={4}>
                            <Typography>
                                <strong>Total Amount:</strong>{" "}
                                ₹{" "}
                                {
                                    grn.totalAmount !== null &&
                                    grn.totalAmount !== undefined
                                        ? Number(grn.totalAmount).toFixed(2)
                                        : "0.00"
                                }
                            </Typography>
                        </Grid>


                        <Grid item xs={12}>
                            <Typography>
                                <strong>Remarks:</strong>{" "}
                                {grn.remarks || "-"}
                            </Typography>
                        </Grid>

                    </Grid>

                </Box>


                {/* ===================================== */}
                {/* ITEMS */}
                {/* ===================================== */}

                <Box
                    sx={{
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "20px",
                        marginBottom: "25px"
                    }}
                >

                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: "bold",
                            marginBottom: "20px"
                        }}
                    >
                        Received Items
                    </Typography>


                    <Box
                        sx={{
                            overflowX: "auto"
                        }}
                    >

                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse"
                            }}
                        >

                            <thead>

                                <tr>

                                    {[
                                        "Item Code",
                                        "Item Name",
                                        "UOM",
                                        "Received Qty",
                                        "Rejected Qty",
                                        "Rate",
                                        "GST %",
                                        "Amount",
                                        "Remarks"
                                    ].map((heading) => (

                                        <th
                                            key={heading}
                                            style={{
                                                padding: "12px",
                                                textAlign: "left",
                                                borderBottom: "1px solid #ddd",
                                                whiteSpace: "nowrap"
                                            }}
                                        >
                                            {heading}
                                        </th>

                                    ))}

                                </tr>

                            </thead>


                            <tbody>

                                {this.state.items.map((item) => (

                                    <tr key={item.grnItemId}>

                                        <td style={cellStyle}>
                                            {
                                                String(item.itemCode)
                                                    .padStart(6, "0")
                                            }
                                        </td>


                                        <td style={cellStyle}>
                                            {item.itemName}
                                        </td>


                                        <td style={cellStyle}>
                                            {item.unitOfMeasure}
                                        </td>


                                        <td style={cellStyle}>
                                            {item.quantity}
                                        </td>


                                        <td style={cellStyle}>
                                            {item.rejectedQty}
                                        </td>


                                        <td style={cellStyle}>
                                            ₹ {Number(item.rate || 0).toFixed(2)}
                                        </td>


                                        <td style={cellStyle}>
                                            {item.gstPer}%
                                        </td>


                                        <td style={cellStyle}>
                                            ₹ {
                                                Number(
                                                    item.inclusiveAmount || 0
                                                ).toFixed(2)
                                            }
                                        </td>


                                        <td style={cellStyle}>
                                            {item.remarks || "-"}
                                        </td>

                                    </tr>

                                ))}


                                {this.state.items.length === 0 && (

                                    <tr>
                                        <td
                                            colSpan={9}
                                            style={{
                                                padding: "20px",
                                                textAlign: "center"
                                            }}
                                        >
                                            No items found for this GRN.
                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </Box>

                </Box>


                {/* ===================================== */}
                {/* TOTALS */}
                {/* ===================================== */}

                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginBottom: "25px"
                    }}
                >

                    <Box
                        sx={{
                            width: "300px"
                        }}
                    >

                        <Typography sx={{ marginBottom: "8px" }}>
                            <strong>Subtotal:</strong>{" "}
                            ₹ {Number(grn.subtotal || 0).toFixed(2)}
                        </Typography>


                        <Typography sx={{ marginBottom: "8px" }}>
                            <strong>GST:</strong>{" "}
                            ₹ {Number(grn.gstAmount || 0).toFixed(2)}
                        </Typography>


                        <Typography sx={{ fontSize: "18px" }}>
                            <strong>Total:</strong>{" "}
                            ₹ {Number(grn.totalAmount || 0).toFixed(2)}
                        </Typography>

                    </Box>

                </Box>


                {/* ===================================== */}
                {/* BACK */}
                {/* ===================================== */}

                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "flex-end"
                    }}
                >

                    <Button
                        variant="outlined"
                        onClick={this.handleBack}
                    >
                        Back
                    </Button>

                </Box>

            </Box>

        );

    }

}


/* ========================================= */
/* TABLE CELL STYLE */
/* ========================================= */

const cellStyle = {
    padding: "12px",
    borderBottom: "1px solid #eee"
};


/* ========================================= */
/* NAVIGATION WRAPPER */
/* ========================================= */

function ViewGRNWithNavigation() {

    const navigate = useNavigate();

    const params = useParams();

    return (

        <ViewGRN
            navigate={navigate}
            grnId={params.id}
        />

    );

}


export default ViewGRNWithNavigation;
