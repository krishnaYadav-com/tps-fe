import { createTheme } from "@mui/material/styles";

const brandTheme = createTheme({

    // =====================================================
    // COLOUR PALETTE
    // =====================================================

    palette: {

        mode: "light",

        primary: {
            main: "#A87916",
            light: "#D6B451",
            dark: "#76520D",
            contrastText: "#FFFFFF"
        },

        secondary: {
            main: "#403019",
            light: "#715A36",
            dark: "#291D10",
            contrastText: "#FFFFFF"
        },

        background: {
            default: "#FAF8F2",
            paper: "#FFFDF8"
        },

        text: {
            primary: "#382B16",
            secondary: "#78684A",
            disabled: "#A89B83"
        },

        divider: "#E7DCC2",

        success: {
            main: "#47794F",
            light: "#E5F0E5",
            dark: "#315B37"
        },

        warning: {
            main: "#B8791D",
            light: "#FFF2D9",
            dark: "#85520C"
        },

        error: {
            main: "#A44838",
            light: "#FBE9E6",
            dark: "#813326"
        },

        info: {
            main: "#667F8C",
            light: "#E9F0F3",
            dark: "#425E6C"
        }

    },


    // =====================================================
    // GENERAL SHAPE
    // =====================================================

    shape: {
        borderRadius: 8
    },


    // =====================================================
    // TYPOGRAPHY
    // =====================================================

    typography: {

        fontFamily: [
            "Inter",
            "Roboto",
            "Arial",
            "sans-serif"
        ].join(","),

        h1: {
            fontWeight: 700,
            color: "#382B16"
        },

        h2: {
            fontWeight: 700,
            color: "#382B16"
        },

        h3: {
            fontWeight: 700,
            color: "#382B16"
        },

        h4: {
            fontWeight: 700,
            color: "#382B16"
        },

        h5: {
            fontWeight: 650,
            color: "#382B16"
        },

        h6: {
            fontWeight: 650,
            color: "#382B16"
        },

        button: {
            fontWeight: 600,
            textTransform: "none"
        }

    },


    // =====================================================
    // COMPONENT DEFAULTS AND OVERRIDES
    // =====================================================

    components: {


        // -------------------------------------------------
        // BUTTONS
        // -------------------------------------------------

        MuiButton: {

            defaultProps: {
                disableElevation: true
            },

            styleOverrides: {

                root: {
                    borderRadius: 7,
                    fontWeight: 600,
                    textTransform: "none",
                    padding: "8px 17px",
                    transition: "all 0.2s ease"
                },

                contained: {
                    boxShadow: "none",

                    "&:hover": {
                        boxShadow: "none"
                    }
                },

                containedPrimary: {

                    backgroundColor: "#A87916",
                    color: "#FFFFFF",

                    "&:hover": {
                        backgroundColor: "#8C6310"
                    },

                    "&.Mui-disabled": {
                        backgroundColor: "#D8C69C",
                        color: "#FFFFFF"
                    }

                },

                outlinedPrimary: {

                    color: "#76520D",
                    borderColor: "#B58B2A",

                    "&:hover": {
                        backgroundColor: "#F8F0DC",
                        borderColor: "#8C6310"
                    }

                },

                textPrimary: {

                    color: "#8C6310",

                    "&:hover": {
                        backgroundColor: "#F8F0DC"
                    }

                }

            }

        },


        // -------------------------------------------------
        // ICON BUTTONS
        // -------------------------------------------------

        MuiIconButton: {

            styleOverrides: {

                root: {

                    color: "#76520D",

                    "&:hover": {
                        backgroundColor: "#F6EDD8"
                    }

                }

            }

        },


        // -------------------------------------------------
        // PAPER AND CARDS
        // -------------------------------------------------

        MuiPaper: {

            styleOverrides: {

                root: {
                    backgroundImage: "none"
                },

                outlined: {
                    borderColor: "#E7DCC2"
                }

            }

        },


        MuiCard: {

            styleOverrides: {

                root: {
                    backgroundColor: "#FFFDF8",
                    borderColor: "#E7DCC2",
                    borderRadius: 10,
                    boxShadow: "0 2px 8px rgba(75, 54, 20, 0.045)"
                }

            }

        },


        // -------------------------------------------------
        // TEXT FIELDS
        // -------------------------------------------------

        MuiOutlinedInput: {

            styleOverrides: {

                root: {

                    backgroundColor: "#FFFFFF",
                    borderRadius: 7,

                    "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#D9CBAA"
                    },

                    "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#B58B2A"
                    },

                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#A87916",
                        borderWidth: 2
                    }

                },

                input: {
                    color: "#382B16"
                }

            }

        },


        MuiInputLabel: {

            styleOverrides: {

                root: {

                    color: "#78684A",

                    "&.Mui-focused": {
                        color: "#8C6310"
                    }

                }

            }

        },


        // -------------------------------------------------
        // SELECT AND DROPDOWN
        // -------------------------------------------------

        MuiSelect: {

            styleOverrides: {

                icon: {
                    color: "#8C6310"
                }

            }

        },


        MuiMenuItem: {

            styleOverrides: {

                root: {

                    "&:hover": {
                        backgroundColor: "#F8F0DC"
                    },

                    "&.Mui-selected": {

                        backgroundColor: "#F4E8C8",

                        color: "#76520D",

                        "&:hover": {
                            backgroundColor: "#EEDDB1"
                        }

                    }

                }

            }

        },


        // -------------------------------------------------
        // DATA GRID
        // -------------------------------------------------

        MuiDataGrid: {

            styleOverrides: {

                root: {

                    borderColor: "#E4D8BD",

                    borderRadius: 8,

                    backgroundColor: "#FFFDF8",

                    color: "#382B16",

                    "--DataGrid-t-color-primary": "#A87916",

                    "& .MuiDataGrid-columnHeaders": {

                        backgroundColor: "#F3E9D0",

                        color: "#493718",

                        fontWeight: 700,

                        borderBottom: "1px solid #DCC99E"

                    },

                    "& .MuiDataGrid-columnHeader": {

                        backgroundColor: "#F3E9D0"
                    },

                    "& .MuiDataGrid-columnHeaderTitle": {

                        fontWeight: 700,

                        color: "#493718"

                    },

                    "& .MuiDataGrid-row": {

                        backgroundColor: "#FFFDF8",

                        "&:hover": {

                            backgroundColor: "#FAF4E7"

                        },

                        "&.Mui-selected": {

                            backgroundColor: "#F7EFD9",

                            "&:hover": {

                                backgroundColor: "#F1E5C8"

                            }

                        }

                    },

                    "& .MuiDataGrid-cell": {

                        borderColor: "#EDE5D4",

                        color: "#493718"

                    },

                    "& .MuiDataGrid-cell:focus-within": {

                        outlineColor: "#B8860B"

                    },

                    "& .MuiDataGrid-columnSeparator": {

                        color: "#D4BE8C"

                    },

                    "& .MuiDataGrid-footerContainer": {

                        borderTop: "1px solid #E4D8BD",

                        backgroundColor: "#FFFDF8"

                    },

                    "& .MuiTablePagination-root": {

                        color: "#493718"

                    }

                }

            }

        },


        // -------------------------------------------------
        // TABLE COMPONENTS
        // -------------------------------------------------

        MuiTableCell: {

            styleOverrides: {

                root: {

                    borderColor: "#E7DCC2",

                    color: "#382B16"

                },

                head: {

                    backgroundColor: "#F3E9D0",

                    color: "#493718",

                    fontWeight: 700

                }

            }

        },


        MuiTableRow: {

            styleOverrides: {

                root: {

                    "&:hover": {
                        backgroundColor: "#FAF4E7"
                    }

                }

            }

        },


        // -------------------------------------------------
        // DIALOGS
        // -------------------------------------------------

        MuiDialog: {

            styleOverrides: {

                paper: {

                    backgroundColor: "#FFFDF8",

                    borderRadius: 12,

                    border: "1px solid #E7DCC2"

                }

            }

        },


        MuiDialogTitle: {

            styleOverrides: {

                root: {

                    color: "#382B16",

                    fontWeight: 700

                }

            }

        },


        // -------------------------------------------------
        // DIVIDERS
        // -------------------------------------------------

        MuiDivider: {

            styleOverrides: {

                root: {

                    borderColor: "#E7DCC2"

                }

            }

        },


        // -------------------------------------------------
        // TABS
        // -------------------------------------------------

        MuiTabs: {

            styleOverrides: {

                indicator: {

                    backgroundColor: "#B8860B",

                    height: 3,

                    borderRadius: 3

                }

            }

        },


        MuiTab: {

            styleOverrides: {

                root: {

                    color: "#78684A",

                    fontWeight: 600,

                    textTransform: "none",

                    "&.Mui-selected": {

                        color: "#76520D"

                    }

                }

            }

        },


        // -------------------------------------------------
        // CHECKBOXES AND RADIO BUTTONS
        // -------------------------------------------------

        MuiCheckbox: {

            styleOverrides: {

                root: {

                    color: "#B58B2A",

                    "&.Mui-checked": {
                        color: "#A87916"
                    }

                }

            }

        },


        MuiRadio: {

            styleOverrides: {

                root: {

                    color: "#B58B2A",

                    "&.Mui-checked": {
                        color: "#A87916"
                    }

                }

            }

        },


        // -------------------------------------------------
        // CHIPS
        // -------------------------------------------------

        MuiChip: {

            styleOverrides: {

                root: {

                    borderRadius: 6,

                    fontWeight: 600

                },

                outlined: {

                    borderColor: "#D9CBAA"

                }

            }

        },


        // -------------------------------------------------
        // ALERTS
        // -------------------------------------------------

        MuiAlert: {

            styleOverrides: {

                root: {

                    borderRadius: 8

                }

            }

        },


        // -------------------------------------------------
        // TOOLTIP
        // -------------------------------------------------

        MuiTooltip: {

            styleOverrides: {

                tooltip: {

                    backgroundColor: "#403019",

                    color: "#FFFDF8",

                    fontSize: 12

                }

            }

        },


        // -------------------------------------------------
        // APP BAR
        // -------------------------------------------------

        MuiAppBar: {

            styleOverrides: {

                root: {

                    backgroundColor: "#FFFDF8",

                    color: "#382B16",

                    boxShadow: "0 2px 8px rgba(75, 54, 20, 0.08)"

                }

            }

        }

    }

});

export default brandTheme;