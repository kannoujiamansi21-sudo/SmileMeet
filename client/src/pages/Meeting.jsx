import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useParams, useNavigate } from "react-router-dom";
import "./Meeting.css";

function Meeting() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const remoteUserRef = useRef(null);

  const [stream, setStream] = useState(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const [userName, setUserName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [joined, setJoined] = useState(false);

  const [copied, setCopied] = useState(false);

  // Server address automatically uses current device IP
  const serverUrl = `http://${window.location.hostname}:5000`;

  // ===============================
  // JOIN MEETING
  // ===============================

  const joinMeeting = () => {
    if (!nameInput.trim()) {
      alert("Please enter your name");
      return;
    }

    setUserName(nameInput.trim());
    setJoined(true);
  };

  // ===============================
  // SOCKET CONNECTION
  // ===============================

  useEffect(() => {
    if (!joined) return;

    const socket = io(serverUrl);

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);

      socket.emit("join-room", roomId);
    });

    // Someone joined
    socket.on("user-joined", (userId) => {
      console.log("User joined:", userId);

      remoteUserRef.current = userId;

      if (stream) {
        createOffer(userId);
      }
    });

    // Someone is ready
    socket.on("user-ready", (userId) => {
      console.log("User ready:", userId);

      remoteUserRef.current = userId;

      if (stream) {
        createOffer(userId);
      }
    });

    // Receive offer
    socket.on("offer", async ({ sender, offer }) => {
      console.log("Offer received");

      remoteUserRef.current = sender;

      const peer = createPeerConnection(sender);

      await peer.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      const answer = await peer.createAnswer();

      await peer.setLocalDescription(answer);

      socket.emit("answer", {
        target: sender,
        answer: answer
      });
    });

    // Receive answer
    socket.on("answer", async ({ sender, answer }) => {
      console.log("Answer received");

      if (peerRef.current) {
        await peerRef.current.setRemoteDescription(
          new RTCSessionDescription(answer)
        );
      }
    });

    // Receive ICE candidate
    socket.on(
      "ice-candidate",
      async ({ sender, candidate }) => {
        console.log("ICE candidate received");

        if (peerRef.current && candidate) {
          try {
            await peerRef.current.addIceCandidate(
              new RTCIceCandidate(candidate)
            );
          } catch (error) {
            console.log("ICE candidate error:", error);
          }
        }
      }
    );

    // ===============================
    // CHAT
    // ===============================

    socket.on(
      "receive-message",
      ({ sender, message }) => {
        setMessages((previousMessages) => [
          ...previousMessages,
          {
            sender: sender,
            message: message
          }
        ]);
      }
    );

    // Cleanup
    return () => {
      socket.disconnect();

      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }
    };
  }, [roomId, joined, stream]);

  // ===============================
  // CREATE PEER CONNECTION
  // ===============================

  const createPeerConnection = (userId) => {
    if (peerRef.current) {
      return peerRef.current;
    }

    const peer = new RTCPeerConnection({
      iceServers: [
        {
          urls: "stun:stun.l.google.com:19302"
        }
      ]
    });

    peerRef.current = peer;

    // Add local tracks
    if (stream) {
      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });
    }

    // Receive remote video/audio
    peer.ontrack = (event) => {
      console.log("Remote stream received");

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject =
          event.streams[0];
      }
    };

    // Send ICE candidates
    peer.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("ice-candidate", {
          target: userId,
          candidate: event.candidate
        });
      }
    };

    peer.onconnectionstatechange = () => {
      console.log(
        "Connection state:",
        peer.connectionState
      );
    };

    return peer;
  };

  // ===============================
  // CREATE OFFER
  // ===============================

  const createOffer = async (userId) => {
    try {
      const peer = createPeerConnection(userId);

      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);

      socketRef.current.emit("offer", {
        target: userId,
        offer: offer
      });

      console.log("Offer sent");
    } catch (error) {
      console.log("Offer error:", error);
    }
  };

  // ===============================
  // START CAMERA
  // ===============================

  const startCamera = async () => {
    try {
      const mediaStream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });

      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      setCameraOn(true);
      setMicOn(true);

      // Tell other participant
      if (socketRef.current) {
        socketRef.current.emit(
          "user-ready",
          roomId
        );
      }

      console.log("Camera started");
    } catch (error) {
      console.log(
        "Camera/microphone error:",
        error
      );

      alert(
        "Please allow camera and microphone access."
      );
    }
  };

  // ===============================
  // CAMERA TOGGLE
  // ===============================

  const toggleCamera = () => {
    if (!stream) return;

    const videoTrack =
      stream.getVideoTracks()[0];

    if (videoTrack) {
      videoTrack.enabled =
        !videoTrack.enabled;

      setCameraOn(videoTrack.enabled);
    }
  };

  // ===============================
  // MICROPHONE TOGGLE
  // ===============================

  const toggleMic = () => {
    if (!stream) return;

    const audioTrack =
      stream.getAudioTracks()[0];

    if (audioTrack) {
      audioTrack.enabled =
        !audioTrack.enabled;

      setMicOn(audioTrack.enabled);
    }
  };

  // ===============================
  // COPY MEETING LINK
  // ===============================

  const copyMeetingLink = async () => {
    const link =
      `${window.location.origin}/meeting/${roomId}`;

    try {
      await navigator.clipboard.writeText(link);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.log("Copy error:", error);
      alert("Could not copy meeting link");
    }
  };

  // ===============================
  // SEND MESSAGE
  // ===============================

  const sendMessage = () => {
    if (!message.trim()) {
      return;
    }

    if (!socketRef.current) {
      return;
    }

    socketRef.current.emit(
      "send-message",
      {
        roomId: roomId,
        message: message
      }
    );

    setMessages((previousMessages) => [
      ...previousMessages,
      {
        sender: socketRef.current.id,
        message: message
      }
    ]);

    setMessage("");
  };

  // ===============================
  // ENTER KEY
  // ===============================

  const handleKeyPress = (event) => {
    if (event.key === "Enter") {
      sendMessage();
    }
  };

  // ===============================
  // LEAVE MEETING
  // ===============================

  const leaveMeeting = () => {
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
    }

    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    navigate("/dashboard");
  };

  // ===============================
  // JOIN SCREEN
  // ===============================

  if (!joined) {
    return (
      <div className="join-page">
        <div className="join-card">

          <div className="join-logo">
            🎥
          </div>

          <h1>SmileMeet</h1>

          <p className="join-subtitle">
            Join your meeting
          </p>

          <div className="meeting-id-box">
            <span>Meeting ID</span>
            <strong>{roomId}</strong>
          </div>

          <label>
            Your Name
          </label>

          <input
            type="text"
            placeholder="Enter your name"
            value={nameInput}
            onChange={(e) =>
              setNameInput(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                joinMeeting();
              }
            }}
          />

          <button
            className="join-meeting-button"
            onClick={joinMeeting}
          >
            Join Meeting
          </button>

          <button
            className="back-button"
            onClick={() =>
              navigate("/dashboard")
            }
          >
            ← Back to Dashboard
          </button>

        </div>
      </div>
    );
  }

  // ===============================
  // MEETING UI
  // ===============================

  return (
    <div className="meeting-page">

      {/* HEADER */}

      <header className="meeting-header">

        <div className="meeting-brand">
          <div className="brand-icon">
            🎥
          </div>

          <div>
            <h1>SmileMeet</h1>
            <span>Video Conference</span>
          </div>
        </div>

        <div className="meeting-info">

          <div className="meeting-room">
            <span>Meeting ID</span>
            <strong>{roomId}</strong>
          </div>

          <button
            className="copy-link-button"
            onClick={copyMeetingLink}
          >
            {copied
              ? "✓ Copied"
              : "🔗 Copy Link"}
          </button>

        </div>

      </header>

      {/* MAIN AREA */}

      <main className="meeting-main">

        {/* VIDEO AREA */}

        <section className="video-section">

          <div className="video-grid">

            {/* REMOTE VIDEO */}

            <div className="video-card">

              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
              />

              <div className="video-overlay">

                <div className="participant-name">
                  👤 Participant
                </div>

                <div className="connection-status">
                  ● Connected
                </div>

              </div>

            </div>

            {/* MY VIDEO */}

            <div className="video-card my-video">

              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
              />

              {!cameraOn && (
                <div className="camera-off">

                  <div className="avatar">
                    {userName
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <p>
                    Camera is off
                  </p>

                </div>
              )}

              <div className="video-overlay">

                <div className="participant-name">
                  👤 {userName} (You)
                </div>

                <div className="connection-status">
                  ● You
                </div>

              </div>

            </div>

          </div>

          {/* CONTROLS */}

          <div className="controls">

            <button
              className={`control-button ${
                micOn ? "" : "control-off"
              }`}
              onClick={
                stream
                  ? toggleMic
                  : startCamera
              }
            >
              <span className="control-icon">
                {micOn ? "🎤" : "🔇"}
              </span>

              <span>
                {micOn ? "Mute" : "Unmute"}
              </span>
            </button>

            <button
              className={`control-button ${
                cameraOn ? "" : "control-off"
              }`}
              onClick={
                cameraOn
                  ? toggleCamera
                  : startCamera
              }
            >
              <span className="control-icon">
                {cameraOn ? "📹" : "📷"}
              </span>

              <span>
                {cameraOn
                  ? "Camera Off"
                  : "Camera On"}
              </span>
            </button>

            <button
              className="control-button"
              onClick={copyMeetingLink}
            >
              <span className="control-icon">
                🔗
              </span>

              <span>
                Share
              </span>
            </button>

            <button
              className="leave-button"
              onClick={leaveMeeting}
            >
              <span className="control-icon">
                📞
              </span>

              <span>
                Leave
              </span>
            </button>

          </div>

        </section>

        {/* CHAT */}

        <aside className="chat-section">

          <div className="chat-header">

            <div>
              <h2>💬 Meeting Chat</h2>

              <span>
                Messages in this meeting
              </span>
            </div>

            <div className="online-dot">
              ●
            </div>

          </div>

          <div className="chat-messages">

            {messages.length === 0 ? (

              <div className="empty-chat">

                <div className="empty-chat-icon">
                  💬
                </div>

                <h3>No messages yet</h3>

                <p>
                  Start a conversation with
                  your participant.
                </p>

              </div>

            ) : (

              messages.map((msg, index) => {

                const isMe =
                  msg.sender ===
                  socketRef.current?.id;

                return (
                  <div
                    key={index}
                    className={`message-row ${
                      isMe
                        ? "my-message"
                        : "other-message"
                    }`}
                  >

                    <div className="message-bubble">

                      <span className="message-sender">
                        {isMe
                          ? userName
                          : "Participant"}
                      </span>

                      <p>
                        {msg.message}
                      </p>

                    </div>

                  </div>
                );
              })

            )}

          </div>

          <div className="chat-input-area">

            <input
              type="text"
              placeholder="Type a message..."
              value={message}
              onChange={(e) =>
                setMessage(e.target.value)
              }
              onKeyDown={handleKeyPress}
            />

            <button
              onClick={sendMessage}
              disabled={!message.trim()}
            >
              ➤
            </button>

          </div>

        </aside>

      </main>

      {/* FOOTER */}

      <footer className="meeting-footer">

        <span>
          🔒 Secure peer-to-peer meeting
        </span>

        <span>
          Welcome, {userName}
        </span>

      </footer>

    </div>
  );
}

export default Meeting;