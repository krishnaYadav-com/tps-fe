
import React from "react";

import {
    Alert,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Divider,
    MenuItem,
    TextField,
    Typography
} from "@mui/material";

import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";

import api from "./services/api";
import "./DashboardPage.css";


const MONTHS = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
];


class DashboardPage extends React.Component {

    constructor(props) {
        super(props);

        const now = new Date();

        const todayLocal =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        const fyStart =
            now.getMonth() >= 3
                ? now.getFullYear()
                : now.getFullYear() - 1;

        this.state = {

            period: "MONTH",

            month: String(now.getMonth() + 1),

            year: String(now.getFullYear()),

            financialYearStart: String(fyStart),

            from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`,

            to: todayLocal,

            dashboard: null,

            loading: true,

            error: ""

        };
    }


    componentDidMount() {
        this.loadDashboard();
    }


    // =====================================================
    // BUILD FILTER PARAMETERS
    // =====================================================

    getRequestParams = () => {

        const {
            period,
            month,
            year,
            financialYearStart,
            from,
            to
        } = this.state;

        if (period === "MONTH") {
            return {
                period,
                month: Number(month),
                year: Number(year)
            };
        }

        if (period === "YEAR") {
            return {
                period,
                financialYearStart: Number(financialYearStart)
            };
        }

        return {
            period,
            from,
            to
        };
    };


    // =====================================================
    // LOAD DASHBOARD
    // =====================================================

    loadDashboard = () => {

        this.setState({
            loading: true,
            error: ""
        });

        api.get(
            "/dashboard/overview",
            {
                params: this.getRequestParams()
            }
        )

            .then((response) => {

                this.setState({

                    dashboard: response.data || null,

                    loading: false,

                    error: ""

                });

            })

            .catch((error) => {

                console.error(
                    "Unable to load management dashboard:",
                    error
                );

                const message =
                    error.response?.data?.message ||
                    (
                        typeof error.response?.data === "string"
                            ? error.response.data
                            : "Unable to load the dashboard. Please check the backend service."
                    );

                this.setState({

                    loading: false,

                    error: message

                });

            });
    };


    // =====================================================
    // FILTER HANDLERS
    // =====================================================

    handleFilterChange = (field) => (event) => {

        this.setState({
            [field]: event.target.value
        });

    };


    handleApplyFilters = () => {

        if (this.state.period === "CUSTOM") {

            if (!this.state.from || !this.state.to) {

                this.setState({
                    error: "Select both From Date and To Date."
                });

                return;
            }

            if (this.state.from > this.state.to) {

                this.setState({
                    error: "From Date cannot be after To Date."
                });

                return;
            }

        }

        this.loadDashboard();

    };


    // =====================================================
    // FORMATTING
    // =====================================================

    formatMoney = (value) => {

        if (value === null || value === undefined) {
            return "Not available";
        }

        return new Intl.NumberFormat(
            "en-IN",
            {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0
            }
        ).format(Number(value) || 0);

    };


    formatNumber = (value, digits = 0) => {

        return new Intl.NumberFormat(
            "en-IN",
            {
                maximumFractionDigits: digits
            }
        ).format(Number(value) || 0);

    };


    // =====================================================
    // KPI CARD
    // =====================================================

    renderKpi = (
        title,
        value,
        subtitle,
        icon
    ) => (

        <Card
            className="dashboard-kpi"
            elevation={0}
        >

            <CardContent>

                <div className="dashboard-kpi-top">

                    <Typography className="dashboard-kpi-label">
                        {title}
                    </Typography>

                    <span className="dashboard-kpi-icon">
                        {icon}
                    </span>

                </div>

                <Typography className="dashboard-kpi-value">
                    {value}
                </Typography>

                <Typography className="dashboard-kpi-subtitle">
                    {subtitle}
                </Typography>

            </CardContent>

        </Card>

    );


    // =====================================================
    // SALES VS PURCHASES CHART
    // =====================================================

    renderTrendChart = (trends) => {

        const rows = Array.isArray(trends)
            ? trends
            : [];

        const maxValue = Math.max(
            1,
            ...rows.flatMap((row) => [
                Number(row.sales) || 0,
                Number(row.purchases) || 0
            ])
        );

        if (!rows.length) {

            return (
                <div className="dashboard-empty">
                    No finalized transactions in this period.
                </div>
            );

        }

        return (

            <div className="dashboard-trend-chart">

                <div className="dashboard-chart-legend">

                    <span>
                        <i className="legend-sales" />
                        Sales
                    </span>

                    <span>
                        <i className="legend-purchases" />
                        Purchases
                    </span>

                </div>


                <div className="dashboard-trend-bars">

                    {rows.map((row) => {

                        const salesHeight = Math.max(
                            2,
                            ((Number(row.sales) || 0) / maxValue) * 100
                        );

                        const purchaseHeight = Math.max(
                            2,
                            ((Number(row.purchases) || 0) / maxValue) * 100
                        );

                        const label =
                            row.bucket?.length > 7
                                ? row.bucket.slice(5)
                                : row.bucket;

                        return (

                            <div
                                className="dashboard-trend-column"
                                key={row.bucket}
                                title={`${row.bucket} | Sales ${this.formatMoney(row.sales)} | Purchases ${this.formatMoney(row.purchases)}`}
                            >

                                <div className="dashboard-trend-bar-area">

                                    <div className="trend-bar-pair">

                                        <div
                                            className="trend-bar trend-bar-sales"
                                            style={{
                                                height: `${salesHeight}%`
                                            }}
                                        />

                                        <div
                                            className="trend-bar trend-bar-purchases"
                                            style={{
                                                height: `${purchaseHeight}%`
                                            }}
                                        />

                                    </div>

                                </div>

                                <span className="dashboard-trend-label">
                                    {label}
                                </span>

                            </div>

                        );

                    })}

                </div>

            </div>

        );

    };


    // =====================================================
    // EXPENSE BREAKDOWN
    // =====================================================

    renderExpenseBreakdown = (items) => {

        const rows = Array.isArray(items)
            ? items
            : [];

        const maxValue = Math.max(
            1,
            ...rows.map((row) => Number(row.amount) || 0)
        );

        if (!rows.length) {

            return (
                <div className="dashboard-empty">
                    No expenses recorded in this period.
                </div>
            );

        }

        return (

            <div className="dashboard-ranking-list">

                {rows.map((row) => (

                    <div
                        className="dashboard-ranking-row"
                        key={row.category}
                    >

                        <div className="dashboard-ranking-heading">

                            <span>
                                {row.category}
                            </span>

                            <strong>
                                {this.formatMoney(row.amount)}
                            </strong>

                        </div>


                        <div className="dashboard-progress-track">

                            <div
                                className="dashboard-progress-fill"
                                style={{
                                    width: `${Math.max(
                                        1,
                                        ((Number(row.amount) || 0) / maxValue) * 100
                                    )}%`
                                }}
                            />

                        </div>

                    </div>

                ))}

            </div>

        );

    };


    // =====================================================
    // TOP ITEM / CUSTOMER TABLE ROWS
    // =====================================================

    renderTableRows = (rows, type) => {

        if (!rows?.length) {

            return (
                <tr>
                    <td
                        colSpan="3"
                        className="dashboard-table-empty"
                    >
                        No records for this period.
                    </td>
                </tr>
            );

        }

        return rows.map((row, index) => (

            <tr
                key={`${type}-${row.itemCode ?? row.partyCode}-${index}`}
            >

                <td>
                    {
                        type === "items"
                            ? row.itemName || `Item ${row.itemCode}`
                            : row.partyName || `Party ${row.partyCode}`
                    }
                </td>

                <td>
                    {
                        type === "items"
                            ? this.formatNumber(row.quantitySold, 2)
                            : this.formatNumber(row.salesCount)
                    }
                </td>

                <td className="dashboard-table-amount">
                    {this.formatMoney(row.salesValue)}
                </td>

            </tr>

        ));

    };

    // =====================================================
    // RENDER
    // =====================================================

    render() {

        const {
            period,
            month,
            year,
            financialYearStart,
            from,
            to,
            dashboard,
            loading,
            error
        } = this.state;


        const kpis = dashboard?.kpis || {};

        const inventory =
            dashboard?.inventorySummary || {};

        const dataQuality =
            dashboard?.dataQuality || {};

        const profitAvailable =
            dataQuality.profitAvailable === true;

        const currentYear = new Date().getFullYear();

        const yearOptions = Array.from(
            { length: 8 },
            (_, i) => currentYear - 5 + i
        );

        const financialYears = Array.from(
            { length: 8 },
            (_, i) => currentYear - 5 + i
        );


        return (

            <div className="management-dashboard">


                {/* PAGE HEADING */}

                <div className="management-dashboard-heading">

                    <div>

                        <Typography
                            variant="h4"
                            className="management-dashboard-title"
                        >
                            Business Overview
                        </Typography>

                        <Typography className="management-dashboard-subtitle">
                            A consolidated view of sales, purchases, expenses and inventory performance.
                        </Typography>

                    </div>


                    <Button
                        className="dashboard-refresh-button"
                        variant="outlined"
                        startIcon={<RefreshOutlinedIcon />}
                        onClick={this.loadDashboard}
                        disabled={loading}
                    >
                        Refresh
                    </Button>

                </div>


                {/* PERIOD FILTER */}

                <Card
                    className="dashboard-filter-card"
                    elevation={0}
                >

                    <div className="dashboard-filter-grid">

                        <TextField
                            select
                            size="small"
                            label="View By"
                            value={period}
                            onChange={this.handleFilterChange("period")}
                        >

                            <MenuItem value="MONTH">
                                Monthly
                            </MenuItem>

                            <MenuItem value="YEAR">
                                Financial Year
                            </MenuItem>

                            <MenuItem value="CUSTOM">
                                Custom Date Range
                            </MenuItem>

                        </TextField>


                        {period === "MONTH" && (

                            <>

                                <TextField
                                    select
                                    size="small"
                                    label="Month"
                                    value={month}
                                    onChange={this.handleFilterChange("month")}
                                >

                                    {MONTHS.map((name, index) => (

                                        <MenuItem
                                            key={name}
                                            value={String(index + 1)}
                                        >
                                            {name}
                                        </MenuItem>

                                    ))}

                                </TextField>


                                <TextField
                                    select
                                    size="small"
                                    label="Calendar Year"
                                    value={year}
                                    onChange={this.handleFilterChange("year")}
                                >

                                    {yearOptions.map((value) => (

                                        <MenuItem
                                            key={value}
                                            value={String(value)}
                                        >
                                            {value}
                                        </MenuItem>

                                    ))}

                                </TextField>

                            </>

                        )}


                        {period === "YEAR" && (

                            <TextField
                                select
                                size="small"
                                label="Financial Year"
                                value={financialYearStart}
                                onChange={this.handleFilterChange("financialYearStart")}
                            >

                                {financialYears.map((value) => (

                                    <MenuItem
                                        key={value}
                                        value={String(value)}
                                    >
                                        FY {value}-{String((value + 1) % 100).padStart(2, "0")}
                                    </MenuItem>

                                ))}

                            </TextField>

                        )}


                        {period === "CUSTOM" && (

                            <>

                                <TextField
                                    size="small"
                                    type="date"
                                    label="From Date"
                                    value={from}
                                    onChange={this.handleFilterChange("from")}
                                    InputLabelProps={{
                                        shrink: true
                                    }}
                                />

                                <TextField
                                    size="small"
                                    type="date"
                                    label="To Date"
                                    value={to}
                                    onChange={this.handleFilterChange("to")}
                                    InputLabelProps={{
                                        shrink: true
                                    }}
                                />

                            </>

                        )}


                        <Button
                            className="dashboard-apply-button"
                            variant="contained"
                            onClick={this.handleApplyFilters}
                            disabled={loading}
                        >
                            Apply Filters
                        </Button>

                    </div>


                    {dashboard?.period && (

                        <Typography className="dashboard-period-label">
                            Showing: {dashboard.period.label}
                        </Typography>

                    )}

                </Card>


                {error && (

                    <Alert
                        severity="error"
                        className="dashboard-error"
                    >
                        {error}
                    </Alert>

                )}


                {loading && !dashboard ? (

                    <div className="dashboard-loading">

                        <CircularProgress />

                        <Typography>
                            Loading business performance...
                        </Typography>

                    </div>

                ) : dashboard ? (

                    <>


                        {/* FINANCIAL SNAPSHOT */}

                        <div className="dashboard-section-heading">

                            <Typography variant="h6">
                                Financial Snapshot
                            </Typography>

                            <Typography>
                                Values exclude GST unless explicitly stated.
                            </Typography>

                        </div>


                        <div className="dashboard-kpi-grid">

                            {this.renderKpi(
                                "Gross Sales",
                                this.formatMoney(kpis.grossSales),
                                `${this.formatNumber(kpis.salesCount)} finalized sales`,
                                <TrendingUpOutlinedIcon />
                            )}

                            {this.renderKpi(
                                "Gross Purchases",
                                this.formatMoney(kpis.grossPurchases),
                                `${this.formatNumber(kpis.purchaseCount)} submitted purchase orders`,
                                <ShoppingCartOutlinedIcon />
                            )}

                            {this.renderKpi(
                                "Operating Expenses",
                                this.formatMoney(kpis.expensesIncurred),
                                "Expenses recorded in selected period",
                                <ReceiptLongOutlinedIcon />
                            )}

                            {this.renderKpi(
                                "Receivables",
                                this.formatMoney(kpis.receivables),
                                `${this.formatNumber(kpis.receivableCount)} sales transactions awaiting payment`,
                                <AccountBalanceWalletOutlinedIcon />
                            )}

                        </div>


                        {/* SECONDARY FINANCIAL METRICS */}

                        <div className="dashboard-secondary-grid">

                            <div className="dashboard-mini-metric">
                                <span>Average Sales Value</span>
                                <strong>{this.formatMoney(kpis.averageSalesValue)}</strong>
                            </div>

                            <div className="dashboard-mini-metric">
                                <span>Cost of Goods Sold</span>
                                <strong>
                                    {
                                        kpis.costOfGoodsSold == null
                                            ? "Not available"
                                            : this.formatMoney(kpis.costOfGoodsSold)
                                    }
                                </strong>
                            </div>

                            <div className="dashboard-mini-metric">
                                <span>Sales GST</span>
                                <strong>{this.formatMoney(kpis.salesGst)}</strong>
                            </div>

                            <div className="dashboard-mini-metric">
                                <span>Purchase GST</span>
                                <strong>{this.formatMoney(kpis.purchaseGst)}</strong>
                            </div>

                            <div className="dashboard-mini-metric">
                                <span>Expenses Paid / Pending</span>
                                <strong>
                                    {this.formatMoney(kpis.expensesPaid)} / {this.formatMoney(kpis.expensesPending)}
                                </strong>
                            </div>

                        </div>


                        {/* PROFITABILITY */}

                        <div className="dashboard-profit-grid">

                            <Card
                                className="dashboard-profit-card"
                                elevation={0}
                            >

                                <CardContent>

                                    <div className="dashboard-card-heading">

                                        <Typography variant="h6">
                                            Gross Profit
                                        </Typography>

                                        <Chip
                                            label={
                                                profitAvailable
                                                    ? "Cost tracked"
                                                    : "Cost data required"
                                            }
                                            size="small"
                                        />

                                    </div>

                                    <Typography className="dashboard-profit-unavailable">
                                        {
                                            profitAvailable
                                                ? this.formatMoney(kpis.grossProfit)
                                                : "Not yet measurable"
                                        }
                                    </Typography>

                                    <Typography className="dashboard-card-description">
                                        Gross Profit = Gross Sales − Cost of Goods Sold.
                                        Costs are captured using weighted-average inventory cost at the time of sales submission.
                                    </Typography>

                                </CardContent>

                            </Card>


                            <Card
                                className="dashboard-profit-card"
                                elevation={0}
                            >

                                <CardContent>

                                    <div className="dashboard-card-heading">

                                        <Typography variant="h6">
                                            Net Profit (Operating)
                                        </Typography>

                                        <Chip
                                            label={
                                                profitAvailable
                                                    ? "Cost tracked"
                                                    : "Cost data required"
                                            }
                                            size="small"
                                        />

                                    </div>

                                    <Typography className="dashboard-profit-unavailable">
                                        {
                                            profitAvailable
                                                ? this.formatMoney(kpis.netProfit)
                                                : "Not yet measurable"
                                        }
                                    </Typography>

                                    <Typography className="dashboard-card-description">
                                        Operating Net Profit = Gross Profit − expenses recorded
                                        in the Expenses module. Taxes, finance costs and other income
                                        are excluded unless recorded in the system.
                                    </Typography>

                                </CardContent>

                            </Card>

                        </div>


                        {/* SALES VS PURCHASES AND EXPENSES */}

                        <div className="dashboard-analytics-grid">

                            <Card
                                className="dashboard-panel"
                                elevation={0}
                            >

                                <CardContent>

                                    <Typography
                                        variant="h6"
                                        className="dashboard-panel-title"
                                    >
                                        Sales vs Purchases
                                    </Typography>

                                    <Typography className="dashboard-panel-subtitle">
                                        Period totals by day or month, based on finalized records.
                                    </Typography>

                                    {this.renderTrendChart(dashboard.trends)}

                                </CardContent>

                            </Card>


                            <Card
                                className="dashboard-panel"
                                elevation={0}
                            >

                                <CardContent>

                                    <Typography
                                        variant="h6"
                                        className="dashboard-panel-title"
                                    >
                                        Expense Breakdown
                                    </Typography>

                                    <Typography className="dashboard-panel-subtitle">
                                        Expenses grouped by recorded category.
                                    </Typography>

                                    {this.renderExpenseBreakdown(dashboard.expenseBreakdown)}

                                </CardContent>

                            </Card>

                        </div>


                        {/* PRODUCTS AND CUSTOMERS */}

                        <div className="dashboard-analytics-grid">

                            <Card
                                className="dashboard-panel"
                                elevation={0}
                            >

                                <CardContent>

                                    <Typography
                                        variant="h6"
                                        className="dashboard-panel-title"
                                    >
                                        Top-Selling Items
                                    </Typography>

                                    <Typography className="dashboard-panel-subtitle">
                                        Ranked by sales value (excluding GST).
                                    </Typography>

                                    <div className="dashboard-table-wrap">

                                        <table className="dashboard-data-table">

                                            <thead>
                                                <tr>
                                                    <th>Item</th>
                                                    <th>Qty Sold</th>
                                                    <th>Sales Value</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {this.renderTableRows(
                                                    dashboard.topSellingItems,
                                                    "items"
                                                )}
                                            </tbody>

                                        </table>

                                    </div>

                                </CardContent>

                            </Card>


                            <Card
                                className="dashboard-panel"
                                elevation={0}
                            >

                                <CardContent>

                                    <Typography
                                        variant="h6"
                                        className="dashboard-panel-title"
                                    >
                                        Top Customers
                                    </Typography>

                                    <Typography className="dashboard-panel-subtitle">
                                        Ranked by finalized sales value.
                                    </Typography>

                                    <div className="dashboard-table-wrap">

                                        <table className="dashboard-data-table">

                                            <thead>
                                                <tr>
                                                    <th>Party</th>
                                                    <th>Sales</th>
                                                    <th>Sales Value</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {this.renderTableRows(
                                                    dashboard.topCustomers,
                                                    "customers"
                                                )}
                                            </tbody>

                                        </table>

                                    </div>

                                </CardContent>

                            </Card>

                        </div>


                        {/* INVENTORY HEALTH */}

                        <Card
                            className="dashboard-panel dashboard-inventory-panel"
                            elevation={0}
                        >

                            <CardContent>

                                <div className="dashboard-card-heading">

                                    <div>

                                        <Typography
                                            variant="h6"
                                            className="dashboard-panel-title"
                                        >
                                            Inventory Health
                                        </Typography>

                                        <Typography className="dashboard-panel-subtitle">
                                            Current stock position, not limited to the selected financial period.
                                        </Typography>

                                    </div>

                                    <Inventory2OutlinedIcon className="dashboard-inventory-icon" />

                                </div>


                                <div className="dashboard-inventory-grid">

                                    <div>
                                        <strong>{this.formatNumber(inventory.trackedItems)}</strong>
                                        <span>Tracked items</span>
                                    </div>

                                    <div>
                                        <strong className="inventory-healthy">
                                            {this.formatNumber(inventory.healthyStock)}
                                        </strong>
                                        <span>Healthy stock</span>
                                    </div>

                                    <div>
                                        <strong className="inventory-low">
                                            {this.formatNumber(inventory.lowStock)}
                                        </strong>
                                        <span>Low stock</span>
                                    </div>

                                    <div>
                                        <strong className="inventory-out">
                                            {this.formatNumber(inventory.outOfStock)}
                                        </strong>
                                        <span>Out of stock</span>
                                    </div>

                                    <div>
                                        <strong>
                                            {this.formatNumber(inventory.totalUnitsOnHand, 2)}
                                        </strong>
                                        <span>Total units on hand</span>
                                    </div>

                                    <div>
                                        <strong>
                                            {
                                                inventory.inventoryValueAvailable
                                                    ? this.formatMoney(inventory.inventoryValue)
                                                    : "Pending"
                                            }
                                        </strong>
                                        <span>Inventory value</span>
                                    </div>

                                </div>


                                <Divider className="dashboard-divider" />


                                <Typography className="dashboard-footnote">

                                    {
                                        inventory.inventoryValueAvailable
                                            ? "Inventory value uses the weighted-average unit cost recorded for all stock items."
                                            : `${this.formatNumber(inventory.unvaluedStockItems)} item(s) with stock still need opening-cost valuation before total inventory value can be reported.`
                                    }

                                </Typography>

                            </CardContent>

                        </Card>


                        {dataQuality.profitMessage && (

                            <Alert
                                severity="info"
                                className="dashboard-info-alert"
                            >
                                {dataQuality.profitMessage}
                            </Alert>

                        )}

                    </>

                ) : null}

            </div>

        );

    }

}


export default DashboardPage;
