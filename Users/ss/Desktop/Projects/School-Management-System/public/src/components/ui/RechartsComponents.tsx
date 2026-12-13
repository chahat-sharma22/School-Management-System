"use client";

import React from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts";

// Custom colors matching the screenshot
const COLORS = {
  fees: "#22c55e",      // Green
  expenses: "#ef4444",   // Red
  income: {
    donation: "#22c55e",      // Green
    rent: "#f59e0b",          // Yellow
    miscellaneous: "#4E99AD", // Teal
    bookSale: "#9ca3af",      // Light Gray
    uniformSale: "#7c3aed",   // Purple
  },
  expense: {
    stationery: "#7c3aed",    // Purple
    electricity: "#4E99AD",   // Blue
    telephone: "#f59e0b",     // Orange
    miscellaneous: "#64748b", // Dark Brown
    flower: "#9ca3af",        // Light Gray
  }
};

// Daily Bar Chart Component
export function DailyBarChart({ 
  title, 
  feesData, 
  expenseData, 
  month, 
  year 
}: { 
  title: string; 
  feesData: number[]; 
  expenseData: number[]; 
  month: string; 
  year: number; 
}) {
  // Generate data for 31 days
  const data = Array.from({ length: 31 }, (_, i) => ({
    day: String(i + 1).padStart(2, '0'),
    fees: feesData[i] || 0,
    expenses: expenseData[i] || 0,
  }));

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 h-[340px] flex flex-col">
      <h3 className="text-sm font-semibold text-gray-800 mb-2">{title}</h3>
      <div className="flex-1">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} margin={{ top: 28, right: 20, left: 20, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis 
            dataKey="day" 
            tick={{ fontSize: 12 }}
            tickLine={{ stroke: '#d1d5db' }}
            axisLine={{ stroke: '#d1d5db' }}
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            tickLine={{ stroke: '#d1d5db' }}
            axisLine={{ stroke: '#d1d5db' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '12px'
            }}
          />
          <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: 12 }} />
          <Bar 
            dataKey="fees" 
            name="Fees Collection" 
            fill={COLORS.fees}
            radius={[2, 2, 0, 0]}
          />
          <Bar 
            dataKey="expenses" 
            name="Expenses" 
            fill={COLORS.expenses}
            radius={[2, 2, 0, 0]}
          />
        </RechartsBarChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

