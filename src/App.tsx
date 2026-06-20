import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Home from "@/pages/Home";
import Gallery from "@/pages/Gallery";
import Leaderboard from "@/pages/Leaderboard";
import MelodyDetail from "@/pages/MelodyDetail";
import MelodyEditor from "@/pages/MelodyEditor";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import UserProfile from "@/pages/UserProfile";
import Duet from "@/pages/Duet";
import Favorites from "@/pages/Favorites";
import { ToastProvider } from "@/components/Toast";
import { useAuthStore } from "@/store/authStore";

function AppRoutes() {
  const { getCurrentUser, isAuthenticated, token } = useAuthStore();

  useEffect(() => {
    if (token && !isAuthenticated) {
      getCurrentUser();
    }
  }, []);

  return (
    <div className="relative min-h-screen">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/duet" element={<Duet />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/gallery/:id" element={<MelodyDetail />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/editor" element={<MelodyEditor />} />
        <Route path="/editor/:id" element={<MelodyEditor />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/user/:name" element={<UserProfile />} />
        <Route path="/favorites" element={<Favorites />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Router>
        <AppRoutes />
      </Router>
    </ToastProvider>
  );
}
