import type { ReactNode, CSSProperties } from "react";

import { Stack, type StackProps } from "@mui/material";

type ResponsiveRules = Record<number, CSSProperties | Record<string, any>>;

interface ResponsiveGridProps extends StackProps {
  conatinerQuery?: ResponsiveRules;
  mediaQuery?: ResponsiveRules;
  containerName: string;
}

function ResponsiveGrid({
  conatinerQuery = {},
  mediaQuery = {},
  containerName,
  sx,
  children,
  ...rest
}: ResponsiveGridProps): ReactNode {
  const responsiveContainerStyles = Object.entries(conatinerQuery)
    .sort(([a], [b]) => Number(b) - Number(a))
    .reduce(
      (acc, [breakpoint, styles]) => {
        acc[`@container ${containerName} (width <= ${breakpoint}px)`] = styles;
        return acc;
      },
      {} as Record<string, any>
    );
  const responsiveMediaStyles = Object.entries(mediaQuery)
    .sort(([a], [b]) => Number(b) - Number(a))
    .reduce(
      (acc, [breakpoint, styles]) => {
        acc[`@media (width <= ${breakpoint}px)`] = styles;
        return acc;
      },
      {} as Record<string, any>
    );

  return (
    <Stack
      sx={{
        containerName,
        width: "100%",
        containerType: "inline-size"
      }}
    >
      <Stack
        sx={{
          ...sx,
          ...responsiveContainerStyles,
          ...responsiveMediaStyles
        }}
        {...rest}
      >
        {children}
      </Stack>
    </Stack>
  );
}

export default ResponsiveGrid;
