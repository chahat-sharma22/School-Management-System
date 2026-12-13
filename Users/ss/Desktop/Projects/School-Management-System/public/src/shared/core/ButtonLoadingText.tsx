import React from "react";
import Stack from "@mui/material/Stack";
import { CircularProgress } from "@mui/material";

const ButtonLoadingText = ({
  text,
  loading,
  spinner = false
}: {
  text: string;
  loading: boolean;
  spinner?: boolean;
}): React.ReactNode => (
  <React.Fragment>
    {loading && spinner ? <CircularProgress size={18} color="inherit" className="mr-2" /> : <React.Fragment />}
    {text}
    {loading && !spinner ? <Stack className="button-loader" /> : <React.Fragment />}
  </React.Fragment>
);

export default ButtonLoadingText;