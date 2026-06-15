import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./Home.jsx";

import Login from "./pages/login.jsx";
import Register from "./pages/register.jsx";

import Dashboard from "./pages/dashboard.jsx";
import NewCalculation from "./pages/newCalculation.jsx";
import History from "./pages/history.jsx";
import Reports from "./pages/reports.jsx";
import Recommendations from "./pages/recommendations.jsx";
import Profile from "./pages/profile.jsx";
import Administration from "./pages/administration.jsx";
import Delestage from "./pages/delestage.jsx";
import Assistant from "./pages/assistant.jsx";

function getUser() {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user;
  } catch {
    return null;
  }
}

function PrivateRoute({ children }) {
  const token = localStorage.getItem("token");
  const user = getUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AdminRoute({ children }) {
  const token = localStorage.getItem("token");
  const user = getUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const token = localStorage.getItem("token");
  const user = getUser();

  if (token && user) {
    if (user.role === "admin") {
      return <Navigate to="/administration" replace />;
    }

    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/new-calculation"
        element={
          <PrivateRoute>
            <NewCalculation />
          </PrivateRoute>
        }
      />

      <Route
        path="/history"
        element={
          <PrivateRoute>
            <History />
          </PrivateRoute>
        }
      />

      <Route
        path="/reports"
        element={
          <PrivateRoute>
            <Reports />
          </PrivateRoute>
        }
      />

      <Route
        path="/recommendations"
        element={
          <PrivateRoute>
            <Recommendations />
          </PrivateRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        }
      />

      <Route
        path="/delestage"
        element={
          <PrivateRoute>
            <Delestage />
          </PrivateRoute>
        }
      />

      <Route
        path="/assistant"
        element={
          <PrivateRoute>
            <Assistant />
          </PrivateRoute>
        }
      />

      <Route
        path="/administration"
        element={
          <AdminRoute>
            <Administration />
          </AdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;