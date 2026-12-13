import React, { useState } from "react";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import Stack from "../ui/Stack";

export type InventoryFormValues = {
  name: string;
  category: string;
  quantity: number;
  location: string;
  status: "available" | "in-use" | "maintenance" | "retired";
  description?: string;
};

interface InventoryFormProps {
  inventory?: InventoryFormValues;
  onSubmit: (values: InventoryFormValues) => void;
  onCancel: () => void;
  loading?: boolean;
}

const statusOptions = [
  { value: "available", label: "Available" },
  { value: "in-use", label: "In Use" },
  { value: "maintenance", label: "Maintenance" },
  { value: "retired", label: "Retired" },
];

const InventoryForm: React.FC<InventoryFormProps> = ({
  inventory,
  onSubmit,
  onCancel,
  loading,
}) => {
  const [form, setForm] = useState<InventoryFormValues>(
    inventory || {
      name: "",
      category: "",
      quantity: 0,
      location: "",
      status: "available",
      description: "",
    }
  );

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Stack direction="col" gap={4}>
        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="name"
          >
            Item Name
          </label>
          <Input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="category"
          >
            Category
          </label>
          <Input
            id="category"
            name="category"
            type="text"
            value={form.category}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="quantity"
          >
            Quantity
          </label>
          <Input
            id="quantity"
            name="quantity"
            type="number"
            value={form.quantity}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="location"
          >
            Location
          </label>
          <Input
            id="location"
            name="location"
            type="text"
            value={form.location}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="status"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            rows={2}
          />
        </div>
        <Stack
          direction="row"
          gap={4}
          className="justify-end pt-4 items-center space-x-3"
        >
          <Button type="submit" color="primary" loading={loading}>
            Save
          </Button>
          <Button
            type="button"
            variant="outlined"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default InventoryForm;
