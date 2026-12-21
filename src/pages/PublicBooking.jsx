import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";

const DEFAULT_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];

function formatDateInput(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function PublicBooking() {
  const { slug } = useParams();

  const [business, setBusiness] = useState(null);
  const [services, setServices] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [date, setDate] = useState(() => formatDateInput());
  const [time, setTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const loadPublicBusiness = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/bookings/public/${slug}`);
        const data = res.data || {};

        const owner = data.business || data.owner || data.user || null;
        const serviceList = Array.isArray(data.services) ? data.services : [];
        const slotsList = Array.isArray(data.availability)
          ? data.availability
          : Array.isArray(data.availability?.slots)
            ? data.availability.slots
            : Array.isArray(data.slots)
              ? data.slots
              : [];

        setBusiness(owner);
        setServices(serviceList.filter((s) => s.active !== false));
        setAvailability(slotsList);

        if (serviceList.length > 0) {
          const firstActive = serviceList.find((s) => s.active !== false) || serviceList[0];
          setSelectedServiceId(firstActive._id);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Business booking page load nahi ho saka. Slug check karein."
        );
      } finally {
        setLoading(false);
      }
    };

    if (slug) loadPublicBusiness();
  }, [slug]);

  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const timeSlots = useMemo(() => {
    if (!date) return DEFAULT_SLOTS;
    const dayName = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "long",
    });
    const matchedDay = availability.find(
      (item) => item.day?.toLowerCase() === dayName.toLowerCase()
    );

    if (matchedDay && matchedDay.enabled === false) {
      return [];
    }
    if (matchedDay?.startTime && matchedDay?.endTime) {
      const [startH, startM] = matchedDay.startTime.split(":").map(Number);
      const [endH, endM] = matchedDay.endTime.split(":").map(Number);
      const startMinutes = startH * 60 + (startM || 0);
      const endMinutes = endH * 60 + (endM || 0);
      const generated = [];

      for (let m = startMinutes; m + 30 <= endMinutes; m += 30) {
        const hh = String(Math.floor(m / 60)).padStart(2, "0");
        const mm = String(m % 60).padStart(2, "0");
        generated.push(`${hh}:${mm}`);
      }
      return generated.length > 0 ? generated : DEFAULT_SLOTS;
    }

    return DEFAULT_SLOTS;
  }, [date, availability]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!selectedServiceId) {
      setError("Pehle koi service select karein.");
      return;
    }
    if (!date || !time) {
      setError("Date aur time slot dono select karein.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/bookings/public/checkout", {
        slug,
        serviceId: selectedServiceId,
        date,
        time,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        notes: notes.trim(),
      });

      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }

      setSuccessMsg(
        res.data?.message || "Appointment book ho gayi! Owner jald confirm karega."
      );
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setNotes("");
      setTime("");
    } catch (err) {
      setError(err.response?.data?.message || "Booking submit nahi ho saki.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-10 text-sm text-gray-500">
        Booking page load ho raha hai...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <p className="text-xs uppercase tracking-wide text-indigo-600 font-semibold">
          BookMe Public Link
        </p>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">
          {business?.businessName || slug}
        </h1>
        {business?.bio && <p className="text-sm text-gray-600 mt-2">{business.bio}</p>}
        {business?.upiId && (
          <p className="text-xs text-gray-500 mt-2">
            Payment / UPI ID: <span className="font-medium text-gray-800">{business.upiId}</span>
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">1. Service Select Karein</h2>
          {services.length === 0 ? (
            <p className="text-sm text-gray-500">Is business ki abhi koi active service nahi hai.</p>
          ) : (
            services.map((service) => {
              const active = service._id === selectedServiceId;
              return (
                <button
                  key={service._id}
                  type="button"
                  onClick={() => setSelectedServiceId(service._id)}
                  className={`w-full text-left rounded-lg border p-4 transition ${
                    active
                      ? "border-indigo-600 bg-indigo-50/60"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-gray-900">{service.title}</span>
                    <span className="text-sm font-semibold text-indigo-700">
                      PKR {service.price}
                    </span>
                  </div>
                  {service.description && (
                    <p className="text-xs text-gray-600 mt-1">{service.description}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">{service.duration} min</p>
                </button>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleBookSubmit}
          className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-gray-900">2. Date, Slot & Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              type="date"
              required
              min={formatDateInput()}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setTime("");
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Time Slot</label>
            {timeSlots.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Is din koi availability slot open nahi hai. Dusri date select karein.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTime(slot)}
                    className={`py-2 rounded-lg border text-xs font-medium ${
                      time === slot
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Customer ka naam"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="client@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="03xx-xxxxxxx"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Optional instructions"
            />
          </div>

          {selectedService && (
            <div className="rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-xs text-gray-700 flex items-center justify-between">
              <span>Selected: {selectedService.title}</span>
              <span className="font-semibold">PKR {selectedService.price}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || services.length === 0}
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Booking..." : "Confirm Booking"}
          </button>
        </form>
      </div>
    </div>
  );
}