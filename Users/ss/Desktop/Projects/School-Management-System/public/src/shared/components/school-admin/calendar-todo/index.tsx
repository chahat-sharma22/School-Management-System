"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  fetchCalendarEvents,
  fetchTodos,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  createTodo,
  updateTodo,
  deleteTodo,
  CalendarEvent,
  Todo,
} from "@/lib/api/calendar/calendar";
import { showSuccessToast, showErrorToast } from "@/lib/utils";
import Calendar from "./Calendar";
import TodoList from "./TodoList";
import EventModal from "./EventModal";
import TodoModal from "./TodoModal";

// Helper functions to convert API datetime/date format to standard format
const convertApiDateTimeToISO = (apiDateTime: any): string => {
  if (!apiDateTime || !apiDateTime.year) return "";
  const { year, month, day, hour = 0, minute = 0, second = 0 } = apiDateTime;
  // Create ISO string directly to avoid timezone issues
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
};

const convertApiDateTimeToDateTimeLocal = (apiDateTime: any): string => {
  if (!apiDateTime || !apiDateTime.year) return "";
  const { year, month, day, hour = 0, minute = 0, second = 0 } = apiDateTime;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const convertApiDateToISO = (apiDate: any): string => {
  if (!apiDate || !apiDate.year) return "";
  const { year, month, day } = apiDate;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export default function CalendarTodo() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [todos, setTodos] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalTodos, setTotalTodos] = useState(0);
  const [isUpdateConfirmModalOpen, setIsUpdateConfirmModalOpen] = useState(false);

  const pageSize = 10;

  // Modal states
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false);
  const [isViewEventModalOpen, setIsViewEventModalOpen] = useState(false);
  const [isTodoModalOpen, setIsTodoModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Edit states
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingTodo, setEditingTodo] = useState<any | null>(null);
  const [todoToDelete, setTodoToDelete] = useState<any | null>(null);

  // Form states
  const [eventForm, setEventForm] = useState<any>({
    title: "",
    description: "",
    from_datetime: new Date().toISOString().split("T")[0] + "T00:00:00",
    to_datetime: new Date().toISOString().split("T")[0] + "T23:59:59",
    color: "#3b82f6",
    event_type: "public",
  });

  const [todoForm, setTodoForm] = useState<any>({
    title: "",
    task_date: new Date().toISOString().split("T")[0],
    is_completed: false,
  });

  const [loading, setLoading] = useState(false);
  const [isTodo, setIsTodo] = useState(false);
  const role = localStorage.getItem("productRole");

  useEffect(() => {
    loadEvents();
    loadTodos(1);
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const response = await fetchCalendarEvents();
      const formattedEvents = (response.result || []).map((event: any) => ({
        id: event.id?.toString(),
        title: event.title,
        start: convertApiDateTimeToISO(event.from_datetime),
        end: event.to_datetime ? convertApiDateTimeToISO(event.to_datetime) : null,
        color: event.color || "#3b82f6",
        extendedProps: {
          description: event.description || "",
          event_type: event.event_type || "public",
          from_datetime: event.from_datetime,
          to_datetime: event.to_datetime,
        },
      }));
      setEvents(formattedEvents);
    } catch (error: any) {
      showErrorToast("Failed to load events", error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadTodos = async (page: number) => {
    try {
      setLoading(true);
      const response = await fetchTodos([], (page - 1) * pageSize, pageSize);
      setTodos(response.result || []);
      setTotalTodos(response.count || 0);
      setCurrentPage(page);
    } catch (error: any) {
      showErrorToast("Failed to load todos", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (date: Date) => {
    // Reset all modal states first
    setIsViewEventModalOpen(false);
    setIsTodo(false);
    setSelectedEvent(null);

    // Create fresh event form with clicked date
    // Use the date directly without timezone conversion to avoid date shifting
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    // Create datetime strings for the clicked date (datetime-local format: YYYY-MM-DDTHH:MM)
    const fromDateTime = `${year}-${month}-${day}T00:00`;
    const toDateTime = `${year}-${month}-${day}T23:59`;

    setEventForm({
      title: "",
      description: "",
      from_datetime: fromDateTime,
      to_datetime: toDateTime,
      color: "#3b82f6",
      event_type: "public",
    });

    setIsAddEventModalOpen(true);
  };

  const handleEventClick = (event: any) => {
    // Reset add event modal state first
    setIsAddEventModalOpen(false);

    // Check if it's a todo event
    if (event.extendedProps?.isTodo) {
      setIsTodo(true);
      setSelectedEvent({
        id: parseInt(event.id.replace('todo-', '')),
        title: event.title.replace('📋 ', ''),
        description: event.extendedProps.description || "",
        from_datetime: '',
        to_datetime: '',
        color: event.color,
        event_type: 'todo',
      });
      setIsViewEventModalOpen(true);
      return;
    }

    // Regular event
    setIsTodo(false);
    setSelectedEvent({
      id: parseInt(event.id),
      title: event.title,
      description: event.extendedProps.description || "",
      from_datetime: convertApiDateTimeToDateTimeLocal(event.extendedProps.from_datetime),
      to_datetime: convertApiDateTimeToDateTimeLocal(event.extendedProps.to_datetime),
      color: event.color || "#3b82f6",
      event_type: event.extendedProps.event_type || "public",
    });
    setIsViewEventModalOpen(true);
  };

  const handleCreateEvent = async () => {
    if (!eventForm.title || !eventForm.from_datetime) {
      showErrorToast("Validation Error", "Please fill in all required fields");
      return;
    }
    try {
      await createCalendarEvent(eventForm);
      showSuccessToast("Event created successfully");
      setIsAddEventModalOpen(false);
      // Reset form to default state
      resetEventForm();
      loadEvents();
    } catch (error: any) {
      showErrorToast("Failed to create event", error.message);
    }
  };

  const handleUpdateEvent = async () => {
    if (!selectedEvent?.id) return;
    try {
      await updateCalendarEvent(selectedEvent.id, selectedEvent);
      showSuccessToast("Event updated successfully");
      setIsViewEventModalOpen(false);
      setSelectedEvent(null);
      setIsTodo(false);
      loadEvents();
    } catch (error: any) {
      showErrorToast("Failed to update event", error.message);
    }
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent?.id) return;
    try {
      await deleteCalendarEvent(selectedEvent.id);
      showSuccessToast("Event deleted successfully");
      setIsViewEventModalOpen(false);
      setIsDeleteModalOpen(false);
      setSelectedEvent(null);
      setIsTodo(false);
      loadEvents();
    } catch (error: any) {
      showErrorToast("Failed to delete event", error.message);
    }
  };

  const handleCreateTodo = async () => {
    if (!todoForm.title || !todoForm.task_date) {
      showErrorToast("Validation Error", "Please enter a task title");
      return;
    }
    try {
      await createTodo(todoForm);
      showSuccessToast("Task created successfully");
      setIsTodoModalOpen(false);
      setTodoForm({ title: "", task_date: new Date().toISOString().split("T")[0], is_completed: false });
      // Reload todos to sync with calendar
      loadTodos(1);

      window.dispatchEvent(new CustomEvent("tasksUpdated"));
    } catch (error: any) {
      showErrorToast("Failed to create task", error.message);
    }
  };

  const handleUpdateTodo = async () => {
    if (!editingTodo?.id) return;
    try {
      await updateTodo(editingTodo.id, todoForm);
      showSuccessToast("Task updated successfully");
      setIsTodoModalOpen(false);
      setIsEditMode(false);
      setEditingTodo(null);
      setTodoForm({ title: "", task_date: new Date().toISOString().split("T")[0], is_completed: false });
      loadTodos(currentPage);

      window.dispatchEvent(new CustomEvent("tasksUpdated"));
    } catch (error: any) {
      showErrorToast("Failed to update task", error.message);
    }
  };

  const handleToggleComplete = async (todo: any) => {
    try {
      await updateTodo(todo.id, { is_completed: !todo.is_completed });
      loadTodos(currentPage);
    } catch (error: any) {
      showErrorToast("Failed to update task", error.message);
    }
  };

  const handleDeleteTodo = async () => {
    if (!todoToDelete?.id) return;
    try {
      await deleteTodo(todoToDelete.id);
      showSuccessToast("Task deleted successfully");
      setIsDeleteModalOpen(false);
      setTodoToDelete(null);
      loadTodos(1);

      window.dispatchEvent(new CustomEvent("tasksUpdated"));
    } catch (error: any) {
      showErrorToast("Failed to delete task", error.message);
    }
  };

  // Helper function to reset event form to default state
  const resetEventForm = () => {
    setEventForm({
      title: "",
      description: "",
      from_datetime: new Date().toISOString().split("T")[0] + "T00:00:00",
      to_datetime: new Date().toISOString().split("T")[0] + "T23:59:59",
      color: "#3b82f6",
      event_type: "public",
    });
  };

  // Helper function to reset all modal states
  const resetModalStates = () => {
    setIsAddEventModalOpen(false);
    setIsViewEventModalOpen(false);
    setIsTodoModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsEditMode(false);
    setSelectedEvent(null);
    setEditingTodo(null);
    setTodoToDelete(null);
    setIsTodo(false);
  };

  const openEditTodo = (todo: any) => {
    setEditingTodo(todo);
    const taskDateStr = convertApiDateToISO(todo.task_date);
    setTodoForm({
      title: todo.title,
      task_date: taskDateStr || new Date().toISOString().split("T")[0],
      is_completed: todo.is_completed,
    });
    setIsEditMode(true);
    setIsTodoModalOpen(true);
  };

  return (
    <div className="p-0 space-y-6 bg-gray-50 min-h-screen">
      <div className="grid grid-cols-1 lg:grid-cols-[70%_30%] gap-3">
        <Calendar
          events={events}
          todos={todos}
          onDateClick={handleDateClick}
          onEventClick={handleEventClick}
        />

        <TodoList
          todos={todos}
          currentPage={currentPage}
          totalTodos={totalTodos}
          pageSize={pageSize}
          onAddTodo={() => {
            setTodoForm({ title: "", task_date: new Date().toISOString().split("T")[0], is_completed: false });
            setIsEditMode(false);
            setIsTodoModalOpen(true);
          }}
          onEditTodo={openEditTodo}
          onDeleteTodo={(todo) => {
            setTodoToDelete(todo);
            setIsDeleteModalOpen(true);
          }}
          onToggleComplete={handleToggleComplete}
          onPageChange={loadTodos}
        />
      </div>

      {/* Add Event Modal */}
      {(role !== "Student" || "Parent") && <EventModal
        isOpen={isAddEventModalOpen}
        isViewMode={false}
        selectedEvent={null}
        eventForm={eventForm}
        isDeleteModalOpen={false}
        onClose={() => {
          setIsAddEventModalOpen(false);
          resetEventForm();
        }}
        onSave={handleCreateEvent}
        onDelete={() => { }}
        onFormChange={(field, value) => setEventForm({ ...eventForm, [field]: value })}
        onConfirmDelete={() => { }}
        onCloseDeleteModal={() => { }}
      />}

      {/* View/Edit Event Modal */}
      {(role !== "Student" || isTodo || "Parent") && <EventModal
        isOpen={isViewEventModalOpen}
        isViewMode={true}
        selectedEvent={selectedEvent}
        eventForm={selectedEvent || eventForm}
        isDeleteModalOpen={isDeleteModalOpen}
        onClose={() => {
          setIsViewEventModalOpen(false);
          setIsTodo(false);
          setSelectedEvent(null);
        }}
        onSave={handleUpdateEvent} // <-- PASS THE UPDATE HANDLER DIRECTLY
        onDelete={() => {
          if (!isTodo) {
            setIsDeleteModalOpen(true);
            setIsViewEventModalOpen(false);
          }
        }}
        onFormChange={(field, value) => !isTodo && setSelectedEvent({ ...selectedEvent, [field]: value })}
        onConfirmDelete={handleDeleteEvent}
        onCloseDeleteModal={() => {
          setIsDeleteModalOpen(false);
          setSelectedEvent(null);
          setIsTodo(false);
        }}
        isTodo={isTodo}
      />}

      {/* Todo Modal */}
      <TodoModal
        isOpen={isTodoModalOpen}
        isEditMode={isEditMode}
        todoForm={todoForm}
        onClose={() => {
          setIsTodoModalOpen(false);
          setIsEditMode(false);
          setEditingTodo(null);
          setTodoForm({ title: "", task_date: new Date().toISOString().split("T")[0], is_completed: false });
        }}
        onSave={isEditMode ? handleUpdateTodo : handleCreateTodo}
        onFormChange={(field, value) => setTodoForm({ ...todoForm, [field]: value })}
      />

      {/* Delete Confirmation Modal for Todos */}
      <ConfirmModal
        isOpen={isDeleteModalOpen && !!todoToDelete}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setTodoToDelete(null);
        }}
        onConfirm={() => {
          if (todoToDelete) {
            handleDeleteTodo();
          }
        }}
        title="Confirm Delete"
        message="Are you sure you want to delete this task? This action cannot be undone."
        type="delete"
      />
    </div>
  );
}


