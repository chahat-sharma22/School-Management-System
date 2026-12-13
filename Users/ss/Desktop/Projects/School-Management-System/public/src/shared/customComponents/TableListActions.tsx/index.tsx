import type { ReactNode } from "react";

import { RiArrowUpDownLine, RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";

import { Button, Stack, Tooltip } from "@mui/material";

const TableListActions = ({
  onEdit,
  onDelete,
  actions
}: {
  actions?: ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
}): ReactNode => (
  <Stack direction="row" alignItems="center" justifyContent="center" gap={1.4}>
    {actions}
    {onEdit && <TableListActionButton title="Edit" icon={<RiEdit2Fill color="#7dda44" size={22} />} onClick={onEdit} />}
    {onDelete && (
      <TableListActionButton title="Delete" icon={<RiDeleteBin5Fill color="#fe5757" size={22} />} onClick={onDelete} />
    )}
  </Stack>
);

export const TableListActionButton = ({
  title,
  icon,
  onClick
}: {
  title: string;
  icon: ReactNode;
  onClick: () => void;
}): ReactNode => (
  <Tooltip title={title}>
    <Button variant="text" className="not-hover:[&>svg]:!text-gray-400 !min-w-0 !p-1" onClick={onClick}>
      {icon}
    </Button>
  </Tooltip>
);

export default TableListActions;