// Session Line Chart Component
export function SessionLineChart({ 
  title, 
  feesData, 
  expenseData, 
  sessionYear,
  monthNames 
}: { 
  title: string; 
  feesData: number[]; 
  expenseData: number[]; 
  sessionYear: string;
  monthNames?: string[];
}) {
  // Academic session months (April to March)
  const academicMonths = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
  
  // If monthNames are provided, map them to the academic session months
  let data;
  if (monthNames && monthNames.length > 0) {
    // Create a map of month names to their values
    const monthDataMap = new Map();
    monthNames.forEach((monthName, index) => {
      // Extract just the month name (e.g., "October 2025" -> "October")
      const month = monthName.split(' ')[0];
      monthDataMap.set(month, {
        fees: feesData[index] || 0,
        expenses: expenseData[index] || 0,
      });
    });
    
    // Map academic months to data, using 0 for months without data
    data = academicMonths.map(month => ({
      month,
      fees: monthDataMap.get(month)?.fees || 0,
      expenses: monthDataMap.get(month)?.expenses || 0,
    }));
  } else {
    // Fallback to using feesData and expenseData directly
    data = academicMonths.map((month, index) => ({
      month,
      fees: feesData[index] || 0,
      expenses: expenseData[index] || 0,
    }));
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 h-[340px] flex flex-col">
      <h3 className="text-sm font-semibold text-gray-800 mb-2">{title}</h3>
      <div className="flex-1">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 28, right: 20, left: 20, bottom: 38 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis 
            dataKey="month" 
            tick={{ fontSize: 12 }}
            angle={-35}
            textAnchor="end"
            tickLine={{ stroke: '#d1d5db' }}
            axisLine={{ stroke: '#d1d5db' }}
            interval={0}
            minTickGap={0}
            tickMargin={14}
            height={50}
            padding={{ left: 10, right: 10 }}
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            tickLine={{ stroke: '#d1d5db' }}
            axisLine={{ stroke: '#d1d5db' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '12px'
            }}
          />
          <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: 12 }} />
          <Line 
            type="monotone" 
            dataKey="fees" 
            name="Fees Collection" 
            stroke={COLORS.fees} 
            strokeWidth={2}
            dot={{ fill: COLORS.fees, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line 
            type="monotone" 
            dataKey="expenses" 
            name="Expenses" 
            stroke={COLORS.expenses} 
            strokeWidth={2}
            dot={{ fill: COLORS.expenses, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

// Semi-Circular Pie Chart Component
export function SemiCircularPieChart({ 
  title, 
  data, 
  colors 
}: { 
  title: string; 
  data: { name: string; value: number; color: string }[]; 
  colors: string[];
}) {
  // Handle empty data
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-40">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">📊</div>
            <p className="text-sm">No data available</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 h-[340px] flex flex-col">
      <h3 className="text-sm font-semibold text-gray-800 mb-2">{title}</h3>
      {/* Compact legend above chart, single line when possible */}
      <div className="flex flex-wrap items-center gap-4 mb-2 text-xs">
        {data.map((item) => (
          <div key={`legend-${item.name}`} className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
            <span className="text-gray-700">{item.name}</span>
          </div>
        ))}
      </div>
      <div className="flex-1 flex items-center gap-6">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={data}
              cx="50%"
              cy="90%"
              startAngle={180}
              endAngle={0}
              innerRadius={56}
              outerRadius={104}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '12px'
              }}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// Income Chart Data Generator
export function generateIncomeData(incomeData: { name: string; amount: number }[]) {
  // Handle array format from API response - show all items including 0 amounts
  const entries = incomeData || [];
  
  if (entries.length === 0) {
    return [];
  }

  // Fixed color palette for consistent colors
  const PALETTE = [
    "#4E99AD", // Blue
    "#16a34a", // Green  
    "#f59e0b", // Orange
    "#ef4444", // Red
    "#4E99AD", // Cyan
    "#7c3aed", // Purple
    "#10b981", // Emerald
    "#f97316", // Orange-500
    "#84cc16", // Lime
    "#8b5cf6", // Violet
    "#14b8a6", // Teal
    "#dc2626", // Red-600
  ];

  // Simple approach: assign colors in order
  return entries ? entries?.map((item, index) => ({
    name: item.name,
    value: item.amount === 0 ? 1 : item.amount, // Set minimum value for 0 amounts to make them visible
    color: PALETTE[index % PALETTE.length],
  })):[];
}

// Expense Chart Data Generator
export function generateExpenseData(expenseData: { name: string; amount: number }[]) {
  // Handle array format from API response - show all items including 0 amounts
  const entries = expenseData || [];
  
  if (entries.length === 0) {
    return [];
  }

  // Fixed color palette for consistent colors (different from income)
  const PALETTE = [
    "#7c3aed", // Purple
    "#4E99AD", // Blue
    "#f59e0b", // Orange
    "#22c55e", // Green
    "#ef4444", // Red
    "#4E99AD", // Cyan
    "#84cc16", // Lime
    "#a855f7", // Violet
    "#10b981", // Emerald
    "#4E99AD", // Sky
    "#eab308", // Yellow
    "#64748b", // Slate
  ];

  // Simple approach: assign colors in order
  return entries ?  entries?.map((item, index) => ({
    name: item.name,
    value: item.amount === 0 ? 1 : item.amount, // Set minimum value for 0 amounts to make them visible
    color: PALETTE[index % PALETTE.length],
  })): [];
  
}
