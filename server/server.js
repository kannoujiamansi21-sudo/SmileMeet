const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const http = require("http");
const { Server } = require("socket.io");

require("dotenv").config();

const User = require("./models/User");
const Meeting = require("./models/Meeting");
const authMiddleware = require("./middleware/authMiddleware");

// ===============================
// EXPRESS APP
// ===============================

const app = express();

const server = http.createServer(app);

// ===============================
// MIDDLEWARE
// ===============================

app.use(cors());

app.use(express.json());

// ===============================
// SOCKET.IO
// ===============================

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// ===============================
// SOCKET.IO CONNECTION
// ===============================

io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  // ===============================
  // JOIN MEETING ROOM
  // ===============================

  socket.on("join-room", (roomId) => {

    socket.join(roomId);

    console.log(
      "User joined room:",
      roomId
    );

    socket.to(roomId).emit(
      "user-joined",
      socket.id
    );

  });

  // ===============================
  // USER READY FOR WEBRTC
  // ===============================

  socket.on("user-ready", (roomId) => {

    console.log(
      "User ready in room:",
      roomId
    );

    socket.to(roomId).emit(
      "user-ready",
      socket.id
    );

  });

  // ===============================
  // WEBRTC OFFER
  // ===============================

  socket.on(
    "offer",
    ({ target, offer }) => {

      socket.to(target).emit(
        "offer",
        {
          sender: socket.id,
          offer: offer
        }
      );

    }
  );

  // ===============================
  // WEBRTC ANSWER
  // ===============================

  socket.on(
    "answer",
    ({ target, answer }) => {

      socket.to(target).emit(
        "answer",
        {
          sender: socket.id,
          answer: answer
        }
      );

    }
  );

  // ===============================
  // ICE CANDIDATE
  // ===============================

  socket.on(
    "ice-candidate",
    ({ target, candidate }) => {

      socket.to(target).emit(
        "ice-candidate",
        {
          sender: socket.id,
          candidate: candidate
        }
      );

    }
  );

  // ===============================
  // GENERAL WEBRTC SIGNAL
  // ===============================

  socket.on(
    "signal",
    ({ to, data }) => {

      io.to(to).emit(
        "signal",
        {
          from: socket.id,
          data: data
        }
      );

    }
  );

  // ===============================
  // CHAT
  // ===============================

  socket.on(
    "send-message",
    ({ roomId, message }) => {

      io.to(roomId).emit(
        "receive-message",
        {
          sender: socket.id,
          message: message
        }
      );

    }
  );

  // ===============================
  // DISCONNECT
  // ===============================

  socket.on("disconnect", () => {

    console.log(
      "User disconnected:",
      socket.id
    );

  });

});

// ===============================
// TEST ROUTE
// ===============================

app.get("/", (req, res) => {

  res.send(
    "SmileMeet Server is Running!"
  );

});

// ===============================
// REGISTER API
// ===============================

app.post(
  "/api/register",
  async (req, res) => {

    try {

      const {
        name,
        email,
        password
      } = req.body;

      // Check fields

      if (
        !name ||
        !email ||
        !password
      ) {

        return res.status(400).json({
          message:
            "Please fill all fields"
        });

      }

      // Check existing user

      const existingUser =
        await User.findOne({ email });

      if (existingUser) {

        return res.status(400).json({
          message:
            "User already exists"
        });

      }

      // Hash password

      const hashedPassword =
        await bcrypt.hash(
          password,
          10
        );

      // Create user

      const user = new User({

        name: name,

        email: email,

        password: hashedPassword

      });

      // Save user

      await user.save();

      res.status(201).json({

        message:
          "Registration successful"

      });

    }

    catch (error) {

      console.log(error);

      res.status(500).json({

        message:
          "Server error"

      });

    }

  }
);

// ===============================
// LOGIN API
// ===============================

app.post(
  "/api/login",
  async (req, res) => {

    try {

      const {
        email,
        password
      } = req.body;

      // Check fields

      if (
        !email ||
        !password
      ) {

        return res.status(400).json({

          message:
            "Please fill all fields"

        });

      }

      // Find user

      const user =
        await User.findOne({ email });

      if (!user) {

        return res.status(400).json({

          message:
            "User not found"

        });

      }

      // Compare password

      const isMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!isMatch) {

        return res.status(400).json({

          message:
            "Invalid password"

        });

      }

      // Create JWT

      const token =
        jwt.sign(

          {
            userId: user._id
          },

          process.env.JWT_SECRET,

          {
            expiresIn: "1d"
          }

        );

      // Login successful

      res.status(200).json({

        message:
          "Login successful",

        token: token,

        user: {

          id: user._id,

          name: user.name,

          email: user.email

        }

      });

    }

    catch (error) {

      console.log(error);

      res.status(500).json({

        message:
          "Server error"

      });

    }

  }
);

// ===============================
// SCHEDULE MEETING API
// ===============================

app.post(
  "/api/meetings",
  authMiddleware,
  async (req, res) => {

    try {

      const {
        title,
        date,
        time,
        roomId
      } = req.body;

      // Check fields

      if (
        !title ||
        !date ||
        !time ||
        !roomId
      ) {

        return res.status(400).json({

          message:
            "Please fill all fields"

        });

      }

      // Create meeting

      const meeting =
        new Meeting({

          title: title,

          date: date,

          time: time,

          roomId: roomId

        });

      // Save meeting

      await meeting.save();

      res.status(201).json({

        message:
          "Meeting scheduled successfully",

        meeting: meeting

      });

    }

    catch (error) {

      console.log(
        "Schedule meeting error:",
        error
      );

      res.status(500).json({

        message:
          "Failed to schedule meeting"

      });

    }

  }
);

// ===============================
// GET SCHEDULED MEETINGS API
// ===============================

app.get(
  "/api/meetings",
  authMiddleware,
  async (req, res) => {
    try {

      const meetings =
        await Meeting.find().sort({
          date: 1,
          time: 1
        });

      res.status(200).json(
        meetings
      );

    }

    catch (error) {

      console.log(
        "Get meetings error:",
        error
      );

      res.status(500).json({

        message:
          "Failed to get meetings"

      });

    }

  }
);

// ===============================
// DELETE SCHEDULED MEETING API
// ===============================

app.delete(
  "/api/meetings/:id",
  authMiddleware,
  async (req, res) => {

    try {

      const meeting =
        await Meeting.findByIdAndDelete(
          req.params.id
        );

      // Check if meeting exists

      if (!meeting) {

        return res.status(404).json({

          message:
            "Meeting not found"

        });

      }

      // Meeting deleted successfully

      res.status(200).json({

        message:
          "Meeting deleted successfully"

      });

    }

    catch (error) {

      console.log(
        "Delete meeting error:",
        error
      );

      res.status(500).json({

        message:
          "Failed to delete meeting"

      });

    }

  }
);

// ===============================
// START SERVER
// ===============================

mongoose
  .connect(process.env.MONGO_URI)

  .then(() => {

    console.log(
      "MongoDB Connected Successfully"
    );

    server.listen(
      process.env.PORT || 5000,
      () => {

        console.log(
          `Server running on http://localhost:${process.env.PORT || 5000}`
        );

      }
    );

  })

  .catch((error) => {

    console.log(
      "MongoDB Connection Failed"
    );

    console.log(
      error.message
    );

  });