import type { ReactNode } from "react";
import React from "react";

import { Card, Typography, Box, Stack } from "@mui/material";

export default function NotFound({
  title = "404 - Page Not Found",
  subtitle = "Sorry, the page you are looking for doesn't exist.",
  children
}: {
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
}): ReactNode {
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
      <Card
        sx={{
          display: "flex",
          flexDirection: "column",
          minWidth: 400,
          marginBottom: 10,
          padding: 4,
          minHeight: 160,
          textAlign: "center",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <Stack spacing={1} alignItems="center">
          <Typography variant="h6" fontWeight={600} color="text.secondary">
            {title}
          </Typography>
          <Typography variant="body1" color="text.disabled">
            {subtitle}
          </Typography>
        </Stack>

        {children && (
          <Box mt={2} display="flex" justifyContent="center">
            {children}
          </Box>
        )}
      </Card>
    </Box>
  );
}
