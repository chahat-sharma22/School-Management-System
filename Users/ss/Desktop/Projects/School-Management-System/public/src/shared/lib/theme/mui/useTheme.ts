import { useTheme as useMuiTheme } from "@mui/material/styles";

import "./theme.types";

export const useTheme = (): ReturnType<typeof useMuiTheme> => useMuiTheme();
