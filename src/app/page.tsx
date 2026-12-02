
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
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";

const ADMIN_UID = "qjmbRQOl49btxVR1jqeXKOhtL1q2";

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

type ServiceRequest = {
  id: string;
  customerName?: string;
  phone?: string;
  address?: string;
  issue?: string;
  status?: string;
  createdAt?: Timestamp;
};

const statuses = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const serviceStatuses = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled",
];

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
const [serviceLoading, setServiceLoading] = useState(true);
const [serviceError, setServiceError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const isAdmin = user?.uid === ADMIN_UID;

  useEffect(() => {
    if (!isAdmin) {
      setServiceRequests([]);
      setLoading(false);
      return;
    }

    setServiceLoading(true);

    const q = query(
      collection(db, "serviceRequests"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setServiceRequests(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as ServiceRequest[]
        );
        setServiceLoading(false);
        setError("");
      },
      (err) => {
        console.error("Service requests error:", err);
        setServiceError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [isAdmin]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError("");

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (result.user.uid !== ADMIN_UID) {
        await signOut(auth);
        setLoginError("This account is not authorized as an admin.");
      }
    } catch (err) {
      console.error(err);
      setLoginError("Login failed. Check your email and password.");
    }
  }

  async function changeStatus(orderId: string, status: string) {
    try {
      setUpdatingId(orderId);
      await updateDoc(doc(db, "orders", orderId), { status });
    } catch (err) {
      console.error(err);
      alert("Could not update order status. Check Firestore rules.");
    } finally {
      setUpdatingId("");
    }
  }

  async function changeServiceStatus(requestId: string, status: string) {
  try {
    setUpdatingId(requestId);

    await updateDoc(doc(db, "serviceRequests", requestId), {
      status,
    });
  } catch (err) {
    console.error(err);
    alert("Could not update service request status.");
  } finally {
    setUpdatingId("");
  }
}

  async function handleLogout() {
    await signOut(auth);
    setOrders([]);
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-slate-600">Checking admin login...</p>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-5">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg"
        >
          <h1 className="text-3xl font-extrabold text-blue-950">
            AquaPure
          </h1>
          <p className="mb-7 mt-2 text-slate-500">
            Administrator Login
          </p>

          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Admin Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter admin email"
            className="mb-5 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-blue-500"
          />

          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="mb-5 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-blue-500"
          />

          {loginError && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-950 p-3 font-semibold text-white hover:bg-blue-900"
          >
            Login to Dashboard
          </button>

          <p className="mt-5 text-center text-xs text-slate-400">
            Authorized administrators only
          </p>
        </form>
      </main>
    );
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
            <p className="mt-1 text-xs text-slate-500">
              Signed in as {user.email}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              ● Live Firestore
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Logout
            </button>
          </div>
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
                      <td className="p-3">{order.phone || "—"}</td>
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
                          className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold text-slate-800 disabled:opacity-50"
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

                <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              Service Requests
            </h2>
            <p className="text-sm text-slate-500">
              Customer service bookings from the mobile application
            </p>
          </div>

          {serviceLoading && (
            <p className="py-6 text-center text-slate-600">
              Loading service requests...
            </p>
          )}

          {serviceError && (
            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              {serviceError}
            </p>
          )}

          {!serviceLoading && !serviceError && serviceRequests.length === 0 && (
            <p className="py-6 text-center text-slate-500">
              No service requests received yet.
            </p>
          )}

          {!serviceLoading && !serviceError && serviceRequests.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Address</th>
                    <th className="p-3">Issue</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {serviceRequests.map((request) => (
                    <tr key={request.id} className="border-b border-slate-100 text-slate-700">
                      <td className="p-3 font-semibold text-slate-900">
                        {request.customerName || "Customer"}
                      </td>
                      <td className="p-3">{request.phone || "—"}</td>
                      <td className="p-3">{request.address || "—"}</td>
                      <td className="p-3">{request.issue || "—"}</td>
                      <td className="p-3">
                        <select
  value={request.status || "Pending"}
  disabled={updatingId === request.id}
  onChange={(e) =>
    changeServiceStatus(request.id, e.target.value)
  }
  className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
>
  {serviceStatuses.map((status) => (
    <option key={status} value={status}>
      {status}
    </option>
  ))}
</select>
                      </td>
                      <td className="p-3">
                        {request.createdAt?.toDate
                          ? request.createdAt.toDate().toLocaleString("en-IN")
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
