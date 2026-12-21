import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || null);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || "",
    businessName: user?.businessName || "",
    bio: user?.bio || "",
    upiId: user?.upiId || "",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      try {
        const meRes = await api.get("/auth/me");
        const currentUser = meRes.data?.user || meRes.data;
        setProfile(currentUser);
        setForm({
          name: currentUser?.name || "",
          businessName: currentUser?.businessName || "",
          bio: currentUser?.bio || "",
          upiId: currentUser?.upiId || "",
        });

        const token = localStorage.getItem("bookme_token");
        if (token && currentUser) {
          login(token, currentUser);
        }

        const [servicesRes, bookingsRes] = await Promise.allSettled([
          api.get("/services"),
          api.get("/bookings"),
        ]);

        if (servicesRes.status === "fulfilled") {
          const data = servicesRes.value.data;
          setServices(Array.isArray(data) ? data : data?.services || []);
        }
        if (bookingsRes.status === "fulfilled") {
          const data = bookingsRes.value.data;
          setBookings(Array.isArray(data) ? data : data?.bookings || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Dashboard data load nahi ho saka.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const publicBookingUrl = profile?.slug
    ? `${window.location.origin}/book/${profile.slug}`
    : "";

  const handleCopyLink = async () => {
    if (!publicBookingUrl) return;
    await navigator.clipboard.writeText(publicBookingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setError("");
    try {
      const res = await api.put("/auth/profile", form);
      const updatedUser = res.data?.user || res.data;
      setProfile(updatedUser);
      const token = localStorage.getItem("bookme_token");
      if (token) login(token, updatedUser);
      setSavedMsg("Profile update ho gaya.");
    } catch (err) {
      setError(err.response?.data?.message || "Profile save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-8 text-sm text-gray-500">
        Dashboard load ho raha hai...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {profile?.businessName || "BookMe Dashboard"}
          </h1>
          <p className="text-sm text-gray-500">
            {profile?.name} • {profile?.email}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/services"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            Manage Services
          </Link>
          {publicBookingUrl && (
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {copied ? "Copied!" : "Copy Booking Link"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Services</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{services.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Bookings</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{bookings.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 uppercase">Public Slug</p>
          <p className="text-sm font-semibold text-indigo-600 mt-2 truncate">
            {profile?.slug || "N/A"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleProfileSave}
          className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-gray-900">Business Profile</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">UPI / Payment ID</label>
            <input
              type="text"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-black disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Bookings</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-gray-500">Abhi koi booking nahi aayi.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="border border-gray-100 rounded-lg p-3 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-900">{b.customerName || b.name}</p>
                    <p className="text-gray-500">{b.date} • {b.time}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs bg-indigo-50 text-indigo-700">
                    {b.status || "pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}