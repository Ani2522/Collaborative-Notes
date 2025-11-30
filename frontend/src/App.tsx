import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import EditorPage from "./pages/Editor";
import CanvasNote from "./pages/CanvasNote";
import Login from "./pages/Login";
import Navbar from "./components/Navbar";
import { useAppSelector } from "./store/hooks";

export default function App() {
  const token = useAppSelector((s) => s.auth.token);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto py-6">
        <Routes>
          <Route path="/" element={token ? <Home /> : <Navigate to="/login" replace />} />
          <Route path="/notes/:id" element={token ? <EditorPage /> : <Navigate to="/login" replace />} />
          <Route path="/canvas/:id" element={token ? <CanvasNote /> : <Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    </div>
  );
}
