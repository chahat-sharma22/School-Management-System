import React from "react";

// ===== MUI Imports =====
import Stack from "@mui/material/Stack";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MuiModal from "@mui/material/Modal";

// ===== Custom Component Imports =====
import CardHeader from "@/shared/core/CardHeader";

// ===== Icon Imports =====
import { IoClose } from "react-icons/io5";

// ===== Type Imports =====
import type { SxProps } from "@mui/material";

const Modal = ({
  children,
  open = false,
  title = "",
  subTitle = "",
  onClose = (): void => {},
  action = null,
  startIcon = null,
  width = "max-w-screen-md",
  height = "max-h-[80vh]",
  className = "",
  sx = {}
}: {
  children: React.ReactNode;
  open?: boolean;
  title?: string | "";
  subTitle?: string | "";
  startIcon?: React.ReactNode | null;
  onClose: () => void;
  action?: React.ReactNode | null;
  width?: string;
  height?: string;
  className?: string;
  sx?: SxProps;
}): React.ReactNode => (
  <MuiModal open={open} onClose={onClose} className={className} sx={sx}>
    <Stack className="w-full h-full" justifyContent="center" alignItems="center">
      <Card className={`${width} w-full mx-auto ${height}`}>
        <Stack padding={3} gap={2} height="100%">
          <CardHeader
            title={title}
            subTitle={subTitle}
            startIcon={startIcon}
            action={
              <React.Fragment>
                {action}
                {onClose && (
                  <IconButton onClick={onClose}>
                    <IoClose size={24} />
                  </IconButton>
                )}
              </React.Fragment>
            }
          />
          <Divider />
          <Stack gap={2} className="w-full h-full overflow-y-auto hide-scrollbar">
            {children}
          </Stack>
        </Stack>
      </Card>
    </Stack>
  </MuiModal>
);

export default Modal;
