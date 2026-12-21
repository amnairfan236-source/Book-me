import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <Link to="/" className="text-xl font-bold text-indigo-600">
        BookMe
      </Link>

      <div className="flex items-center gap-5 text-sm font-medium text-gray-700">
        <Link to="/services" className="hover:text-indigo-600">
          Services
        </Link>

        {user ? (
          <>
            <Link to="/dashboard" className="hover:text-indigo-600">
              Dashboard
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-indigo-600">
              Login
            </Link>
            <Link
              to="/register"
              className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}