import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  // =========================
  // LOGIN
  // =========================

  const handleLogin = async () => {

    try {

      const response = await fetch(
        "http://localhost:5000/api/login",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email: email,
            password: password
          })
        }
      );

      const data = await response.json();

      // =========================
      // LOGIN SUCCESS
      // =========================

      if (response.ok) {

        // Save JWT token
        localStorage.setItem(
          "token",
          data.token
        );

        // Save user information
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

        alert("Login successful");

        navigate("/dashboard");

      } else {

        alert(data.message);

      }

    } catch (error) {

      alert("Something went wrong");

      console.log(error);

    }
  };

  // =========================
  // LOGIN PAGE
  // =========================

  return (
    <div>

      <h1>
        SmileMeet Login
      </h1>

      <input
        type="email"
        placeholder="Enter your email"
        value={email}
        onChange={(e) =>
          setEmail(e.target.value)
        }
      />

      <br />
      <br />

      <input
        type="password"
        placeholder="Enter your password"
        value={password}
        onChange={(e) =>
          setPassword(e.target.value)
        }
      />

      <br />
      <br />

      <button
        onClick={handleLogin}
      >
        Login
      </button>

    </div>
  );
}

export default Login;