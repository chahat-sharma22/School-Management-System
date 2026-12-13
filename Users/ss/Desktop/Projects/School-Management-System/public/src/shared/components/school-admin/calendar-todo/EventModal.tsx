"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface EventForm {
  title: string;
  description: string;
  from_datetime: string;
  to_datetime: string;
  color: string;
  event_type: string;
}

interface EventModalProps {
  isOpen: boolean;
  isViewMode: boolean;
  selectedEvent: EventForm | null;
  eventForm: EventForm;
  isDeleteModalOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  onFormChange: (field: string, value: string) => void;
  onConfirmDelete: () => void;
  onCloseDeleteModal: () => void;
  isTodo?: boolean;
}

const eventColors = ["#3b82f6", "#6b7280", "#9333ea", "#ec4899", "#ef4444", "#f97316", "#22c55e"];
const eventTypes = [
  { key: "public", value: "Public" },
  { key: "private", value: "Private" },
  { key: "all_role", value: "All Roles" },
  { key: "protected", value: "Protected" }
];

export default function EventModal({
  isOpen,
  isViewMode,
  selectedEvent,
  eventForm,
  isDeleteModalOpen,
  onClose,
  onSave,
  onDelete,
  onFormChange,
  onConfirmDelete,
  onCloseDeleteModal,
  isTodo = false
}: EventModalProps) {
  const formData = isViewMode && selectedEvent ? selectedEvent : eventForm;

  const [isUpdateConfirmOpen, setIsUpdateConfirmOpen] = React.useState(false);

  // If it's a todo, just show the details without editing
  if (isTodo) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="View Todo Task" size="md">
        <div className="space-y-4">
          {/* <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">This is a todo task. To edit or delete it, use the todo list panel.</p>
          </div> */}
          <div>
            <label className="block text-sm font-medium mb-1">Task Title</label>
            <p className="px-3 py-2 border rounded bg-gray-50">{formData.title}</p>
          </div>
          {formData.description && (
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <p className="px-3 py-2 border rounded bg-gray-50">{formData.description || "No description"}</p>
            </div>
          )}
          <div className="flex gap-4 pt-4">
            <button onClick={onClose} className="flex-1 bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700">
              Close
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isViewMode ? "View Event" : "Add New Event"}
        size="xl"
        modalClasses={{
          container: "p-4",
          content: "bg-white shadow-lg"
        }}
      >
        <div className="px-6 pb-6 space-y-4">
          {/* Event Title */}
          <div>
            <label className="block text-xs text-gray-600 mb-1">Event Title *</label>
            <input
              type="text"
              required
              value={formData.title || ""}
              onChange={(e) => onFormChange("title", e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Title"
            />
          </div>

          {/* Event Description */}
          <div>
            <label className="block text-xs text-gray-600 mb-1">Description</label>
            <textarea
              value={formData.description || ""}
              onChange={(e) => onFormChange("description", e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Optional"
            />
          </div>

          {/* Event Time Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Event From *</label>
              <input
                required
                type="datetime-local"
                value={formData.from_datetime || ""}
                onChange={(e) => onFormChange("from_datetime", e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Event To *</label>
              <input
                required
                type="datetime-local"
                value={formData.to_datetime || ""}
                onChange={(e) => onFormChange("to_datetime", e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Event Color */}
          <div className="flex items-center gap-6">
            <div>
              <div className="block text-xs text-gray-600 mb-1">Event Color</div>
              <div className="flex items-center gap-3">
                {eventColors.map((color, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => onFormChange("color", color)}
                    className={`w-4 h-4 rounded-full border ${
                      formData.color === color ? "ring-2 ring-offset-2 ring-gray-700" : ""
                    }`}
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>

            {/* Event Type */}
            <div className="flex-1">
              <div className="block text-xs text-gray-600 mb-1">Event Type</div>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {eventTypes.map((type) => (
                  <label key={type.key} className="inline-flex items-center gap-2">
                    <input
                      type="radio"
                      name="event_type"
                      value={type.key}
                      checked={formData.event_type === type.key}
                      onChange={(e) => onFormChange("event_type", e.target.value)}
                    />
                    <span>{type.value}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-2 pt-2">
            {isViewMode && (
              <button type="button" className="px-4 py-2 border rounded text-red-600 border-red-300" onClick={onDelete}>
                Delete
              </button>
            )}
            <button type="button" className="px-4 py-2 border rounded" onClick={onClose}>
              Cancel
            </button>
            <button
              onClick={() => {
                if (isViewMode) setIsUpdateConfirmOpen(true);
                else onSave();
              }}
              className="px-4 py-2 rounded bg-[#1e40b0] text-white hover:opacity-90 transition-opacity"
            >
              {isViewMode ? "Update" : "Save"}
            </button>
          </div>

          {/* Delete Confirmation */}
          <ConfirmModal
            isOpen={isDeleteModalOpen}
            onClose={onCloseDeleteModal}
            onConfirm={onConfirmDelete}
            title="Confirm Delete"
            message="Are you sure you want to delete this event? This action cannot be undone."
            type="delete"
          />

          {/* Update Confirmation */}
          <ConfirmModal
            isOpen={isUpdateConfirmOpen}
            onClose={() => setIsUpdateConfirmOpen(false)}
            onConfirm={() => {
              onSave();
              setIsUpdateConfirmOpen(false);
              onClose();
            }}
            title="Confirm Update"
            confirmLabel="Update"
            message="Are you sure you want to update this event?"
            type="save"
          />
        </div>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={onCloseDeleteModal}
        onConfirm={onConfirmDelete}
        title="Confirm Delete"
        message="Are you sure you want to delete this event? This action cannot be undone."
        type="delete"
      />
    </>
  );
}
