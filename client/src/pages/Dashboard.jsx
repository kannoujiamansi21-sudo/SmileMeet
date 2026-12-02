import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  // =========================
  // STATES
  // =========================

  const [roomId, setRoomId] = useState("");
  const [meetings, setMeetings] = useState([]);

  // =========================
  // GET USER
  // =========================

  const user = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  // =========================
  // GET TOKEN
  // =========================

  const token = localStorage.getItem("token");

  // =========================
  // CHECK LOGIN
  // =========================

  useEffect(() => {
    if (!token) {
      navigate("/login");
    }
  }, [token, navigate]);

  // =========================
  // LOGOUT
  // =========================

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    alert("Logged out successfully");

    navigate("/login");
  };

  // =========================
  // START MEETING
  // =========================

  const startMeeting = () => {
    const newRoomId = Math.random()
      .toString(36)
      .substring(2, 8);

    navigate(`/meeting/${newRoomId}`);
  };

  // =========================
  // JOIN MEETING
  // =========================

  const joinMeeting = () => {
    if (!roomId.trim()) {
      alert("Please enter a Meeting ID");
      return;
    }

    navigate(`/meeting/${roomId.trim()}`);
  };

  // =========================
  // COPY MEETING LINK
  // =========================

  const copyMeetingLink = (meetingRoomId) => {
    const link =
      `${window.location.origin}/meeting/${meetingRoomId}`;

    navigator.clipboard
      .writeText(link)
      .then(() => {
        alert("Meeting link copied!");
      })
      .catch(() => {
        alert("Could not copy the meeting link");
      });
  };

  // =========================
  // DELETE MEETING
  // =========================

  const deleteMeeting = async (meetingId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this meeting?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/meetings/${meetingId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        alert("Meeting deleted successfully!");

        setMeetings((previousMeetings) =>
          previousMeetings.filter(
            (meeting) =>
              meeting._id !== meetingId
          )
        );
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.log(
        "Delete meeting error:",
        error
      );

      alert(
        "Could not connect to the server"
      );
    }
  };

  // =========================
  // GET SCHEDULED MEETINGS
  // =========================

  useEffect(() => {
    const getMeetings = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/meetings",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (response.ok) {
          setMeetings(data);
        } else {
          console.log(data.message);
        }
      } catch (error) {
        console.log(
          "Could not get meetings:",
          error
        );
      }
    };

    if (token) {
      getMeetings();
    }
  }, [token]);

  // =========================
  // DASHBOARD UI
  // =========================

  return (
    <div className="dashboard">

      {/* HEADER */}

      <header className="dashboard-header">

        <h1 className="logo">
          SmileMeet 🎥
        </h1>

        <button
          className="logout-button"
          onClick={logout}
        >
          Logout 🚪
        </button>

      </header>


      {/* WELCOME */}

      <section className="welcome-section">

        <h2>
          Welcome back,{" "}
          {user?.name || "User"} 👋
        </h2>

        <p>
          Ready to connect? Start a new
          meeting or join an existing one.
        </p>

      </section>


      {/* ACTION CARDS */}

      <section className="action-container">

        {/* START MEETING */}

        <div className="action-card">

          <h3>
            🎥 Start a Meeting
          </h3>

          <p>
            Create a new meeting room
            instantly and invite others.
          </p>

          <button
            className="primary-button"
            onClick={startMeeting}
          >
            Start Meeting
          </button>

        </div>


        {/* JOIN MEETING */}

        <div className="action-card">

          <h3>
            🔗 Join a Meeting
          </h3>

          <p>
            Enter a meeting ID to join
            an existing room.
          </p>

          <div className="join-input-container">

            <input
              className="meeting-input"
              type="text"
              placeholder="Meeting ID"
              value={roomId}
              onChange={(e) =>
                setRoomId(e.target.value)
              }
            />

            <button
              className="primary-button"
              onClick={joinMeeting}
            >
              Join
            </button>

          </div>

        </div>


        {/* SCHEDULE */}

        <div className="action-card">

          <h3>
            📅 Schedule a Meeting
          </h3>

          <p>
            Plan a meeting for a specific
            date and time.
          </p>

          <button
            className="secondary-button"
            onClick={() =>
              navigate("/schedule")
            }
          >
            Schedule Meeting
          </button>

        </div>

      </section>


      {/* SCHEDULED MEETINGS */}

      <section className="meetings-section">

        <h2>
          My Scheduled Meetings 📅
        </h2>

        {meetings.length === 0 ? (

          <div className="no-meetings">

            <p>
              You don't have any scheduled
              meetings yet.
            </p>

          </div>

        ) : (

          <div className="meetings-grid">

            {meetings.map((meeting) => (

              <div
                className="meeting-card"
                key={meeting._id}
              >

                <h3>
                  {meeting.title}
                </h3>

                <p className="meeting-info">
                  📅 <strong>Date:</strong>{" "}
                  {meeting.date}
                </p>

                <p className="meeting-info">
                  ⏰ <strong>Time:</strong>{" "}
                  {meeting.time}
                </p>

                <p className="meeting-info">
                  🔗 <strong>Meeting ID:</strong>{" "}
                  {meeting.roomId}
                </p>

                <div className="meeting-buttons">

                  <button
                    className="join-button"
                    onClick={() =>
                      navigate(
                        `/meeting/${meeting.roomId}`
                      )
                    }
                  >
                    Join
                  </button>

                  <button
                    className="copy-button"
                    onClick={() =>
                      copyMeetingLink(
                        meeting.roomId
                      )
                    }
                  >
                    Copy Link 🔗
                  </button>

                  <button
                    className="delete-button"
                    onClick={() =>
                      deleteMeeting(
                        meeting._id
                      )
                    }
                  >
                    Delete 🗑️
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

    </div>
  );
}

export default Dashboard;