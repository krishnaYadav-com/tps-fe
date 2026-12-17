import React from "react";
import api from "./services/api";
import { Navigate, Link, useNavigate } from "react-router-dom";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from "@mui/material";

class AwaitingDeliveryPage extends React.Component {
  componentDidMount() {
    const parts = window.location.pathname
      .split("/")
      .filter(Boolean);
    const transactionId = parts[parts.length - 1];

    if (
      !transactionId ||
      Number.isNaN(Number(transactionId))
    ) {
      this.setState({
        loading: false,
        detailsLoading: false,
        error: "Transaction ID is missing or invalid."
      });
      return;
    }

    const numericTransactionId = Number(transactionId);

    this.setState({
      transactionId: numericTransactionId
    });

    this.loadSummary(numericTransactionId);
    this.loadDetails(numericTransactionId);
    this.loadInvoice(numericTransactionId);
  }

  constructor(props) {
    super(props);

    this.lrFileInput = React.createRef();

    this.state = {
      transactionId: null,
      summary: null,
      details: [],
      detailsLoading: true,
      detailsError: "",
      invoiceId: null,
      loading: true,
      submitting: false,
      error: "",
      message: "",
      messageSeverity: "success",
      delivered: "",
      paymentReceived: "",
      transportLoading: false,
      transportSaving: false,
      transportError: "",
      transportPartner: "",
      trackingId: "",
      estimatedDeliveryDate: "",
      transportCharges: "",
      lrReceipt: null,
      lrReceiptFileName: "",
      lrReceiptUploaded: false,
      transportDetailsSaved: false,
      transportDirty: false,
      backDialogOpen: false,
      redirectTo: ""
    };
  }

  getProgressStorageKey = (transactionId) => {
    return `tps_sales_delivery_progress_${transactionId}`;
  };

  readSavedProgress = (transactionId) => {
    try {
      const saved = localStorage.getItem(
        this.getProgressStorageKey(transactionId)
      );

      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.warn(
        "Unable to read saved delivery progress:",
        error
      );

      return null;
    }
  };

  clearSavedProgress = (transactionId) => {
    try {
      localStorage.removeItem(
        this.getProgressStorageKey(transactionId)
      );
    } catch (error) {
      console.warn(
        "Unable to clear saved delivery progress:",
        error
      );
    }
  };

  showSnackbar = (message, severity = "success") => {
    this.setState({
      message,
      messageSeverity: severity
    });
  };

  handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") {
      return;
    }

    this.setState({
      message: "",
      messageSeverity: "success"
    });
  };

  getTransaction = () => {
    const summary = this.state.summary || {};

    return summary.transaction || summary || {};
  };

  isThroughTransport = (transaction = null) => {
    const currentTransaction =
      transaction || this.getTransaction();

    return (
      String(currentTransaction.deliveryMode || "")
        .trim()
        .toLowerCase() === "through transport"
    );
  };

  getStagePath = (transaction, transactionId) => {
    const processStep = String(
      transaction.processStep || ""
    ).toUpperCase();

    if (
      processStep === "AWAITING_PAYMENT" ||
      processStep === "COMPLETED"
    ) {
      return `/awaiting-payment/${transactionId}`;
    }

    if (processStep === "DATA_INPUT") {
      return `/sales/${transactionId}`;
    }

    return "/sales";
  };

  loadSummary = (transactionId) => {
    api.get(`/sales/summary/${transactionId}`)
      .then((response) => {
        const data = response.data || {};

        const transaction =
          data.transaction ||
          data.transactionHeader ||
          data;

        const processStep = String(
          transaction.processStep || ""
        ).toUpperCase();

        if (processStep !== "AWAITING_DELIVERY") {
          this.clearSavedProgress(transactionId);

          this.setState({
            summary: {
              ...data,
              transaction
            },
            loading: false,
            redirectTo: this.getStagePath(
              transaction,
              transactionId
            )
          });

          return;
        }

        const savedProgress =
          this.readSavedProgress(transactionId);

        const delivered =
          savedProgress &&
          typeof savedProgress.delivered === "string"
            ? savedProgress.delivered
            : transaction.deliveryCompleted === true
              ? "yes"
              : transaction.deliveryCompleted === false
                ? "no"
                : "";

        const paymentReceived =
          savedProgress &&
          typeof savedProgress.paymentReceived === "string"
            ? savedProgress.paymentReceived
            : transaction.advancePaymentReceived === true
              ? "yes"
              : transaction.advancePaymentReceived === false
                ? "no"
                : "";

        this.setState({
          summary: {
            ...data,
            transaction
          },
          delivered,
          paymentReceived,
          loading: false,
          error: ""
        }, () => {
          if (this.isThroughTransport(transaction)) {
            this.loadTransportDetails(transactionId);
          }
        });
      })
      .catch((error) => {
        console.error(
          "Unable to load delivery transaction:",
          error
        );

        this.setState({
          loading: false,
          error: this.getErrorMessage(
            error,
            "Unable to load the transaction summary."
          )
        });
      });
  };

  loadTransportDetails = (transactionId) => {
    this.setState({
      transportLoading: true,
      transportError: ""
    });

    api.get(`/sales/transport/${transactionId}`)
      .then((response) => {
        const data = response.data || {};

        const receiptUploaded =
          data.lrReceiptUploaded === true;

        this.setState({
          transportLoading: false,
          transportPartner:
            data.transportPartner || "",
          trackingId:
            data.trackingId || "",
          estimatedDeliveryDate:
            data.estimatedDeliveryDate || "",
          transportCharges:
            data.transportCharges ?? "",
          lrReceiptFileName:
            data.lrReceiptFileName || "",
          lrReceiptUploaded:
            receiptUploaded,
          transportDetailsSaved:
            receiptUploaded,
          transportDirty: false,
          lrReceipt: null,
          transportError: ""
        });
      })
      .catch((error) => {
        console.error(
          "Unable to load transport details:",
          error
        );

        this.setState({
          transportLoading: false,
          transportError: ""
        });

        this.showSnackbar(
          this.getErrorMessage(
            error,
            "Unable to load transport details."
          ),
          "error"
        );
      });
  };

  loadDetails = (transactionId) => {
    api.get(`/sales/claim/${transactionId}`)
      .then((response) => {
        const details =
          this.extractDetails(response.data);

        this.setState({
          details,
          detailsLoading: false,
          detailsError:
            details.length === 0
              ? "No saved item details were returned for this transaction."
              : ""
        });
      })
      .catch((error) => {
        console.error(
          "Unable to load saved transaction items:",
          error
        );

        this.setState({
          detailsLoading: false,
          detailsError: this.getErrorMessage(
            error,
            "Unable to load the saved item details."
          )
        });
      });
  };

  extractDetails = (payload) => {
    if (!payload || typeof payload !== "object") {
      return [];
    }

    const roots = [
      payload,
      payload.data,
      payload.result
    ].filter(
      (value) =>
        value &&
        typeof value === "object"
    );

    const keys = [
      "details",
      "transactionDetails",
      "itemDetails",
      "salesDetails",
      "items"
    ];

    for (const root of roots) {
      for (const key of keys) {
        if (Array.isArray(root[key])) {
          return root[key];
        }
      }
    }

    for (const root of roots) {
      const arrays =
        Object.values(root).filter(Array.isArray);

      const matchingArray = arrays.find(
        (array) =>
          array.length > 0 &&
          array.some(
            (item) =>
              item &&
              typeof item === "object" &&
              (
                "itemCode" in item ||
                "quantity" in item ||
                "rate" in item
              )
          )
      );

      if (matchingArray) {
        return matchingArray;
      }
    }

    return [];
  };

  loadInvoice = (transactionId) => {
    api.get(`/invoice/by-transaction/${transactionId}`)
      .then((response) => {
        this.setState({
          invoiceId:
            response.data?.invoiceId || null
        });
      })
      .catch(() => {
        this.setState({
          invoiceId: null
        });
      });
  };

  getErrorMessage = (error, fallback) => {
    if (error.response && error.response.data) {
      const data = error.response.data;

      if (typeof data === "string") {
        return data;
      }

      if (data.message) {
        return data.message;
      }
    }

    return error.message || fallback;
  };

  formatAmount = (amount) => {
    return `₹${Number(amount || 0).toLocaleString(
      "en-IN",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    )}`;
  };

  handleDeliveryChange = (event) => {
    const delivered = event.target.value;

    this.setState({
      delivered,
      paymentReceived:
        delivered === "yes"
          ? this.state.paymentReceived
          : "",
      error: ""
    });
  };

  handlePaymentChange = (event) => {
    this.setState({
      paymentReceived: event.target.value,
      error: ""
    });
  };

  handleTransportFieldChange = (field) => (event) => {
    this.setState({
      [field]: event.target.value,
      transportDetailsSaved: false,
      transportDirty: true,
      error: "",
      transportError: ""
    });
  };

  handleReceiptChange = (event) => {
    const file =
      event.target.files &&
      event.target.files[0]
        ? event.target.files[0]
        : null;

    if (!file) {
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      this.setState({
        transportError: ""
      });

      this.showSnackbar(
        "LR receipt must be a PDF, JPG or PNG file.",
        "warning"
      );

      event.target.value = "";

      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.setState({
        transportError: ""
      });

      this.showSnackbar(
        "LR receipt must not exceed 10 MB.",
        "warning"
      );

      event.target.value = "";

      return;
    }

    this.setState({
      lrReceipt: file,
      lrReceiptFileName: file.name,
      lrReceiptUploaded: false,
      transportDetailsSaved: false,
      transportDirty: true,
      transportError: ""
    });
  };

  buildTransportFormData = (receiptFile) => {
    const formData = new FormData();

    formData.append(
      "transportPartner",
      this.state.transportPartner.trim()
    );

    formData.append(
      "trackingId",
      this.state.trackingId.trim()
    );

    formData.append(
      "estimatedDeliveryDate",
      this.state.estimatedDeliveryDate
    );

    formData.append(
      "transportCharges",
      String(this.state.transportCharges)
    );

    formData.append(
      "lrReceipt",
      receiptFile,
      receiptFile.name || "lr-receipt"
    );

    return formData;
  };

  handleSaveTransportDetails = () => {
    const {
      transactionId,
      transportPartner,
      trackingId,
      estimatedDeliveryDate,
      transportCharges,
      lrReceipt,
      lrReceiptUploaded,
      transportSaving
    } = this.state;

    if (transportSaving) {
      return;
    }

    if (!transportPartner.trim()) {
      this.showSnackbar(
        "Please enter the delivery partner name.",
        "warning"
      );

      return;
    }

    if (!trackingId.trim()) {
      this.showSnackbar(
        "Please enter the tracking ID / LR number.",
        "warning"
      );

      return;
    }

    if (!estimatedDeliveryDate) {
      this.showSnackbar(
        "Please select the estimated delivery date.",
        "warning"
      );

      return;
    }

    if (
      transportCharges === "" ||
      !Number.isFinite(Number(transportCharges)) ||
      Number(transportCharges) < 0
    ) {
      this.showSnackbar(
        "Please enter valid transport charges (zero or more).",
        "warning"
      );

      return;
    }

    if (!lrReceipt && !lrReceiptUploaded) {
      this.showSnackbar(
        "Please upload the LR receipt.",
        "warning"
      );

      return;
    }

    this.setState({
      transportSaving: true,
      transportError: "",
      error: ""
    });

    const receiptPromise = lrReceipt
      ? Promise.resolve(lrReceipt)
      : api.get(
        `/sales/transport/${transactionId}/lr-receipt`,
        {
          responseType: "blob"
        }
      ).then((response) => {
        const blob = response.data;

        const filename =
          this.state.lrReceiptFileName || "lr-receipt";

        return new File(
          [blob],
          filename,
          {
            type: blob.type || "application/pdf"
          }
        );
      });

    receiptPromise
      .then((receiptFile) => {
        const formData =
          this.buildTransportFormData(receiptFile);

        return api.post(
          `/sales/transport/${transactionId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data"
            }
          }
        );
      })
      .then((response) => {
        const data = response.data || {};

        this.setState({
          transportSaving: false,
          transportDetailsSaved: true,
          transportDirty: false,
          lrReceiptUploaded: true,
          lrReceipt: null,
          lrReceiptFileName:
            data.lrReceiptFileName ||
            this.state.lrReceiptFileName,
          transportError: ""
        });

        this.showSnackbar(
          "Transport details and LR receipt saved successfully.",
          "success"
        );

        if (this.lrFileInput.current) {
          this.lrFileInput.current.value = "";
        }
      })
      .catch((error) => {
        console.error(
          "Unable to save transport details:",
          error
        );

        this.setState({
          transportSaving: false,
          transportError: ""
        });

        this.showSnackbar(
          this.getErrorMessage(
            error,
            "Unable to save transport details."
          ),
          "error"
        );
      });
  };

  handleDownloadReceipt = () => {
    const {
      transactionId,
      lrReceiptFileName
    } = this.state;

    if (!transactionId) {
      return;
    }

    api.get(
      `/sales/transport/${transactionId}/lr-receipt`,
      {
        responseType: "blob"
      }
    )
      .then((response) => {
        const url =
          window.URL.createObjectURL(response.data);

        const anchor =
          document.createElement("a");

        anchor.href = url;

        anchor.download =
          lrReceiptFileName || "lr-receipt";

        document.body.appendChild(anchor);

        anchor.click();

        anchor.remove();

        window.URL.revokeObjectURL(url);
      })
      .catch((error) => {
        this.showSnackbar(
          this.getErrorMessage(
            error,
            "Unable to download the LR receipt."
          ),
          "error"
        );
      });
  };

  handleViewInvoice = () => {
    if (!this.state.invoiceId) {
      alert("No saved invoice was found.");
      return;
    }

    /*
     * IMPORTANT FIX:
     *
     * Do not use window.open() here.
     *
     * The authentication token is stored in memory by authStore.
     * A newly opened tab does not inherit that token.
     *
     * Navigate in the same React application so the current
     * authenticated session remains available.
     */

    if (typeof this.props.navigate === "function") {
      this.props.navigate(
        `/invoice-preview/${this.state.invoiceId}`
      );
    } else {
      console.error(
        "React Router navigation is unavailable for invoice preview."
      );
    }
  };

  handleBackToSales = () => {
    if (
      this.state.submitting ||
      this.state.transportSaving
    ) {
      return;
    }

    this.setState({
      backDialogOpen: true
    });
  };

  handleCancelBack = () => {
    this.setState({
      backDialogOpen: false
    });
  };

  handleSaveAndReturn = () => {
    const {
      transactionId,
      delivered,
      paymentReceived
    } = this.state;

    if (!transactionId) {
      return;
    }

    if (
      this.isThroughTransport() &&
      this.state.transportDirty
    ) {
      this.showSnackbar(
        "Please save the changed transport details and LR receipt before returning to Sales.",
        "warning"
      );

      return;
    }

    try {
      localStorage.setItem(
        this.getProgressStorageKey(transactionId),
        JSON.stringify({
          delivered,
          paymentReceived,
          savedAt: new Date().toISOString()
        })
      );

      this.setState({
        backDialogOpen: false,
        redirectTo: "/sales"
      });
    } catch (error) {
      console.error(
        "Unable to save delivery progress:",
        error
      );

      this.setState({
        backDialogOpen: false,
        error: ""
      });

      this.showSnackbar(
        "Unable to save your progress in browser storage. Please check browser storage permissions.",
        "error"
      );
    }
  };

  handleSubmitDelivery = () => {
    const {
      transactionId,
      delivered,
      paymentReceived,
      submitting
    } = this.state;

    if (!delivered) {
      this.setState({
        error: ""
      });

      this.showSnackbar(
        "Please select whether the product has been delivered.",
        "warning"
      );

      return;
    }

    if (
      this.isThroughTransport() &&
      !this.state.transportDetailsSaved
    ) {
      this.showSnackbar(
        "Please save the delivery partner, tracking ID, estimated delivery date, transport charges and LR receipt before confirming the delivery status.",
        "warning"
      );

      return;
    }

    if (
      delivered === "yes" &&
      !paymentReceived
    ) {
      this.setState({
        error: ""
      });

      this.showSnackbar(
        "Please confirm whether the customer's invoice payment has already been received.",
        "warning"
      );

      return;
    }

    if (submitting) {
      return;
    }

    this.setState({
      submitting: true,
      error: ""
    });

    const params = {
      delivered: delivered === "yes"
    };

    if (delivered === "yes") {
      params.paymentAlreadyReceived =
        paymentReceived === "yes";
    }

    api.post(
      `/sales/awaiting-delivery/${transactionId}`,
      null,
      { params }
    )
      .then((response) => {
        const transaction = response.data || {};

        const processStep = String(
          transaction.processStep || ""
        ).toUpperCase();

        const updatedSummary = {
          ...(this.state.summary || {}),
          transaction
        };

        this.clearSavedProgress(transactionId);

        if (!params.delivered) {
          this.setState({
            summary: updatedSummary,
            delivered: "no",
            paymentReceived: "",
            submitting: false,
            error: ""
          });

          this.showSnackbar(
            "Delivery status saved. The transaction remains Awaiting Delivery.",
            "success"
          );

          return;
        }

        if (
          processStep === "AWAITING_PAYMENT" ||
          processStep === "COMPLETED"
        ) {
          this.setState({
            submitting: false,
            redirectTo:
              `/awaiting-payment/${transactionId}`
          });

          return;
        }

        this.setState({
          summary: updatedSummary,
          submitting: false,
          error: ""
        });

        this.showSnackbar(
          "Delivery status saved successfully.",
          "success"
        );
      })
      .catch((error) => {
        console.error(
          "Unable to update delivery status:",
          error
        );

        this.setState({
          submitting: false,
          error: ""
        });

        this.showSnackbar(
          this.getErrorMessage(
            error,
            "Unable to update the delivery status."
          ),
          "error"
        );
      });
  };

  renderTransportSection = (transaction) => {
    if (!this.isThroughTransport(transaction)) {
      return null;
    }

    const {
      transportLoading,
      transportSaving,
      transportPartner,
      trackingId,
      estimatedDeliveryDate,
      transportCharges,
      lrReceipt,
      lrReceiptFileName,
      lrReceiptUploaded,
      transportDetailsSaved
    } = this.state;

    return (
      <Card
        variant="outlined"
        style={{
          marginTop: "18px",
          borderColor: "#cbd5e1"
        }}
      >
        <CardContent>
          <Typography
            variant="h6"
            fontWeight="bold"
          >
            Transport & LR Details
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            style={{
              marginTop: "6px",
              marginBottom: "18px"
            }}
          >
            This transaction is configured for Through
            Transport. Enter the carrier and consignment
            details and upload the LR receipt.
          </Typography>

          {transportLoading ? (
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              style={{ padding: "12px 0" }}
            >
              <CircularProgress size={20} />

              <Typography variant="body2">
                Loading saved transport details...
              </Typography>
            </Stack>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "18px"
                }}
              >
                <TextField
                  label="Delivery Partner / Transport Company"
                  value={transportPartner}
                  onChange={
                    this.handleTransportFieldChange(
                      "transportPartner"
                    )
                  }
                  fullWidth
                  required
                />

                <TextField
                  label="Tracking ID / LR Number"
                  value={trackingId}
                  onChange={
                    this.handleTransportFieldChange(
                      "trackingId"
                    )
                  }
                  fullWidth
                  required
                />

                <TextField
                  label="Estimated Delivery Date"
                  type="date"
                  value={estimatedDeliveryDate}
                  onChange={
                    this.handleTransportFieldChange(
                      "estimatedDeliveryDate"
                    )
                  }
                  fullWidth
                  required
                  InputLabelProps={{
                    shrink: true
                  }}
                  inputProps={{
                    min:
                      transaction.transactionDate ||
                      undefined
                  }}
                />

                <TextField
                  label="Transport Charges"
                  type="number"
                  value={transportCharges}
                  onChange={
                    this.handleTransportFieldChange(
                      "transportCharges"
                    )
                  }
                  fullWidth
                  required
                  inputProps={{
                    min: 0,
                    step: "0.01"
                  }}
                />
              </div>

              <Divider
                style={{
                  margin: "20px 0"
                }}
              />

              <Stack
                direction={{
                  xs: "column",
                  sm: "row"
                }}
                spacing={2}
                alignItems={{
                  sm: "center"
                }}
              >
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={
                    <CloudUploadOutlinedIcon />
                  }
                >
                  {
                    lrReceipt || lrReceiptUploaded
                      ? "Replace LR Receipt"
                      : "Upload LR Receipt"
                  }

                  <input
                    ref={this.lrFileInput}
                    hidden
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={this.handleReceiptChange}
                  />
                </Button>

                <div
                  style={{
                    flex: 1,
                    minWidth: 0
                  }}
                >
                  <Typography
                    variant="body2"
                    fontWeight={600}
                  >
                    {
                      lrReceiptFileName ||
                      "No LR receipt selected"
                    }
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Accepted formats: PDF, JPG or PNG.
                    Maximum size: 10 MB.
                  </Typography>
                </div>

                {lrReceiptUploaded && !lrReceipt && (
                  <Button
                    variant="text"
                    startIcon={
                      <DownloadOutlinedIcon />
                    }
                    onClick={
                      this.handleDownloadReceipt
                    }
                  >
                    View / Download
                  </Button>
                )}
              </Stack>

              {transportDetailsSaved &&
                !this.state.transportDirty && (
                <Alert
                  severity="success"
                  style={{ marginTop: "16px" }}
                >
                  Transport details and LR receipt are saved.
                </Alert>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "18px"
                }}
              >
                <Button
                  variant="contained"
                  onClick={
                    this.handleSaveTransportDetails
                  }
                  disabled={transportSaving}
                  startIcon={
                    transportSaving
                      ? (
                        <CircularProgress
                          size={16}
                          color="inherit"
                        />
                      )
                      : null
                  }
                >
                  {
                    transportSaving
                      ? "Saving Transport Details..."
                      : "Save Transport Details"
                  }
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    );
  };

  renderItemsTable = () => {
    const {
      details,
      detailsLoading,
      detailsError
    } = this.state;

    if (detailsLoading) {
      return (
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          style={{ padding: "20px" }}
        >
          <CircularProgress size={20} />

          <Typography variant="body2">
            Loading saved item details...
          </Typography>
        </Stack>
      );
    }

    if (detailsError) {
      return (
        <Alert severity="warning">
          {detailsError}
        </Alert>
      );
    }

    return (
      <TableContainer
        component={Paper}
        variant="outlined"
        style={{ marginTop: "10px" }}
      >
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Item Code</TableCell>
              <TableCell>Item Name</TableCell>
              <TableCell>HSN</TableCell>
              <TableCell align="right">Quantity</TableCell>
              <TableCell align="right">Rate</TableCell>
              <TableCell align="right">GST %</TableCell>
              <TableCell align="right">Tax Amount</TableCell>
              <TableCell align="right">Line Total</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {details.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  align="center"
                >
                  No items found.
                </TableCell>
              </TableRow>
            ) : (
              details.map((item, index) => (
                <TableRow
                  key={
                    item.transactionDetailId ||
                    `${item.itemCode}-${index}`
                  }
                >
                  <TableCell>
                    {item.itemCode ?? "—"}
                  </TableCell>

                  <TableCell>
                    {item.itemName || "—"}
                  </TableCell>

                  <TableCell>
                    {item.hsn || "—"}
                  </TableCell>

                  <TableCell align="right">
                    {item.quantity ?? 0}

                    {item.unitOfMeasure
                      ? ` ${item.unitOfMeasure}`
                      : ""}
                  </TableCell>

                  <TableCell align="right">
                    {this.formatAmount(item.rate)}
                  </TableCell>

                  <TableCell align="right">
                    {Number(
                      item.gstPer || 0
                    ).toFixed(2)}%
                  </TableCell>

                  <TableCell align="right">
                    {this.formatAmount(item.taxAmount)}
                  </TableCell>

                  <TableCell align="right">
                    {this.formatAmount(
                      item.inclusiveAmount ??
                      (
                        Number(item.subAmount || 0) +
                        Number(item.taxAmount || 0)
                      )
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  renderTransactionSummary = () => {
    const { summary } = this.state;

    if (!summary) {
      return null;
    }

    const transaction =
      summary.transaction || summary;

    const party =
      summary.party || {};

    return (
      <Card
        variant="outlined"
        style={{ marginTop: "22px" }}
      >
        <CardContent>
          <Typography
            variant="h6"
            fontWeight="bold"
          >
            Transaction Summary
          </Typography>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "16px",
              marginTop: "18px",
              marginBottom: "20px"
            }}
          >
            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Transaction Number
              </Typography>

              <Typography fontWeight="medium">
                {transaction.transactionNo ||
                  transaction.transactionId ||
                  "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Transaction Date
              </Typography>

              <Typography fontWeight="medium">
                {transaction.transactionDate || "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Party
              </Typography>

              <Typography fontWeight="medium">
                {party.partyName ||
                  party.name ||
                  transaction.partyCode ||
                  "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Party Code
              </Typography>

              <Typography fontWeight="medium">
                {transaction.partyCode || "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Delivery Mode
              </Typography>

              <Typography fontWeight="medium">
                {transaction.deliveryMode || "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Transport Payment Terms
              </Typography>

              <Typography fontWeight="medium">
                {transaction.deliveryPaymentTerms || "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Customer Payment Terms
              </Typography>

              <Typography fontWeight="medium">
                {transaction.paymentTerms || "—"}
              </Typography>
            </div>

            <div>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Payment Due Date
              </Typography>

              <Typography fontWeight="medium">
                {transaction.paymentDueDate || "—"}
              </Typography>
            </div>
          </div>

          <Divider
            style={{ marginBottom: "16px" }}
          />

          <Typography
            variant="subtitle1"
            fontWeight="bold"
          >
            Items Entered During Data Input
          </Typography>

          {this.renderItemsTable()}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "18px"
            }}
          >
            <div style={{ minWidth: "230px" }}>
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Subtotal: {this.formatAmount(transaction.subtotal)}
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
              >
                GST: {this.formatAmount(transaction.gstAmount)}
              </Typography>

              <Typography
                variant="h6"
                fontWeight="bold"
                style={{ marginTop: "6px" }}
              >
                Total: {this.formatAmount(transaction.totalAmount)}
              </Typography>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  render() {
    const {
      summary,
      loading,
      error,
      redirectTo,
      backDialogOpen,
      delivered,
      paymentReceived,
      submitting,
      message,
      messageSeverity
    } = this.state;

    if (redirectTo) {
      return (
        <Navigate
          to={redirectTo}
          replace
        />
      );
    }

    if (loading) {
      return (
        <div
          style={{
            padding: "40px",
            textAlign: "center"
          }}
        >
          <CircularProgress />

          <Typography
            style={{ marginTop: "12px" }}
          >
            Loading delivery information...
          </Typography>
        </div>
      );
    }

    if (error && !summary) {
      return (
        <div style={{ padding: "24px" }}>
          <Alert severity="error">
            {error}
          </Alert>

          <Button
            component={Link}
            to="/sales"
            style={{ marginTop: "16px" }}
          >
            Back to Sales
          </Button>
        </div>
      );
    }

    const transaction =
      summary?.transaction ||
      summary ||
      {};

    const throughTransport =
      this.isThroughTransport(transaction);

    return (
      <div
        style={{
          padding: "24px",
          maxWidth: "1450px",
          margin: "0 auto"
        }}
      >
        {/* PAGE HEADING */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px"
          }}
        >
          <div>
            <Typography
              variant="h4"
              fontWeight="bold"
            >
              Awaiting Delivery
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              style={{ marginTop: "6px" }}
            >
              Transaction:{" "}

              {transaction.transactionNo ||
                transaction.transactionId ||
                this.state.transactionId}
            </Typography>
          </div>

          <Button
            variant="outlined"
            onClick={this.handleBackToSales}
            disabled={
              submitting ||
              this.state.transportSaving
            }
          >
            Back to Sales
          </Button>
        </div>

        {/* DELIVERY CONFIRMATION */}

        <Card variant="outlined">
          <CardContent>
            <Typography
              variant="h6"
              fontWeight="bold"
            >
              Delivery Confirmation
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              style={{
                marginTop: "8px",
                marginBottom: "16px"
              }}
            >
              Selected delivery mode:{" "}

              <strong>
                {transaction.deliveryMode || "Not specified"}
              </strong>
            </Typography>

            {/* VALIDATION MESSAGES ARE DISPLAYED THROUGH THE SNACKBAR */}

            {/* DELIVERY COMPLETION QUESTION */}

            <FormControl component="fieldset">
              <FormLabel component="legend">
                Has the product been delivered using the
                selected delivery mode?
              </FormLabel>

              <RadioGroup
                value={delivered}
                onChange={this.handleDeliveryChange}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  gap: "18px",
                  marginTop: "8px"
                }}
              >
                <FormControlLabel
                  value="yes"
                  control={<Radio />}
                  label="Yes, delivered"
                />

                <FormControlLabel
                  value="no"
                  control={<Radio />}
                  label="No, not yet delivered"
                />
              </RadioGroup>
            </FormControl>

            {/* THROUGH TRANSPORT SECTION */}

            {throughTransport &&
              this.renderTransportSection(transaction)}

            {/* CUSTOMER PAYMENT QUESTION */}

            {delivered === "yes" && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "16px",
                  background: "#f8fafc",
                  borderRadius: "8px"
                }}
              >
                <FormControl component="fieldset">
                  <FormLabel component="legend">
                    Has the customer's invoice payment
                    already been received?
                  </FormLabel>

                  <RadioGroup
                    value={paymentReceived}
                    onChange={this.handlePaymentChange}
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      gap: "18px",
                      marginTop: "8px"
                    }}
                  >
                    <FormControlLabel
                      value="yes"
                      control={<Radio />}
                      label="Yes, payment received"
                    />

                    <FormControlLabel
                      value="no"
                      control={<Radio />}
                      label="No, payment pending"
                    />
                  </RadioGroup>
                </FormControl>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  style={{ marginTop: "8px" }}
                >
                  This question refers to payment for the
                  sales invoice, not transport charges.
                </Typography>
              </div>
            )}

            {/* ACTION BUTTONS */}

            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "22px"
              }}
            >
              <Button
                variant="contained"
                onClick={this.handleSubmitDelivery}
                disabled={
                  submitting ||
                  this.state.transportSaving ||
                  (
                    throughTransport &&
                    this.state.transportLoading
                  )
                }
              >
                {submitting
                  ? "Saving..."
                  : "Confirm Delivery Status"}
              </Button>

              {this.state.invoiceId && (
                <Button
                  variant="outlined"
                  onClick={this.handleViewInvoice}
                >
                  View / Reprint Invoice
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* TRANSACTION SUMMARY */}

        {this.renderTransactionSummary()}

        {/* SNACKBAR: SUCCESS, WARNING AND INFORMATION */}

        <Snackbar
          open={Boolean(message)}
          autoHideDuration={5000}
          onClose={this.handleSnackbarClose}
          anchorOrigin={{
            vertical: "top",
            horizontal: "center"
          }}
        >
          <Alert
            severity={messageSeverity}
            variant="filled"
            onClose={this.handleSnackbarClose}
            sx={{
              minWidth: {
                xs: "auto",
                sm: "420px"
              },
              maxWidth: "600px",
              alignItems: "center",
              boxShadow: 3
            }}
          >
            {message}
          </Alert>
        </Snackbar>

        {/* SAVE PROGRESS DIALOG */}

        <Dialog
          open={backDialogOpen}
          onClose={this.handleCancelBack}
        >
          <DialogTitle>
            Save Progress and Return to Sales?
          </DialogTitle>

          <DialogContent>
            <DialogContentText>
              Your delivery and payment selections will be
              saved in this browser. The actual delivery and
              payment status will not change until you confirm
              it. For Through Transport, save any changed
              transport details and LR receipt before returning.
            </DialogContentText>
          </DialogContent>

          <DialogActions>
            <Button
              onClick={this.handleCancelBack}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              onClick={this.handleSaveAndReturn}
            >
              Save & Return to Sales
            </Button>
          </DialogActions>
        </Dialog>
      </div>
    );
  }
}

function AwaitingDeliveryPageWithNavigation(props) {
  const navigate = useNavigate();

  return (
    <AwaitingDeliveryPage
      {...props}
      navigate={navigate}
    />
  );
}

export default AwaitingDeliveryPageWithNavigation;