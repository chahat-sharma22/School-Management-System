import { createTheme } from "@mui/material/styles";

import "./theme.types";

// Create a simple theme for MUI components
export const theme = createTheme({
  palette: {
    primary: {
      main: "#4E99AD"
      // light: '#42a5f5',
      // dark: '#1565c0',
    },
    secondary: {
      main: "#f6faff"
      // main: "#dbeafe40"
      // light: '#ff5983',
      // dark: '#9a0036',
    },
    background: {
      default: "#f7f9fb"
    }
  },
  shape: {
    borderRadius: 8
  },
  components: {
    MuiTypography: {
      styleOverrides: {
        root: {
          fontFamily: "Inter"
        },
        h1: {
          fontSize: "2.5rem !important",
          fontWeight: 700
        },
        h2: {
          fontSize: "2rem !important",
          fontWeight: 600
        },
        h3: {
          fontSize: "1.75rem !important",
          fontWeight: 600
        },
        h4: {
          lineHeight: 1,
          fontSize: "1.5rem",
          fontWeight: 500,
          letterSpacing: 0.6
        },
        h5: {
          fontSize: "1.25rem !important",
          fontWeight: 500
        },
        h6: {
          fontSize: "1rem !important",
          fontWeight: 400
        },
        subtitle1: {
          fontSize: "1.125rem !important",
          fontWeight: 500
        },
        subtitle2: {
          fontSize: "1rem !important",
          fontWeight: 500
        },
        body1: {
          fontSize: "1rem !important",
          fontWeight: 400
        },
        body2: {
          fontSize: "0.875rem !important",
          fontWeight: 400
        },
        caption: {
          fontSize: "0.75rem !important",
          fontWeight: 400
        },
        overline: {
          fontSize: "0.75rem !important",
          fontWeight: 400,
          textTransform: "uppercase",
          letterSpacing: "0.1em"
        }
      }
    },
    MuiButton: {
      defaultProps: {
        variant: "contained",
        color: "primary"
      },
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 8,
          padding: "6px 20px",
          fontSize: 16,
          fontWeight: 600,
          boxShadow: "rgba(50, 50, 93, 0.2) 0px 2px 6px -1px, rgba(0, 0, 0, 0.2) 0px 2px 2px -2px",

          "&:hover:not(.Mui-disabled):not(.MuiButton-text)": {
            opacity: 0.85,
            boxShadow: "rgba(50, 50, 93, 0.2) 0px 2px 6px 0px, rgba(0, 0, 0, 0.2) 0px 2px 2px 0px"
          },
          "&.Mui-disabled, &.MuiButton-text": {
            boxShadow: "none"
          },
          "&.MuiButton-sizeSmall": {
            padding: "6px 12px",
            fontSize: 14,
            fontWeight: 600
          },
          "& .MuiButton-startIcon": {
            marginRight: 5
          },
          "&.Mui-disabled": {
            cursor: "not-allowed",
            pointerEvents: "unset",
            opacity: 0.7
          }
        },

        containedSecondary: {
          color: "#4E99AD",
          "&:hover:not(.Mui-disabled)": {
            backgroundColor: "#4E99AD20"
          }
        },
        containedPrimary: {
          "&:hover:not(.Mui-disabled)": {
            backgroundColor: "#4E99AD"
          }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "#d0e8ffab 0px 3px 8px -2px !important"
        }
      }
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          "& .MuiSelect-select": {
            padding: "7.5px 12px",
            fontSize: "0.875rem"
          }
        }
      }
    },
    MuiRadio: {
      styleOverrides: {
        root: {
          padding: 0,
          color: "#4E99AD",
          "&.Mui-checked": {
            color: "#4E99AD"
          }
        }
      }
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: "#4E99AD",
          "&.Mui-checked": {
            color: "#4E99AD"
          }
        }
      }
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: "#e5e7eb",
          width: "100%"
        }
      }
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiInputBase-input": {
            padding: "8px 12px"
          },
          "&.MuiTextField-root .MuiInputBase-root": {
            fontSize: "0.875rem",
            minHeight: "38px"
          },
          "& .MuiAutocomplete-inputRoot": {
            paddingTop: "0px !important",
            paddingBottom: "0px !important"
          },
          "& .MuiChip-root": {
            height: "28px"
          },
          "& .MuiInputAdornment-positionEnd": {
            marginLeft: "unset",
            paddingLeft: "12px",
            borderLeft: "1px solid #0000003b",
            height: "100%",
            maxHeight: "unset"
          },
          "&:hover .MuiInputAdornment-positionEnd": {
            borderLeft: "1px solid #000000de"
          }
        }
      }
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          "&.Mui-disabled": {
            backgroundColor: "#f7f9fb",
            cursor: "not-allowed",
            pointerEvents: "none",
            filter: "blur(0.5px)",
            opacity: 0.8
          }
        }
      }
    },
    MuiCssBaseline: {
      styleOverrides: {
        ".MuiPickersInputBase-root": {
          paddingLeft: "6.5px !important",
          ".MuiPickersSectionList-root": {
            padding: "9px",
            fontSize: "0.875rem"
          }
        },
        ".textarea-input": {
          border: "2px solid transparent !important",
          borderRadius: "9px",

          "&:focus-within": {
            border: "2px solid #4E99AD !important"
          },

          "&.error textarea,&.error textarea:hover": {
            borderColor: "#d32f2f !important"
          },

          "&.error:focus-within": {
            border: "2px solid #d32f2f !important"
          },

          "&:focus-within textarea , &:focus-within textarea:hover": {
            borderColor: "transparent !important"
          },

          "& textarea": {
            margin: "-1px",
            padding: "8px 12px",
            fontSize: "0.875rem",
            borderRadius: "9px",
            outline: "none !important",
            borderWidth: "1px",
            borderStyle: "solid",
            borderColor: "#0000003b !important",

            "&:hover": {
              borderColor: "#000000de !important"
            },

            "&::placeholder": {
              color: "#a2a2a2"
            }
          }
        },
        ".custom-1": {
          filter: "drop-shadow(0px 1px 1px rgba(0,0,0,0.06))",
          "& .MuiTooltip-tooltip": {
            backgroundColor: "white",
            color: "black",
            fontSize: "15px",
            border: "1px solid #e5e7eb",
            borderRadius: "8px",
            paddingLeft: "12.8px",
            paddingRight: "12.8px",
            paddingTop: "8px",
            paddingBottom: "8px"
          }
        },
        ".select-placeholder": {
          "& .MuiSelect-select": {
            color: "#a2a2a2"
          }
        },
        ".button-loader": {
          marginLeft: "4px",
          width: "23.6px",
          height: "5.6px",
          "--_g": "no-repeat radial-gradient(circle closest-side, currentColor 80%, #0000)",
          background: `
            var(--_g) 0%   50%,
            var(--_g) 50%  50%,
            var(--_g) 100% 50%`,
          backgroundSize: "calc(100%/3) 100%",
          animation: "ThreeDotLoader 1s infinite linear"
        },
        "@keyframes ThreeDotLoader": {
          "33%": {
            backgroundSize: "calc(100%/3) 0%  ,calc(100%/3) 100%,calc(100%/3) 100%"
          },
          "50%": {
            backgroundSize: "calc(100%/3) 100%,calc(100%/3) 0%  ,calc(100%/3) 100%"
          },
          "66%": {
            backgroundSize: "calc(100%/3) 100%,calc(100%/3) 100%,calc(100%/3) 0%"
          }
        },
        ".custom-date-picker,.custom-time-picker": {
          "& .MuiPickersInputBase-sectionContent": {
            textTransform: "lowercase"
          }
        }
      }
    }
  }
});

// Re-export components and hooks
export { default as ThemeProvider } from "./ThemeProvider";
export { useTheme } from "./useTheme";
