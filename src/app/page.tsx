
"use client";

import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type Order = {
  id: string;
  customerName?: string;
  phone?: string;
  address?: string;
  role?: string;
  total?: number;
  status?: string;
  paymentStatus?: string;
  items?: { name: string; quantity: number; price: number }[];
  createdAt?: Timestamp;
};

const statuses = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "orders"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as Order[]
        );
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Firestore error:", err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  async function changeStatus(orderId: string, status: string) {
    try {
      setUpdatingId(orderId);
      await updateDoc(doc(db, "orders", orderId), { status });
    } catch (err) {
      console.error("Status update failed:", err);
      alert("Could not update status. Check your Firestore rules.");
    } finally {
      setUpdatingId("");
    }
  }

  const revenue = orders.reduce(
    (sum, order) => sum + (order.total || 0),
    0
  );

  const pendingCount = orders.filter(
    (order) => (order.status || "Pending") === "Pending"
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-blue-950">
              AquaPure
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Admin Management Dashboard
            </p>
          </div>

          <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
            ● Live Firestore Connection
          </span>
        </header>

        <section className="mb-8 grid gap-5 sm:grid-cols-3">
          <Stat title="Total Orders" value={orders.length} />
          <Stat
            title="Total Order Value"
            value={`₹${revenue.toLocaleString("en-IN")}`}
          />
          <Stat title="Pending Orders" value={pendingCount} />
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              Customer Orders
            </h2>
            <p className="text-sm text-slate-500">
              Orders received from the AquaPure mobile application
            </p>
          </div>

          {loading && (
            <p className="py-10 text-center text-slate-600">
              Loading orders...
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </p>
          )}

          {!loading && !error && orders.length === 0 && (
            <p className="py-10 text-center text-slate-500">
              No orders received yet.
            </p>
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Products</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-slate-100 text-slate-700"
                    >
                      <td className="p-3">
                        <p className="font-semibold text-slate-900">
                          {order.customerName || "Customer"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.role || "Customer"}
                        </p>
                        {order.address && (
                          <p className="mt-1 max-w-48 text-xs text-slate-500">
                            {order.address}
                          </p>
                        )}
                      </td>

                      <td className="p-3">
                        {order.phone || "—"}
                      </td>

                      <td className="p-3">
                        {order.items?.map((item, i) => (
                          <p key={i}>
                            {item.name} × {item.quantity}
                          </p>
                        ))}
                      </td>

                      <td className="p-3 font-bold text-slate-900">
                        ₹{(order.total || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="p-3">
                        <select
                          value={order.status || "Pending"}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            changeStatus(order.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:opacity-50"
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                        {updatingId === order.id && (
                          <p className="mt-1 text-xs text-blue-600">
                            Saving...
                          </p>
                        )}
                      </td>

                      <td className="p-3 text-slate-600">
                        {order.createdAt?.toDate
                          ? order.createdAt.toDate().toLocaleString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          AquaPure Admin • Pure Water. Pure Life.
        </p>
      </div>
    </main>
  );
}

function Stat({
  title,
  value,
}: {
  title: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-600">{title}</p>
      <p className="mt-3 text-3xl font-extrabold text-blue-950">
        {value}
      </p>
    </div>
  );
}
