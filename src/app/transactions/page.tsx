"use client";

import { useState, useEffect } from "react";

type Transaction = {
  id: string;
  description: string;
  category: string;
  instrument: string;
  status: "Successful" | "Failed";
  paymentType: string;
  amount: number;
  date: string;
  month: string;
  year: string;
};

type Filter = {
  month: string;
  category: string;
  instrument: string;
  status: string;
  paymentType: string;
};

export default function TransactionsPage() {
  const [activeView, setActiveView] = useState<"split" | "bank">("split");
  const [filters, setFilters] = useState<Filter>({
    month: "All time",
    category: "All",
    instrument: "All",
    status: "All",
    paymentType: "All",
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);

  // Sample transaction data with Indian Rupee formatting
  const sampleTransactions: Transaction[] = [
    {
      id: "txn-001",
      description: "Jio Mobile Recharge",
      category: "Recharge & bill",
      instrument: "UPI",
      status: "Successful",
      paymentType: "IPO",
      amount: 299,
      date: "2024-12-15",
      month: "Dec",
      year: "2024",
    },
    {
      id: "txn-002",
      description: "Airtel DTH Recharge",
      category: "Recharge & bill",
      instrument: "UPI",
      status: "Successful",
      paymentType: "IPO",
      amount: 399,
      date: "2024-12-12",
      month: "Dec",
      year: "2024",
    },
    {
      id: "txn-003",
      description: "Electricity Bill",
      category: "Utilities",
      instrument: "Bank Account",
      status: "Successful",
      paymentType: "External autopay",
      amount: 1540,
      date: "2024-12-10",
      month: "Dec",
      year: "2024",
    },
    {
      id: "txn-004",
      description: "Vi Prepaid",
      category: "Recharge & bill",
      instrument: "External UPI ID",
      status: "Failed",
      paymentType: "IPO",
      amount: 249,
      date: "2024-12-08",
      month: "Dec",
      year: "2024",
    },
    {
      id: "txn-005",
      description: "Amazon Purchase",
      category: "Merchant payment",
      instrument: "UPI",
      status: "Successful",
      paymentType: "IPO",
      amount: 899,
      date: "2024-11-30",
      month: "Nov",
      year: "2024",
    },
    {
      id: "txn-006",
      description: "Food Delivery",
      category: "Merchant payment",
      instrument: "Bank Account",
      status: "Successful",
      paymentType: "External autopay",
      amount: 450,
      date: "2024-11-28",
      month: "Nov",
      year: "2024",
    },
    {
      id: "txn-007",
      description: "JioFiber Broadband",
      category: "Utilities",
      instrument: "Bank Account",
      status: "Successful",
      paymentType: "External autopay",
      amount: 750,
      date: "2024-11-25",
      month: "Nov",
      year: "2024",
    },
    {
      id: "txn-008",
      description: "Insurance Premium",
      category: "Insurance",
      instrument: "UPI",
      status: "Successful",
      paymentType: "IPO",
      amount: 2500,
      date: "2024-11-20",
      month: "Nov",
      year: "2024",
    },
  ];

  // Initialize with sample data on mount
  useEffect(() => {
    setTransactions(sampleTransactions);
    calculateMonthlyTotal("Dec");
  }, []);

  const calculateMonthlyTotal = (month: string) => {
    const filtered = month === "All time"
      ? sampleTransactions
      : sampleTransactions.filter((t) => t.month === month);
    const total = filtered.reduce((sum, t) => sum + t.amount, 0);
    setMonthlyTotal(total);
  };

  const applyFilters = (newFilters: Filter) => {
    setFilters(newFilters);
    calculateMonthlyTotal(newFilters.month);
  };

  // Recalculate total when month filter changes
  useEffect(() => {
    calculateMonthlyTotal(filters.month);
  }, [filters.month]);

  const displayedTransactions = transactions.filter((t) => {
    if (activeView === "bank") return t.instrument === "Bank Account" || t.paymentType.toLowerCase().includes("bank") || t.paymentType.toLowerCase().includes("transfer");
    return !(t.instrument === "Bank Account" && t.paymentType.toLowerCase().includes("transfer"));
  });

  return (
    <div className="home-screen">
      {/* Left: Transaction History label */}
      <div style={{ padding: "20px", borderBottom: "1px solid rgba(28, 43, 74, 0.08)" }}>
        <span style={{ fontFamily: "Poppins, system-ui, sans-serif", fontSize: "12px", color: "#6f5a4b", textTransform: "uppercase", fontWeight: "600" }}>
          Transaction History
        </span>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button type="button" onClick={() => setActiveView("split")} style={{ padding: "10px 14px", borderRadius: 999, border: "1px solid rgba(26,18,8,0.12)", background: activeView==="split" ? "#1a1208" : "#fff", color: activeView==="split" ? "#fffaf6" : "#1a1208", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Split expenses</button>
          <button type="button" onClick={() => setActiveView("bank")} style={{ padding: "10px 14px", borderRadius: 999, border: "1px solid rgba(26,18,8,0.12)", background: activeView==="bank" ? "#1a1208" : "#fff", color: activeView==="bank" ? "#fffaf6" : "#1a1208", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Bank transfers</button>
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 12, color: "#7a6a5a" }}>
          {activeView === "split" ? "Split expenses you shared with others." : "Bank transfer records (outside Evenly)."}
        </p>
      </div>

      {/* Month/Year + Total Amount in same line */}
      <div style={{
        padding: "20px",
        borderBottom: "1px solid rgba(28, 43, 74, 0.08)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <div style={{
          display: "flex",
          gap: "12px",
        }}>
          <select
            style={{
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "120px",
            }}
            onChange={(e) => applyFilters({ ...filters, month: e.target.value })}
          >
            <option value="All time">All time</option>
            <option value="Dec">Dec 2024</option>
            <option value="Nov">Nov 2024</option>
            <option value="Oct">Oct 2024</option>
            <option value="Sep">Sep 2024</option>
          </select>

          <select
            style={{
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "100px",
            }}
            onChange={(e) => applyFilters({ ...filters, month: e.target.value.split(" ")[0] })}
          >
            <option value="Dec">December</option>
            <option value="Nov">November</option>
            <option value="Oct">October</option>
            <option value="Sep">September</option>
          </select>
        </div>

        <div style={{
          fontFamily: "Poppins, system-ui, sans-serif",
          fontSize: "14",
          color: "#0b1444",
          fontWeight: "600",
        }}>
{"\u20B9"}{monthlyTotal.toLocaleString("en-IN")}
        </div>
      </div>

      {/* Filter Bar below search (right corner) */}
      <div style={{
        padding: "20px",
        background: "#fff",
        borderRadius: "20px",
        margin: "24px 20px",
        boxShadow: "0 2px 8px rgba(28, 43, 74, 0.08)",
      }}>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <select
            style={{
              flex: "1",
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "200px",
            }}
            onChange={(e) =>
              applyFilters({
                ...filters,
                category: e.target.value,
              })
            }
          >
            <option value="All">Category</option>
            <option value="Recharge & bill">Recharge & bill</option>
            <option value="Merchant payment">Merchant payment</option>
            <option value="Utilities">Utilities</option>
            <option value="Insurance">Insurance</option>
          </select>

          <select
            style={{
              flex: "1",
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "200px",
            }}
            onChange={(e) =>
              applyFilters({
                ...filters,
                instrument: e.target.value,
              })
            }
          >
            <option value="All">Instrument</option>
            <option value="UPI">UPI</option>
            <option value="Bank Account">Bank Account</option>
            <option value="External UPI ID">External UPI ID</option>
          </select>

          <select
            style={{
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "200px",
            }}
            onChange={(e) =>
              applyFilters({
                ...filters,
                status: e.target.value,
              })
            }
          >
            <option value="All">Status</option>
            <option value="Successful">Successful</option>
            <option value="Failed">Failed</option>
          </select>

          <select
            style={{
              appearance: "none",
              border: "1px solid rgba(28, 43, 74, 0.12)",
              background: "#fff",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#0b1444",
              minWidth: "200px",
            }}
            onChange={(e) =>
              applyFilters({
                ...filters,
                paymentType: e.target.value,
              })
            }
          >
            <option value="All">Payment type</option>
            <option value="IPO">IPO</option>
            <option value="External autopay">External autopay</option>
          </select>
        </div>
      </div>

      {/* Transactions List */}
      <div style={{
        padding: "20px",
        background: "#fff",
        borderRadius: "20px",
        margin: "24px 20px",
        boxShadow: "0 2px 8px rgba(28, 43, 74, 0.08)",
      }}>
        {transactions.length === 0 && (
          <p style={{ padding: "20px", textAlign: "center", color: "#6f5a4b" }}>
            No transactions found. Try adjusting the filters above.
          </p>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8f5f0" }}>
                <th
                  style={{
                    padding: "12px 16px",
                    fontFamily: "Poppins, system-ui, sans-serif",
                    fontSize: "11px",
                    color: "#6f5a4b",
                    textTransform: "uppercase",
                    border: "1px solid rgba(28, 43, 74, 0.08)",
                    textAlign: "left",
                  }}
                >
                  Description
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    fontFamily: "Poppins, system-ui, sans-serif",
                    fontSize: "11px",
                    color: "#6f5a4b",
                    textTransform: "uppercase",
                    border: "1px solid rgba(28, 43, 74, 0.08)",
                    textAlign: "left",
                  }}
                >
                  Category
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    fontFamily: "Poppins, system-ui, sans-serif",
                    fontSize: "11px",
                    color: "#6f5a4b",
                    textTransform: "uppercase",
                    border: "1px solid rgba(28, 43, 74, 0.08)",
                    textAlign: "left",
                  }}
                >
                  Instrument
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    fontFamily: "Poppins, system-ui, sans-serif",
                    fontSize: "11px",
                    color: "#6f5a4b",
                    textTransform: "uppercase",
                    border: "1px solid rgba(28, 43, 74, 0.08)",
                    textAlign: "left",
                  }}
                >
                  Status
                </th>
                <th
                  style={{
                    padding: "12px 16px",
                    fontFamily: "Poppins, system-ui, sans-serif",
                    fontSize: "11px",
                    color: "#6f5a4b",
                    textTransform: "uppercase",
                    border: "1px solid rgba(28, 43, 74, 0.08)",
                    textAlign: "right",
                  }}
                >
                  Amount (₹)
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedTransactions.map((t) => (
                <tr
                  key={t.id}
                  style={{
                    borderBottom: "1px solid rgba(28, 43, 74, 0.04)",
                  }}
                >
                  <td
                    style={{
                      padding: "12px 16px",
                      fontFamily: "Poppins, system-ui, sans-serif",
                      fontSize: "13px",
                      color: "#0b1444",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.description}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontFamily: "Poppins, system-ui, sans-serif",
                      fontSize: "12px",
                      color: "#0b1444",
                    }}
                  >
                    {t.category}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontFamily: "Poppins, system-ui, sans-serif",
                      fontSize: "12px",
                      color: "#0b1444",
                    }}
                  >
                    {t.instrument}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontFamily: "Poppins, system-ui, sans-serif",
                      fontSize: "12px",
                      color: t.status === "Successful" ? "#14a44d" : "#b8461f",
                    }}
                  >
                    {t.status}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontFamily: "Poppins, system-ui, sans-serif",
                      fontSize: "13px",
                      color: "#0b1444",
                      fontWeight: "600",
                      textAlign: "right",
                    }}
                  >
                    {"\u20B9"}{t.amount.toLocaleString("en-IN")}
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