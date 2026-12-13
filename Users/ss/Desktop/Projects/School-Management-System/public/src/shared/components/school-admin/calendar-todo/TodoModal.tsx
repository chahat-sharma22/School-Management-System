"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";

interface TodoForm {
  title: string;
  task_date: string;
  is_completed: boolean;
}

interface TodoModalProps {
  isOpen: boolean;
  isEditMode: boolean;
  todoForm: TodoForm;
  onClose: () => void;
  onSave: () => void;
  onFormChange: (field: string, value: string | boolean) => void;
}

export default function TodoModal({
  isOpen,
  isEditMode,
  todoForm,
  onClose,
  onSave,
  onFormChange,
}: TodoModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? "Edit Task" : "Add Task"}
      size="md"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Task Title *</label>
          <input
            type="text"
            value={todoForm.title || ""}
            onChange={(e) => onFormChange("title", e.target.value)}
            className="w-full px-3 py-2 border rounded"
            placeholder="Enter task title"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date *</label>
          <input
            type="date"
            value={todoForm.task_date || new Date().toISOString().split("T")[0]}
            onChange={(e) => onFormChange("task_date", e.target.value)}
            className="w-full px-3 py-2 border rounded"
          />
        </div>
        <div className="flex gap-4 pt-4">
          <button
            onClick={onSave}
            className="flex-1 bg-[#1e40b0] text-white px-4 py-2 rounded hover:opacity-90"
          >
            {isEditMode ? "Update" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
}


