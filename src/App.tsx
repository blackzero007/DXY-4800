import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Home from "@/pages/Home";
import Gallery from "@/pages/Gallery";
import MelodyDetail from "@/pages/MelodyDetail";

export default function App() {
  return (
    <Router>
      <div className="relative min-h-screen">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/gallery/:id" element={<MelodyDetail />} />
        </Routes>
      </div>
    </Router>
  );
}
