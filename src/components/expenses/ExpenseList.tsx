import React, { useState, useEffect } from "react";

interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  date: string;
}

export default function ExpenseList() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [newExpense, setNewExpense] = useState({
    description: "",
    amount: 0,
    paidBy: "",
    splitAmong: [] as string[],
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const res = await fetch("/api/expenses");
      const data = await res.json();
      setExpenses(data || []);
    } catch (error) {
      console.error("Failed to fetch expenses", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newExpense),
      });
      setNewExpense({
        description: "",
        amount: 0,
        paidBy: "",
        splitAmong: [],
      });
      fetchExpenses();
    } catch (error) {
      console.error("Failed to create expense", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">New Expense</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={newExpense.description}
              onChange={(e) => 
                setNewExpense({ ...newExpense, description: e.target.value })}
              placeholder="Expense description"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount
            </label>
            <input
              type="number"
              value={newExpense.amount}
              onChange={(e) => 
                setNewExpense({ ...newExpense, amount: Number(e.target.value) })}
              placeholder="0"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Paid By
            </label>
            <input
              type="text"
              value={newExpense.paidBy}
              onChange={(e) => 
                setNewExpense({ ...newExpense, paidBy: e.target.value })}
              placeholder="Who paid"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Split Among (comma-separated emails)
            </label>
            <input
              type="text"
              value={newExpense.splitAmong.join(", ")}
              onChange={(e) => 
                setNewExpense({ ...newExpense, splitAmong: e.target.value.split(",").map((s: string) => s.trim()).filter((s: string) => s) })}
              placeholder="friend1@example.com, friend2@example.com"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--primary-color)] text-white py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Add Expense
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Expenses</h2>
        {expenses.length === 0 && (
          <p className="text-gray-500">No expenses yet</p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-table bg-white rounded-xl shadow-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="p-4 text-left text-gray-600 font-medium">Description</th>
                <th className="p-4 text-left text-gray-600 font-medium">Amount</th>
                <th className="p-4 text-left text-gray-600 font-medium">Paid By</th>
                <th className="p-4 text-left text-gray-600 font-medium">Split Among</th>
                <th className="p-4 text-left text-gray-600 font-medium">Date</th>
                <th className="p-4 text-left text-gray-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="p-4">{expense.description}</td>
                  <td className="p-4">{"\u20B9"}{expense.amount}</td>
                  <td className="p-4">{expense.paidBy}</td>
                  <td className="p-4">
                    {expense.splitAmong.map((email: string) => (
                      <span key={email} className="inline-flex items-center px-2 py-1 bg-gray-100 rounded text-xs mr-1">
                        {email}
                      </span>
                    ))}
                  </td>
                  <td className="p-4">{new Date(expense.date).toLocaleDateString()}</td>
                  <td className="p-4">
                    <button className="text-primary text-sm hover:underline">
                      Settle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}