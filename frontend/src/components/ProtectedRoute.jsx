import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BrandLoader } from "./ui";

// Wraps either explicit children or, as a layout route, the nested routes (<Outlet />).
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader fullscreen label="Checking your session" />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children ?? <Outlet />;
}

export default ProtectedRoute;
