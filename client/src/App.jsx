import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Meeting from "./pages/Meeting";
import ScheduleMeeting from "./pages/ScheduleMeeting";

function Home() {
  const navigate = useNavigate();

  return (
    <div>
      <h1>Welcome to SmileMeet</h1>
      <p>Smart Video Conferencing Solution</p>

      <button onClick={() => navigate("/login")}>
        Login
      </button>

      <button onClick={() => navigate("/register")}>
        Register
      </button>

      <button onClick={() => navigate("/login")}>
        Join Meeting
      </button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={<Dashboard />} />

        <Route
          path="/meeting/:roomId"
          element={<Meeting />}
        />

        <Route
          path="/schedule"
          element={<ScheduleMeeting />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;