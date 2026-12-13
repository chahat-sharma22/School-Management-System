"use client";

import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { MdClose } from "react-icons/md";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import Modal from "@/shared/core/Modal";
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import { CircularProgress } from "@mui/material";
import { Tenant, useTenantStore } from "@/lib/store/tenantStore";

interface BranchSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBranchSwitch: (branch: Tenant) => void;
}

export default function BranchSwitcherModal({ 
  isOpen, 
  onClose, 
  onBranchSwitch 
}: BranchSwitcherModalProps): JSX.Element {
  const { t } = useTranslation();
  const [selectedBranch, setSelectedBranch] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Subscribe to store changes reactively
  const allTenants = useTenantStore((state) => state.allTenants);

  const tenantId = localStorage.getItem("tenantIDs");
  const userEmail = localStorage.getItem("userEmail");

  // Update branches and pre-select current tenant when modal opens or store updates
  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      try {
        if (allTenants && allTenants.length > 0) {
          // Pre-select the current tenant branch
          if (tenantId) {
            const currentTenantId = parseInt(tenantId);
            const currentBranch = allTenants.find((branch: Tenant) => branch.id === currentTenantId);
            if (currentBranch) {
              setSelectedBranch(currentBranch);
            } else {
              setSelectedBranch(null);
            }
          }
        }
      } catch (error) {
        console.error("Failed to get branches from store:", error);
        toast.custom((t) => (
          <Toast
            type="error"
            message="Failed to get branches"
            subText="Please try again later"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } finally {
        setLoading(false);
      }
    }
  }, [isOpen, allTenants, tenantId]);

  const handleBranchSelect = (value: any) => {
    const branch = allTenants?.find((b) => b.id === value);
    if (branch) {
      setSelectedBranch(branch);
    }
  };

  const handleSwitch = async () => {
    if (!selectedBranch) return;
    
    setIsSubmitting(true);
    
    try {
      // Call the parent callback with selected branch
      onBranchSwitch(selectedBranch);
      
      // Show success toast
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("multiBranchSetting.switcher.toast.switched")}
          subText={t("multiBranchSetting.switcher.toast.switchedTo", { name: selectedBranch.name })}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      // Close modal
      onClose();
    } catch (error) {
      console.error("Failed to switch branch:", error);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("multiBranchSetting.switcher.toast.switchFailed")}
          subText={t("multiBranchSetting.switcher.toast.tryAgain")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setSelectedBranch(null);
      onClose();
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      width="max-w-md"
      height="max-h-[80vh]"
      title={t("multiBranchSetting.switcher.title")}
      subTitle={t("multiBranchSetting.switcher.subtitle")}
    >
      <div className="space-y-6">
        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-8">
            <CircularProgress size={32} className="text-gray-500" />
          </div>
        )}

        {/* Branches List */}
        {!loading && allTenants && allTenants.length > 0 && (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {allTenants.map((branch) => (
              <div key={branch.id} className="flex items-center space-x-1 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                 <FormInput
                   type="radio"
                   name="branch"
                   radioValidValue={branch.id}
                   value={selectedBranch?.id}
                   onChange={handleBranchSelect}
                   disabled={isSubmitting}
                 />
                <div className="flex-3">
                  <div className="font-medium text-gray-900">{branch.name}</div>
                  <div className="text-sm text-gray-500">
                    {branch.institution_code}
                    <span className="font-bold ml-2">{branch.is_base_branch ? `• ${t("multiBranchSetting.switcher.homeBranch")}` : ""}</span>
                    {!branch.is_active && (
                        <span className="font-bold text-red-500">
                        • {t("multiBranchSetting.switcher.deactivated")}
                        </span>
                      )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Branches State */}
        {!loading && (!allTenants || allTenants.length === 0) && (
          <div className="text-center py-8 text-gray-500">
            {t("multiBranchSetting.switcher.empty")}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button
            type="button"
            text={t("common.cancel")}
            onClick={handleClose}
            className="px-6 py-2 bg-[#4E99AD] text-white hover:bg-[#4E99AD]/90"
            disabled={isSubmitting}
          />
          <Button
            type="button"
            text={isSubmitting ? t("multiBranchSetting.switcher.switching") : t("multiBranchSetting.switcher.cta")}
            onClick={handleSwitch}
            className="px-6 py-2 bg-[#4E99AD] text-white hover:bg-[#4E99AD]/90"
            disabled={!selectedBranch || !selectedBranch.is_active || isSubmitting}
          />
        </div>
      </div>
    </Modal>
  );
}
