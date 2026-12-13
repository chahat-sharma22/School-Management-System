"use client";

import React, { useState, useEffect, useRef } from "react";
import Modal from "@/shared/core/Modal";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { ValidationRules } from "@/shared/lib/utils/constants";
import { fetchPassOutSessions, createEvent, updateEvent, EventFormData } from "@/shared/services/alumni";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { Typography } from "@mui/material";
import { FiEdit } from "react-icons/fi";

interface EventsFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  editData?: any;
  isEdit?: boolean;
}

interface FormData {
  eventFor: "all" | "class";
  passOutSession: string;
  classId: string;
  sections: string[];
  eventTitle: string;
  fromDate: string;
  toDate: string;
  photo: File | null;
  note: string;
  notificationMessage: string;
  email_notification: boolean;
}

export default function EventsForm({ isOpen, onClose, onSave, editData, isEdit = false }: EventsFormProps) {
  const [formData, setFormData] = useState<FormData>({
    eventFor: "all",
    passOutSession: "",
    classId: "",
    sections: [],
    eventTitle: "",
    fromDate: "",
    toDate: "",
    photo: null,
    note: "",
    notificationMessage: "",
    email_notification: false
  });

  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState<Array<{ value: string; label: string }>>([]);
  const [classes, setClasses] = useState<Array<{ value: string; label: string }>>([]);
  const [sections, setSections] = useState<Array<{ value: string; label: string }>>([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);

  // Refs for form inputs
  const eventForRef = useRef<any>(null);
  const passOutSessionRef = useRef<any>(null);
  const classRef = useRef<any>(null);
  const sectionsRef = useRef<any>(null);
  const eventTitleRef = useRef<any>(null);
  const fromDateRef = useRef<any>(null);
  const toDateRef = useRef<any>(null);
  const photoRef = useRef<any>(null);
  const noteRef = useRef<any>(null);
  const notificationRef = useRef<any>(null);

  // Load initial data
  useEffect(() => {
    if (isOpen) {
      loadSessions();
      loadClasses();
      
      // Always reset form first, then set edit data if in edit mode
      const defaultFormData = {
        eventFor: "all" as const,
        passOutSession: "",
        classId: "",
        sections: [],
        eventTitle: "",
        fromDate: "",
        toDate: "",
        photo: null,
        note: "",
        notificationMessage: "",
        email_notification: false
      };

      if (isEdit && editData) {
        // Set edit data
        setFormData({
          eventFor: editData.eventFor || "all",
          passOutSession: editData.passOutSession || "",
          classId: editData.classId || "",
          sections: editData.sections || [],
          eventTitle: editData.eventTitle || "",
          fromDate: editData.fromDate || "",
          toDate: editData.toDate || "",
          photo: editData.photo || null,
          note: editData.note || "",
          notificationMessage: editData.notificationMessage || "",
          email_notification: editData.email_notification || false
        });
      } else {
        // Reset to default for new event
        setFormData(defaultFormData);
      }
    }
  }, [isOpen, isEdit, editData]);

  // Load sections when class changes
  useEffect(() => {
    if (formData.classId) {
      loadSections(formData.classId);
    } else {
      setSections([]);
    }
  }, [formData.classId]);

  const loadSessions = async () => {
    try {
      const response = await fetchPassOutSessions();
      const sessionOptions = response.map((session: any) => ({
        value: session.id.toString(),
        label: session.name || session.session_name || "Unknown Session"
      }));
      setSessions(sessionOptions);
    } catch (error) {
      console.error("Failed to load sessions:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to load sessions"
          subText="Please try again"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const loadClasses = async () => {
    try {
      const response = await fetchClasses();
      const classOptions = response.map((cls: any) => ({
        value: cls.id.toString(),
        label: cls.name || cls.class_name || "Unknown Class"
      }));
      setClasses(classOptions);
    } catch (error) {
      console.error("Failed to load classes:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to load classes"
          subText="Please try again"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const loadSections = async (classId: string) => {
    if (!classId) return;
    
    setSectionsLoading(true);
    try {
      const response = await fetchSections([parseInt(classId)]);
      
      if (Array.isArray(response) && response.length > 0) {
        const sectionList = response.flatMap(cs =>
          Array.isArray(cs["sections."])
            ? cs["sections."].map(section => ({
                id: section.id,
                name: section.name || "Unknown"
              }))
            : []
        );
        
        // Remove duplicates based on id
        const uniqueSections = Array.from(
          new Map(sectionList.map(section => [section.id, section])).values()
        );
        
        const sectionOptions = uniqueSections.map(section => ({
          value: section.id.toString(),
          label: section.name
        }));
        
        setSections(sectionOptions);
      } else {
        setSections([]);
      }
    } catch (error) {
      console.error("Failed to load sections:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to load sections"
          subText="Please try again"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setSections([]);
    } finally {
      setSectionsLoading(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    // Validate required fields
    if (!formData.eventTitle.trim()) errors.push("Event title is required");
    if (!formData.fromDate) errors.push("From date is required");
    if (!formData.toDate) errors.push("To date is required");

    // Validate date range
    if (formData.fromDate && formData.toDate) {
      const fromDate = new Date(formData.fromDate);
      const toDate = new Date(formData.toDate);
      if (toDate < fromDate) {
        errors.push("To date must be after from date");
      }
    }

    // Validate class-specific fields
    if (formData.eventFor === "class") {
      if (!formData.passOutSession) errors.push("Pass out session is required");
      if (!formData.classId) errors.push("Class is required");
      if (!formData.sections.length) errors.push("At least one section must be selected");
    }

    if (errors.length > 0) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Validation Error"
          subText={errors.join(", ")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Console log the form data as requested
      console.log("Form Data:", formData);
      
      let result;
      if (isEdit && editData?.id) {
        // Update existing event
        // For edit mode, we need to pass existing sections if available
        const existingSections = editData.sections?.map((id: any) => parseInt(id)) || [];
        result = await updateEvent(editData.id, formData as EventFormData, existingSections);
      } else {
        // Create new event
        result = await createEvent(formData as EventFormData);
      }
      
      // Call the onSave callback with the result
      onSave(result);
      
      toast.custom((t) => (
        <Toast
          type="success"
          message={isEdit ? "Event updated successfully" : "Event created successfully"}
          subText="Event has been saved successfully"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      
      onClose();
    } catch (error) {
      console.error("Failed to save event:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to save event"
          subText="Please try again"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // Reset form when closing
    setFormData({
      eventFor: "all",
      passOutSession: "",
      classId: "",
      sections: [],
      eventTitle: "",
      fromDate: "",
      toDate: "",
      photo: null,
      note: "",
      notificationMessage: "",
      email_notification: false
    });
    
    // Clear sections when closing
    setSections([]);
    
    onClose();
  };

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        eventFor: "all",
        passOutSession: "",
        classId: "",
        sections: [],
        eventTitle: "",
        fromDate: "",
        toDate: "",
        photo: null,
        note: "",
        notificationMessage: "",
        email_notification: false
      });
      setSections([]);
    }
  }, [isOpen]);

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title={isEdit ? "Edit Event" : "Add New Event"}
      subTitle={"Manage alumni events details"}
      startIcon={<FiEdit size={28} className="bg-blue-light text-[#4E99AD]"/>}
    >
      <div className="p-4">
        <Stack gap={4}>
          {/* Event For Radio Buttons */}
          <Stack>
            <Typography variant="body2" color="text-gray-800">
              Event For <span className="text-red-500">*</span>
            </Typography>
            <Stack direction="row" gap={2}>
              <FormInput
                sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end"}}
                type="radio"
                radioValidValue="all"
                label="All Alumni"
                value={formData.eventFor}
                onChange={(value) => handleInputChange("eventFor", "all")}
              />
              <FormInput
                sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end" }}
                type="radio"
                radioValidValue="class"
                label="Class"
                value={formData.eventFor}
                onChange={(value) => handleInputChange("eventFor", "class")}
              />
            </Stack>
          </Stack>

          {/* Class-specific fields */}
          {formData.eventFor === "class" && (
            <>
              {/* Pass Out Session */}
              <FormInput
                ref={passOutSessionRef}
                label="Pass Out Session"
                type="select"
                value={formData.passOutSession}
                onChange={(value) => handleInputChange("passOutSession", value)}
                options={sessions}
                placeholder="Select pass out session"
                required
              />

              {/* Class */}
              <FormInput
                ref={classRef}
                label="Class"
                type="select"
                value={formData.classId}
                onChange={(value) => {
                  handleInputChange("classId", value);
                  handleInputChange("sections", []); // Reset sections when class changes
                }}
                options={classes}
                placeholder="Select class"
                required
              />

              {/* Sections */}
              <FormInput
                ref={sectionsRef}
                label="Sections"
                type="select"
                value={formData.sections}
                onChange={(value) => handleInputChange("sections", value)}
                options={sections}
                multiple
                placeholder="Select sections"
                loading={sectionsLoading}
                required
              />
            </>
          )}

          {/* Event Title */}
          <FormInput
            ref={eventTitleRef}
            label="Event Title"
            type="text"
            value={formData.eventTitle}
            onChange={(value) => handleInputChange("eventTitle", value)}
            placeholder="Enter event title"
            required
            validationRules={[ValidationRules.nonempty()]}
          />

          {/* Date Fields */}
          <Flex gap={4}>
            <FormInput
              ref={fromDateRef}
              label="From Date"
              type="date"
              value={formData.fromDate}
              onChange={(value) => handleInputChange("fromDate", value)}
              dateFormat="YYYY-MM-DD"
              required
              validationRules={[ValidationRules.nonempty()]}
            />
            <FormInput
              ref={toDateRef}
              label="To Date"
              type="date"
              value={formData.toDate}
              onChange={(value) => handleInputChange("toDate", value)}
              dateFormat="YYYY-MM-DD"
              minDate={formData.fromDate}
              required
              validationRules={[ValidationRules.nonempty()]}
            />
          </Flex>

          {/* Photo Upload */}
          <FormInput
            ref={photoRef}
            label="Photo"
            type="file"
            value={formData.photo}
            onChange={(value) => handleInputChange("photo", value)}
            accept="image/*"
            maxFileSize={5 * 1024 * 1024} // 5MB
          />

          {/* Note */}
          <FormInput
            ref={noteRef}
            label="Note"
            type="textarea"
            value={formData.note}
            onChange={(value) => handleInputChange("note", value)}
            placeholder="Enter event notes"
            rows={3}
          />

          {/* Event Notification Message */}
          <FormInput
            ref={notificationRef}
            label="Event Notification Message"
            type="textarea"
            value={formData.notificationMessage}
            onChange={(value) => handleInputChange("notificationMessage", value)}
            placeholder="Enter notification message"
            rows={3}
          />

          {/* Email Notification Checkbox */}
          <FormInput
            sx={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "flex-end", gap: 0.2 }}
            label="Send Email Notification"
            type="checkbox"
            value={formData.email_notification}
            onChange={(value) => handleInputChange("email_notification", value)}
          />

          {/* Action Buttons */}
          <Flex gap={3} className="justify-end mt-6">
            <Button
              variant="outlined"
              text="Cancel"
              onClick={handleClose}
              disabled={loading}
            />
            <Button
              text={isEdit ? "Update Event" : "Save Event"}
              onClick={handleSave}
              loading={loading}
            />
          </Flex>
          
        </Stack>
      </div>
    </Modal>
  );
}
