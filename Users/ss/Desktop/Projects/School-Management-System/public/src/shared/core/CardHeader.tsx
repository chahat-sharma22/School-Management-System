import { memo } from "react";
import type { ReactNode } from "react";

import { Stack, Typography } from "@mui/material";
import { hasValue } from "@/shared/lib/utils/helper";

const CardHeader = ({
  title,
  subTitle,
  startIcon,
  action
}: {
  title: string;
  subTitle?: string;
  startIcon: ReactNode;
  action?: ReactNode;
}): ReactNode => (
  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
    <Stack direction="row" alignItems="center">
      {hasValue(startIcon) && (
        <Stack padding={1.5} marginRight={2} borderRadius="50%" className="bg-blue-light text-blue">
          {startIcon}
        </Stack>
      )}
      <Stack gap={0.4}>
        <Typography variant="h4">{title}</Typography>
        {hasValue(subTitle) && (
          <Typography variant="caption" color="text.secondary">
            {subTitle}
          </Typography>
        )}
      </Stack>
    </Stack>
    <Stack direction="row" gap={2} marginLeft="auto">
      {action}
    </Stack>
  </Stack>
);

export default memo(CardHeader);
