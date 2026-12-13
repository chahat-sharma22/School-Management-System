import "@mui/material/styles";

declare module "@mui/material/styles" {
  interface Palette {
    custom: {
      lightBlue: string;
    };
  }

  interface PaletteOptions {
    custom?: {
      lightBlue?: string;
    };
  }
}
