import { useEffect, useState } from "react";
import api from "../api/axios";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const defaultSlots = DAYS.map((day) => ({
  day,
  startTime: "09:00",
  endTime: "17:00",
  enabled: day !== "Saturday" && day !== "Sunday",
}));

export default function Availability() {
  const [slots, setSlots] = useState(defaultSlots);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const loadAvailability = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/availability");
        const existing = Array.isArray(res.data)
          ? res.data
          : res.data?.slots || res.data?.availability?.slots || [];

        if (existing.length > 0) {
          const merged = DAYS.map((day) => {
            const found = existing.find(
              (item) => item.day?.toLowerCase() === day.toLowerCase()
            );
            return found
              ? {
                  day,
                  startTime: found.startTime || "09:00",
                  endTime: found.endTime || "17:00",
                  enabled: found.enabled !== false,
                }
              : {
                  day,
                  startTime: "09:00",
                  endTime: "17:00",
                  enabled: false,
                };
          });
          setSlots(merged);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Availability load nahi ho saki.");
      } finally {
        setLoading(false);
      }
    };

    loadAvailability();
  }, []);

  const updateSlot = (day, field, value) => {
    setSlots((prev) =>
      prev.map((slot) => (slot.day === day ? { ...slot, [field]: value } : slot))
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await api.put("/availability", { slots });
      setNotice("Availability save ho gayi.");
    } catch (err) {
      setError(err.response?.data?.message || "Availability save nahi ho saki.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Availability</h1>
        <p className="text-sm text-gray-500 mt-1">
          Apne weekly working days aur timings set karein.
        </p>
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

      <form
        onSubmit={handleSave}
        className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3"
      >
        {loading ? (
          <p className="text-sm text-gray-500">Availability load ho rahi hai...</p>
        ) : (
          slots.map((slot) => (
            <div
              key={slot.day}
              className="flex flex-wrap items-center justify-between gap-4 border border-gray-200 rounded-lg p-3"
            >
              <label className="flex items-center gap-3 min-w-[140px] text-sm font-medium text-gray-900">
                <input
                  type="checkbox"
                  checked={slot.enabled}
                  onChange={(e) => updateSlot(slot.day, "enabled", e.target.checked)}
                  className="rounded border-gray-300"
                />
                {slot.day}
              </label>

              <div className="flex items-center gap-2 text-sm">
                <input
                  type="time"
                  disabled={!slot.enabled}
                  value={slot.startTime}
                  onChange={(e) => updateSlot(slot.day, "startTime", e.target.value)}
                  className="rounded-lg border border-gray-300 px-2.5 py-1.5 disabled:bg-gray-100"
                />
                <span className="text-gray-400">to</span>
                <input
                  type="time"
                  disabled={!slot.enabled}
                  value={slot.endTime}
                  onChange={(e) => updateSlot(slot.day, "endTime", e.target.value)}
                  className="rounded-lg border border-gray-300 px-2.5 py-1.5 disabled:bg-gray-100"
                />
              </div>
            </div>
          ))
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Availability"}
          </button>
        </div>
      </form>
    </div>
  );
}