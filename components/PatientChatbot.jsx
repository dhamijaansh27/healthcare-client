import { useEffect, useRef, useState } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import "./PatientChatbot.css";

const API_URL = import.meta.env.VITE_API_URL;

function getFirstName(fullName) {
  if (typeof fullName !== "string" || !fullName.trim()) {
    return "there";
  }
  return fullName.trim().split(/\s+/)[0];
}

function cleanTextForSpeech(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^#+\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\n+/g, ". ")
    .trim();
}

function pickPreferredVoice(voices) {
  return (
    voices.find((v) => v.name.toLowerCase().includes("heera")) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith("en-in")) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith("en")) ||
    voices[0] ||
    null
  );
}

const QUICK_PROMPTS = [
  "Book an appointment",
  "What are my upcoming appointments?",
  "Show my prescriptions",
  "Which doctors are available?",
  "Show hospitals and emergency beds",
  "Show my profile details"
];

function PatientChatbot({
  patient,
  messages,
  setMessages,
  mode = "panel",
  onClose,
  onAppointmentBooked
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [reportImage, setReportImage] = useState("");
  const [reportFileName, setReportFileName] = useState("");
  const [attachmentError, setAttachmentError] = useState("");

  const recognitionRef = useRef(null);
  const sendMessageRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const firstName = getFirstName(patient?.name);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const handleReportChange = (e) => {
    const file = e.target.files?.[0];
    setAttachmentError("");

    if (!file) {
      setReportImage("");
      setReportFileName("");
      return;
    }

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {
      setAttachmentError("Please attach a valid image (PNG, JPG, WEBP, or GIF).");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setAttachmentError("Report image must be 2 MB or smaller.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setReportImage(typeof reader.result === "string" ? reader.result : "");
      setReportFileName(file.name);
    };
    reader.onerror = () => {
      setAttachmentError("Failed to read the selected report image.");
    };
    reader.readAsDataURL(file);
  };

  const clearAttachment = () => {
    setReportImage("");
    setReportFileName("");
    setAttachmentError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const speakText = (text, index) => {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported in this browser.");
      return;
    }

    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();

    const cleanText = cleanTextForSpeech(text);
    if (!cleanText) return;

    const speech = new SpeechSynthesisUtterance(cleanText);
    const preferredVoice = pickPreferredVoice(window.speechSynthesis.getVoices());

    if (preferredVoice) {
      speech.voice = preferredVoice;
      speech.lang = preferredVoice.lang || "en-US";
    } else {
      speech.lang = "en-US";
    }

    speech.rate = 1.0;
    speech.pitch = 1.0;

    setSpeakingIndex(index);
    speech.onend = () => setSpeakingIndex(null);
    speech.onerror = () => setSpeakingIndex(null);

    window.speechSynthesis.speak(speech);
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setListening(false);
        sendMessageRef.current?.(transcript);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
    }

    try {
      setListening(true);
      recognitionRef.current.start();
    } catch (error) {
      console.error("Failed to start speech recognition:", error);
      setListening(false);
    }
  };

  const sendMessage = async (overrideText) => {
    const rawText = typeof overrideText === "string" ? overrideText : input;
    const userMessage = rawText.trim();
    if (!userMessage || loading) return;

    const priorHistory = messages;

    setMessages((prev) => [...prev, { sender: "user", text: userMessage }]);
    setInput("");
    setAttachmentError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_URL}/api/chatbot/chat`,
        {
          message: userMessage,
          history: priorHistory,
          reportImage
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const botReply =
        response.data?.reply ||
        `Hi ${firstName}, sorry I couldn't generate a response. Please try again.`;

      const bookedAppointment = response.data?.bookedAppointment || null;

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: botReply,
          bookedAppointment
        }
      ]);

      if (response.data?.appointmentBooked) {
        clearAttachment();
        if (typeof onAppointmentBooked === "function") {
          onAppointmentBooked(bookedAppointment);
        }
      }
    } catch (error) {
      console.error("PATIENT CHATBOT ERROR:", error);
      const status = error.response?.status;
      const serverMessage =
        status === 401
          ? `Hi ${firstName}, your session has expired. Please log in again to continue.`
          : error.response?.data?.message ||
            `Hi ${firstName}, sorry something went wrong. Please try again.`;

      setMessages((prev) => [...prev, { sender: "bot", text: serverMessage }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const containerClass =
    mode === "widget"
      ? "patient-chatbot-card patient-chatbot-widget"
      : "patient-chatbot-card patient-chatbot-panel shadow";

  return (
    <div className={containerClass}>
      <div className="patient-chatbot-header">
        <div className="d-flex align-items-center gap-2">
          <div className="patient-chatbot-avatar">
            <i className="bi bi-robot" />
          </div>
          <div>
            <h6 className="mb-0 fw-semibold">HealthCare+ AI Agent</h6>
            <small className="opacity-75">
              Hi {firstName} • Records &amp; Appointment Booking
            </small>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={() => {
                window.speechSynthesis?.cancel();
                setSpeakingIndex(null);
                setMessages([]);
                clearAttachment();
              }}
              title="Clear conversation"
            >
              Clear
            </button>
          )}
          {mode === "widget" && onClose && (
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Close chat"
              onClick={onClose}
            />
          )}
        </div>
      </div>

      <div className="patient-chatbot-messages">
        {messages.length === 0 && (
          <div className="patient-chatbot-welcome">
            <h5 className="fw-semibold text-dark mb-2">
              Hi {firstName}! 👋
            </h5>
            <p className="mb-2 small">
              I&apos;m your personal HealthCare+ assistant. I can check your
              profile, appointments, prescriptions, doctors, hospitals, or{" "}
              <strong>book a new appointment step by step</strong>.
            </p>
            <div className="patient-chatbot-suggestions">
              {QUICK_PROMPTS.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  className="patient-chatbot-chip"
                  onClick={() => sendMessage(promptText)}
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`patient-chatbot-bubble ${
              msg.sender === "user" ? "user" : "bot"
            }`}
          >
            {msg.sender === "bot" ? (
              <>
                {msg.bookedAppointment && (
                  <div className="mb-2">
                    <span className="badge bg-success">
                      <i className="bi bi-calendar-check me-1" />
                      Appointment Booked ({msg.bookedAppointment.status})
                    </span>
                  </div>
                )}
                <ReactMarkdown>{msg.text}</ReactMarkdown>
                <button
                  type="button"
                  className="patient-chatbot-speak-btn"
                  onClick={() => speakText(msg.text, index)}
                  title={speakingIndex === index ? "Stop speaking" : "Listen"}
                  aria-label={speakingIndex === index ? "Stop speaking" : "Listen"}
                >
                  <i
                    className={
                      speakingIndex === index
                        ? "bi bi-volume-mute-fill"
                        : "bi bi-volume-up-fill"
                    }
                  />
                </button>
              </>
            ) : (
              msg.text
            )}
          </div>
        ))}

        {loading && (
          <div className="patient-chatbot-bubble bot text-muted">
            <span
              className="spinner-border spinner-border-sm me-2"
              role="status"
              aria-hidden="true"
            />
            Working on your request...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {(reportFileName || attachmentError) && (
        <div className="patient-chatbot-attachment-bar">
          {attachmentError ? (
            <span className="text-danger small">{attachmentError}</span>
          ) : (
            <div className="d-flex align-items-center justify-content-between w-100">
              <span className="small text-primary text-truncate">
                <i className="bi bi-image me-1" />
                Report attached: {reportFileName}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-link text-danger p-0 ms-2"
                onClick={clearAttachment}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      )}

      <div className="patient-chatbot-input-row">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          className="d-none"
          onChange={handleReportChange}
        />

        <button
          type="button"
          className={`btn btn-outline-secondary ${
            reportImage ? "border-primary text-primary" : ""
          }`}
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          title="Attach optional medical report image (Max 2 MB)"
          aria-label="Attach medical report image"
        >
          <i className="bi bi-paperclip" />
        </button>

        <input
          type="text"
          className="form-control"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask or book an appointment, ${firstName}...`}
          disabled={loading}
        />

        <button
          type="button"
          className={`btn btn-outline-secondary patient-chatbot-mic-btn ${
            listening ? "listening" : ""
          }`}
          onClick={startListening}
          disabled={loading}
          title={listening ? "Stop listening" : "Voice input"}
          aria-label={listening ? "Stop listening" : "Voice input"}
        >
          <i className={listening ? "bi bi-mic-mute-fill" : "bi bi-mic-fill"} />
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          title="Send message"
          aria-label="Send message"
        >
          <i className="bi bi-send-fill" />
        </button>
      </div>

      <div className="patient-chatbot-disclaimer">
        Provides information from your HealthCare+ records, appointment booking,
        &amp; general health guidance. Not a substitute for professional medical
        advice.
      </div>
    </div>
  );
}

export default PatientChatbot;
