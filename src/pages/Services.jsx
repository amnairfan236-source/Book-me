import { useEffect, useState } from "react";
import api from "../api/axios";

const emptyForm = {
  title: "",
  description: "",
  duration: 30,
  price: 0,
  active: true,
};

export default function Services() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchServices = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/services");
      const data = res.data;
      setServices(Array.isArray(data) ? data : data?.services || []);
    } catch (err) {
      setError(err.response?.data?.message || "Services load nahi ho sakein.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      duration: Number(form.duration) || 30,
      price: Number(form.price) || 0,
      active: Boolean(form.active),
    };

    try {
      await api.post("/services", payload);
      setNotice("Nayi service add ho gayi.");
      setForm(emptyForm);
      await fetchServices();
    } catch (err) {
      setError(err.response?.data?.message || "Service save nahi ho saki.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/services/${id}/toggle`);
      const updated = res.data?.service || res.data;
      setServices((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, active: updated?.active !== undefined ? updated.active : !item.active }
            : item
        )
      );
      setNotice("Service status update ho gaya.");
    } catch (err) {
      setError(err.response?.data?.message || "Status update nahi ho saka.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await api.delete(`/services/${id}`);
      setNotice("Service delete ho gayi.");
      setServices((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Service delete nahi ho saki.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Services</h1>
        <p className="text-sm text-gray-500 mt-1">
          Apni booking services add karein, active/inactive toggle karein, ya delete karein.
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4 lg:col-span-1"
        >
          <h2 className="text-lg font-semibold text-gray-900">Add New Service</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Consultation / Session"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Short service details"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={5}
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
              <input
                type="number"
                min={0}
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="rounded border-gray-300"
            />
            Active for bookings
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Add Service"}
          </button>
        </form>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Services</h2>

          {loading ? (
            <p className="text-sm text-gray-500">Services load ho rahi hain...</p>
          ) : services.length === 0 ? (
            <p className="text-sm text-gray-500">
              Abhi koi service add nahi hui. Left form se pehli service add karein.
            </p>
          ) : (
            <div className="space-y-3">
              {services.map((service) => {
                const isActive = service.active !== false;
                const isBusy = busyId === service._id;

                return (
                  <div
                    key={service._id}
                    className="border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{service.title}</h3>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            isActive
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      {service.description && (
                        <p className="text-sm text-gray-500 mt-0.5">{service.description}</p>
                      )}
                      <p className="text-xs text-gray-600 mt-1">
                        {service.duration} min • PKR {service.price}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggle(service._id)}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(service._id)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}