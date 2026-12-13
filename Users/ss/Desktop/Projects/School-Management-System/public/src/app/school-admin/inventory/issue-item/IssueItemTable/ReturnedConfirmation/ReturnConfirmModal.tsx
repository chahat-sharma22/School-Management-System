"use client";

import React from "react";
import Button from "@/components/ui/Button";
import Modal from "@/shared/core/Modal";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import { useTranslation } from "react-i18next";

export interface IssueItemsData {
  Id: number;
  UserType: string;
  IssueTo: string;
  IssueBy: string;
  IssueDate: string;
  ReturnDate: string;
  Note: string;
  ItemCategory: string;
  Item: string;
  Quantity: string;
  Status: "issued" | "returned";
}

interface ReturnConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  item: IssueItemsData | null;
}

const ReturnConfirmModal: React.FC<ReturnConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  item,
}) => {
  const { t } = useTranslation();
  if (!item) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={t("inventory.issueItem.returnModal.title")}
      subTitle={t("inventory.issueItem.returnModal.subTitle")}
      width="max-w-lg"
    >
      <Stack spacing={3}>
        {/* 🔹 Item Details */}
        <div className="grid grid-cols-2 gap-y-2 bg-gray-50 p-4 rounded-lg shadow-sm">
          <span>{t("inventory.issueItem.returnModal.note")}</span>
          <span>{item.Note}</span>

          <span>{t("inventory.issueItem.returnModal.item")}</span>
          <span>{item.Item}</span>

          <span>{t("inventory.issueItem.returnModal.itemCategory")}</span>
          <span>{item.ItemCategory}</span>

          <span>{t("inventory.issueItem.returnModal.quantity")}</span>
          <span>{item.Quantity}</span>
        </div>



        <Divider />

        {/* 🔹 Footer Buttons */}
        <Stack direction="row" justifyContent="flex-end" spacing={2} mt={3}>
          <Button
            variant="outlined"
            onClick={onClose}
            className="px-6 py-2 bg-gray-300 hover:bg-gray-400 text-shadow-gray-950"
          >
            {t("inventory.issueItem.returnModal.cancel")}
          </Button>
          <Button
            onClick={onConfirm}
            className="px-6 py-2 bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
          >
            {t("inventory.issueItem.returnModal.return")}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
};

export default ReturnConfirmModal;
