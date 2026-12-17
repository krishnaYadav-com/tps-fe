
import React from "react";

import {
    Box,
    Card,
    CardContent,
    Step,
    StepLabel,
    Stepper,
    Typography
} from "@mui/material";

class SalesProgress extends React.Component {

    render() {

        const steps = [
            "Transaction",
            "Party",
            "Items",
            "Summary",
            "Invoice Preview"
        ];

        const currentStep = Math.min(
            Math.max(Number(this.props.step) || 1, 1),
            5
        );

        const transactionId = this.props.transactionId;

        return (

            <Card
                elevation={0}
                sx={{
                    margin: "20px 0",
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: "10px",
                    backgroundColor: "background.paper",
                    color: "text.primary"
                }}
            >

                <CardContent>

                    {/* Heading and Transaction ID */}
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 1.5,
                            mb: 3
                        }}
                    >

                        <Typography
                            variant="h6"
                            fontWeight="bold"
                            sx={{
                                color: "text.primary"
                            }}
                        >
                            Sales Data Input
                        </Typography>

                        {transactionId !== null &&
                            transactionId !== undefined &&
                            transactionId !== "" && (

                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 0.75
                                    }}
                                >

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: "text.secondary",
                                            fontWeight: 500
                                        }}
                                    >
                                        Transaction ID:
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        fontWeight="bold"
                                        sx={{
                                            color: "primary.main",
                                            letterSpacing: 0.3
                                        }}
                                    >
                                        {transactionId}
                                    </Typography>

                                </Box>

                            )}

                    </Box>

                    {/* Five-step Sales Progress */}
                    <Stepper
                        activeStep={currentStep - 1}
                        alternativeLabel
                    >

                        {steps.map((label) => (

                            <Step key={label}>

                                <StepLabel>
                                    {label}
                                </StepLabel>

                            </Step>

                        ))}

                    </Stepper>

                </CardContent>

            </Card>

        );
    }
}

export default SalesProgress;
