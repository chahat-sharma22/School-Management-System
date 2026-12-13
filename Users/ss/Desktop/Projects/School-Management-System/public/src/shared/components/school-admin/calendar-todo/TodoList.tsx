"use client";
import React from "react";
import { MdAdd, MdEdit, MdDelete } from "react-icons/md";

interface Todo {
  id: number;
  title: string;
  task_date?: any;
  is_completed: boolean;
}

interface TodoListProps {
  todos: Todo[];
  currentPage: number;
  totalTodos: number;
  onAddTodo: () => void;
  onEditTodo: (todo: Todo) => void;
  onDeleteTodo: (todo: Todo) => void;
  onToggleComplete: (todo: Todo) => void;
  onPageChange: (page: number) => void;
  pageSize: number;
}

export default function TodoList({
  todos,
  currentPage,
  totalTodos,
  onAddTodo,
  onEditTodo,
  onDeleteTodo,
  onToggleComplete,
  onPageChange,
  pageSize,
}: TodoListProps) {
  const formatDate = (apiDate: any): string => {
    if (!apiDate) return "";
    if (typeof apiDate === "string") return apiDate;
    if (apiDate.year && apiDate.month && apiDate.day) {
      return `${String(apiDate.day).padStart(2, "0")}/${String(
        apiDate.month
      ).padStart(2, "0")}/${apiDate.year}`;
    }
    return "";
  };

  const totalPages = Math.ceil(totalTodos / pageSize);

  // ✅ Sort todos: incomplete first, completed last
  const sortedTodos = [...todos].sort((a, b) => {
    return Number(a.is_completed) - Number(b.is_completed);
  });

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">To Do List</h2>
        <button
          onClick={onAddTodo}
          className="flex items-center gap-2 bg-[#1e40b0] hover:bg-[#062796] hover:opacity-90 text-white px-4 py-2 rounded "
        >
          <MdAdd size={20} />
        </button>
      </div>

      <div className="space-y-2 max-h-[600px] overflow-y-auto">
        {sortedTodos.map((todo) => (
          <div
            key={todo.id}
            className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50"
          >
            <input
              type="checkbox"
              checked={todo.is_completed || false}
              onChange={() => onToggleComplete(todo)}
              className="mt-1 accent-[#1e40b0] hover:accent-[#062796] hover:opacity-90"
            />

            <div className="flex-1">
              <p
                className={`font-medium ${
                  todo.is_completed
                    ? "line-through text-gray-500"
                    : "text-orange-600"
                }`}
              >
                {todo.title}
              </p>
              {todo.task_date && (
                <p className="text-sm text-gray-500 mt-1">
                  {formatDate(todo.task_date)}
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => onEditTodo(todo)}
                className="text-[#1e40b0] hover:text-[#062796] hover:opacity-90"
              >
                <MdEdit size={20} />
              </button>
              <button
                onClick={() => onDeleteTodo(todo)}
                className="text-red-500 hover:text-red-700"
              >
                <MdDelete size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded bg-gray-100 disabled:opacity-50"
          >
            {"<"}
          </button>
          {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i + 1).map(
            (page) => (
              <button
                key={page}
                onClick={() => onPageChange(page)}
                className={`px-4 py-2 rounded ${
                  currentPage === page
                    ? "bg-gray-800 text-white"
                    : "bg-gray-100"
                }`}
              >
                {page}
              </button>
            )
          )}
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded bg-gray-100 disabled:opacity-50"
          >
            {">>"}
          </button>
        </div>
      )}
    </div>
  );
}
