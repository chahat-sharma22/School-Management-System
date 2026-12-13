"use client";

import React from "react";
import Modal from "@/shared/core/Modal";
import Stack from "@/components/ui/Stack";
import { MdEventNote } from "react-icons/md";
import { Divider } from "@mui/material";
import Typography from "@mui/material/Typography";

interface DisplayEventProps {
  isOpen: boolean;
  onClose: () => void;
  eventData: {
    id: number;
    event_title: string;
    from_date: string;
    to_date: string;
    note?: string;
    event_notification_message?: string;
    photo_url?: string;
  } | null;
}

function formatDate(date: string | null | undefined | any): string {
  if (!date) return "";
  
  // Handle Tryton date object format
  if (typeof date === "object" && date.year && date.month && date.day) {
    const year = date.year;
    const month = String(date.month).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  // Handle string format
  if (typeof date === "string") {
    return date;
  }
  
  return "";
}

export default function DisplayEvent({ isOpen, onClose, eventData }: DisplayEventProps) {
  if (!eventData) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Event Description"
      subTitle="View event details"
      startIcon={<MdEventNote size={28} className="bg-blue-light text-[#4E99AD]"/>}
    >
      <div className="p-4">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1">
            <Stack gap={3}>
              {/* Event Title */}
              <div>
                <Typography variant="h6" component="h2" className="font-semibold text-gray-900">
                  {eventData.event_title}
                </Typography>
              </div>

              {/* Event Time */}
              <div>
                <Typography variant="body2" color="text.primary" className="mb-1">
                  Event Time
                </Typography>
                <Typography variant="body1" className="text-gray-500">
                  {formatDate(eventData.from_date)} - {formatDate(eventData.to_date)}
                </Typography>
              </div>

              {/* Divider */}
              <Divider />

              {/* Note */}
              {eventData.note && (
                <>
                  <div>
                    <Typography variant="body2" color="text.primary" className="mb-1">
                      Note
                    </Typography>
                    <Typography variant="body1" className="text-gray-500 whitespace-pre-wrap">
                      {eventData.note}
                    </Typography>
                  </div>
                  <Divider />
                </>
              )}

              {/* Event Notification Message */}
              {eventData.event_notification_message && (
                <div>
                  <Typography variant="body2" color="text.primary" className="mb-1">
                    Event Notification Message
                  </Typography>
                  <Typography variant="body1" className="text-gray-500 whitespace-pre-wrap">
                    {eventData.event_notification_message}
                  </Typography>
                </div>
              )}
            </Stack>
          </div>

          {/* Photo - Top Right Corner */}
          {eventData.photo_url && (
            <div className="lg:w-64 lg:flex-shrink-0">
              <div className="sticky top-4">
                {/* <Typography variant="body2" color="text.secondary" className="mb-2">
                  Event Photo
                </Typography> */}
                <div className="relative">
                  <img
                    src={eventData.photo_url}
                    alt={eventData.event_title}
                    className="w-full h-auto rounded-lg shadow-md object-cover max-h-80"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
