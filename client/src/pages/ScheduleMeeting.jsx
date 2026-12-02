import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function ScheduleMeeting() {
  const navigate = useNavigate();

  // =========================
  // STATES
  // =========================

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  // =========================
  // GET LOGIN TOKEN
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
  // SCHEDULE MEETING
  // =========================

  const scheduleMeeting = async (event) => {
    event.preventDefault();

    // Check all fields
    if (!title || !date || !time) {
      alert("Please fill all the fields");
      return;
    }

    // Check login
    if (!token) {
      alert("Please login first");
      navigate("/login");
      return;
    }

    // Create unique meeting ID
    const roomId = Math.random()
      .toString(36)
      .substring(2, 8);

    try {
      const response = await fetch(
        "http://localhost:5000/api/meetings",
        {
          method: "POST",

          // =========================
          // SEND JWT TOKEN
          // =========================

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },

          // =========================
          // MEETING DATA
          // =========================

          body: JSON.stringify({
            title: title,
            date: date,
            time: time,
            roomId: roomId
          })
        }
      );

      const data = await response.json();

      // =========================
      // CHECK RESPONSE
      // =========================

      if (!response.ok) {
        alert(data.message);
        return;
      }

      // =========================
      // SUCCESS
      // =========================

      alert(
        `Meeting scheduled successfully!\n\nMeeting ID: ${roomId}`
      );

      navigate(`/meeting/${roomId}`);

    } catch (error) {
      console.log(
        "Schedule meeting error:",
        error
      );

      alert(
        "Could not connect to the server"
      );
    }
  };

  // =========================
  // PAGE
  // =========================

  return (
    <div
      style={{
        padding: "40px",
        textAlign: "center"
      }}
    >

      {/* =========================
          TITLE
      ========================= */}

      <h1>
        Schedule Meeting 📅
      </h1>


      {/* =========================
          FORM
      ========================= */}

      <form onSubmit={scheduleMeeting}>

        {/* MEETING TITLE */}

        <div
          style={{
            marginBottom: "15px"
          }}
        >
          <input
            type="text"
            placeholder="Meeting Title"
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
            style={{
              padding: "10px",
              width: "250px"
            }}
          />
        </div>


        {/* DATE */}

        <div
          style={{
            marginBottom: "15px"
          }}
        >
          <input
            type="date"
            value={date}
            onChange={(e) =>
              setDate(e.target.value)
            }
            style={{
              padding: "10px",
              width: "250px"
            }}
          />
        </div>


        {/* TIME */}

        <div
          style={{
            marginBottom: "15px"
          }}
        >
          <input
            type="time"
            value={time}
            onChange={(e) =>
              setTime(e.target.value)
            }
            style={{
              padding: "10px",
              width: "250px"
            }}
          />
        </div>


        {/* SCHEDULE BUTTON */}

        <button type="submit">
          Schedule Meeting
        </button>

      </form>


      <br />


      {/* =========================
          BACK TO DASHBOARD
      ========================= */}

      <button
        onClick={() =>
          navigate("/dashboard")
        }
      >
        Back to Dashboard
      </button>

    </div>
  );
}

export default ScheduleMeeting;