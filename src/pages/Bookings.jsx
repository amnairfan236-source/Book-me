import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const FILTERS = ["all", "pending", "confirmed", "cancelled"];

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [rescheduleId, setRescheduleId] = useState("");
  const [rescheduleDraft, setRescheduleDraft] = useState({ date: "", time: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchBookings = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/bookings");
      const data = res.data;
      setBookings(Array.isArray(data) ? data : data?.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || "Bookings load nahi ho sakein.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    setUpdatingId(id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/bookings/${id}/cancel`);
      setBookings((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status: "cancelled" } : item))
      );
      setNotice("Booking cancel ho gayi.");
    } catch (err) {
      setError(err.response?.data?.message || "Booking cancel nahi ho saki.");
    } finally {
      setUpdatingId("");
    }
  };

  const openReschedule = (booking) => {
    setRescheduleId(booking._id);
    setRescheduleDraft({
      date: booking.date || "",
      time: booking.time || "",
    });
  };

  const handleReschedule = async (id) => {
    if (!rescheduleDraft.date || !rescheduleDraft.time) {
      setError("Reschedule ke liye date aur time dono zaroori hain.");
      return;
    }

    setUpdatingId(id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/bookings/${id}/reschedule`, {
        date: rescheduleDraft.date,
        time: rescheduleDraft.time,
      });
      setBookings((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, date: rescheduleDraft.date, time: rescheduleDraft.time }
            : item
        )
      );
      setRescheduleId("");
      setNotice("Booking reschedule ho gayi.");
    } catch (err) {
      setError(err.response?.data?.message || "Reschedule nahi ho saka.");
    } finally {
      setUpdatingId("");
    }
  };

  const filteredBookings = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter(
      (item) => (item.status || "pending").toLowerCase() === filter
    );
  }, [bookings, filter]);

  const badgeClass = (status) => {
    const normalized = (status || "pending").toLowerCase();
    if (normalized === "confirmed") return "bg-green-50 text-green-700 border-green-200";
    if (normalized === "cancelled") return "bg-red-50 text-red-700 border-red-200";
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-sm text-gray-500 mt-1">
            Customer appointments dekhein, reschedule karein, ya cancel karein.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border ${
                filter === tab
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-gray-500">Bookings load ho rahi hain...</p>
        ) : filteredBookings.length === 0 ? (
          <p className="text-sm text-gray-500">Is filter mein koi booking nahi hai.</p>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => {
              const status = (booking.status || "pending").toLowerCase();
              const isBusy = updatingId === booking._id;
              const isEditing = rescheduleId === booking._id;

              return (
                <div
                  key={booking._id}
                  className="border border-gray-200 rounded-lg p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-gray-900">
                          {booking.customerName || booking.name || "Customer"}
                        </h2>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full border capitalize ${badgeClass(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {booking.date} • {booking.time}
                        {booking.serviceTitle ? ` • ${booking.serviceTitle}` : ""}
                      </p>
                      <p className="text-xs text-gray-500">
                        {[booking.customerEmail, booking.customerPhone]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                      {booking.notes && (
                        <p className="text-xs text-gray-600 italic">Note: {booking.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy || status === "cancelled"}
                        onClick={() => openReschedule(booking)}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || status === "cancelled"}
                        onClick={() => handleCancel(booking._id)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                      <input
                        type="date"
                        value={rescheduleDraft.date}
                        onChange={(e) =>
                          setRescheduleDraft({ ...rescheduleDraft, date: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                      />
                      <input
                        type="time"
                        value={rescheduleDraft.time}
                        onChange={(e) =>
                          setRescheduleDraft({ ...rescheduleDraft, time: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReschedule(booking._id)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleId("")}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}