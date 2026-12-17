import React, { useState, useEffect } from "react";

interface Settlement {
  id: string;
  from: string;
  to: string;
  amount: number;
  description: string;
  date: string;
  status: "pending" | "completed";
}

export default function SettlementList() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [newSettlement, setNewSettlement] = useState({
    from: "",
    to: "",
    amount: 0,
    description: "",
  });

  useEffect(() => {
    fetchSettlements();
  }, []);

  const fetchSettlements = async () => {
    try {
      const res = await fetch("/api/settlements");
      const data = await res.json();
      setSettlements(data || []);
    } catch (error) {
      console.error("Failed to fetch settlements", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSettlement),
      });
      setNewSettlement({
        from: "",
        to: "",
        amount: 0,
        description: "",
      });
      fetchSettlements();
    } catch (error) {
      console.error("Failed to create settlement", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">New Settlement</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From (email)
            </label>
            <input
              type="text"
              value={newSettlement.from}
              onChange={(e) => 
                setNewSettlement({ ...newSettlement, from: e.target.value })}
              placeholder="who@owes.example.com"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To (email)
            </label>
            <input
              type="text"
              value={newSettlement.to}
              onChange={(e) => 
                setNewSettlement({ ...newSettlement, to: e.target.value })}
              placeholder="you@example.com"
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
              value={newSettlement.amount}
              onChange={(e) => 
                setNewSettlement({ ...newSettlement, amount: Number(e.target.value) })}
              placeholder="0"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={newSettlement.description}
              onChange={(e) => 
                setNewSettlement({ ...newSettlement, description: e.target.value })}
              placeholder="Settlement description"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--primary-color)] text-white py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Add Settlement
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Settlements</h2>
        {settlements.length === 0 && (
          <p className="text-gray-500">No settlements yet</p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-table bg-white rounded-xl shadow-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="p-4 text-left text-gray-600 font-medium">From</th>
                <th className="p-4 text-left text-gray-600 font-medium">To</th>
                <th className="p-4 text-left text-gray-600 font-medium">Amount</th>
                <th className="p-4 text-left text-gray-600 font-medium">Description</th>
                <th className="p-4 text-left text-gray-600 font-medium">Status</th>
                <th className="p-4 text-left text-gray-600 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((settlement) => (
                <tr key={settlement.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="p-4">{settlement.from}</td>
                  <td className="p-4">{settlement.to}</td>
                  <td className="p-4">{"\u20B9"}{settlement.amount}</td>
                  <td className="p-4">{settlement.description}</td>
                  <td className="p-4">
                    <span 
                      className={`inline-flex items-center px-2 py-1 rounded text-xs ${
                        settlement.status === "pending" 
                          ? "bg-yellow-100 text-yellow-800" 
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {settlement.status}
                    </span>
                  </td>
                  <td className="p-4">{new Date(settlement.date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}