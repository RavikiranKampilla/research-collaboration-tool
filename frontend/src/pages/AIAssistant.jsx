
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  User,
  Sparkles,
  Plus,
  LoaderCircle,
} from "lucide-react";
import { apiRequest } from "../services/api";

const suggestions = [
  "Explain machine learning in simple words",
  "Suggest research topics in artificial intelligence",
  "What is a literature review?",
  "Explain the research methodology process",
];

const AIAssistant = () => {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (e, selectedQuestion) => {
    e?.preventDefault();

    const text = (selectedQuestion || question).trim();

    if (!text || loading) return;

    const updatedMessages = [
      ...messages,
      { role: "user", text },
    ];

    setMessages(updatedMessages);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: updatedMessages,
        }),
      });

      setMessages([
        ...updatedMessages,
        { role: "model", text: data.reply },
      ]);
    } catch (err) {
      setError(err.message || "Unable to get an AI response.");
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setQuestion("");
    setError("");
  };

  return (
    <div className="page-content ai-page">
      <div className="page-heading ai-heading">
        <div>
          <h1>AI Research Assistant</h1>
          <p>Get help with research ideas, concepts and academic questions.</p>
        </div>

        <button className="secondary-button" onClick={startNewChat}>
          <Plus size={16} /> New Chat
        </button>
      </div>

      <div className="ai-chat-container">
        {messages.length === 0 ? (
          <div className="ai-welcome">
            <div className="ai-welcome-icon">
              <Sparkles size={29} />
            </div>

            <h2>How can I help with your research?</h2>
            <p>
              Ask questions, explore research topics or understand
              complex academic concepts.
            </p>

            <div className="ai-suggestions">
              {suggestions.map((item) => (
                <button
                  key={item}
                  onClick={() => sendMessage(null, item)}
                  disabled={loading}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="ai-messages">
            {messages.map((message, index) => (
              <div
                className={`ai-message ${
                  message.role === "user" ? "user-message" : "bot-message"
                }`}
                key={index}
              >
                <div className="ai-message-avatar">
                  {message.role === "user" ? (
                    <User size={17} />
                  ) : (
                    <Bot size={18} />
                  )}
                </div>

                <div className="ai-message-content">
                  <span>
                    {message.role === "user" ? "You" : "Research Assistant"}
                  </span>
                  <p>{message.text}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-message bot-message">
                <div className="ai-message-avatar">
                  <Bot size={18} />
                </div>
                <div className="ai-message-content">
                  <span>Research Assistant</span>
                  <p className="ai-thinking">
                    <LoaderCircle size={16} />
                    Thinking...
                  </p>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}

        {error && <div className="ai-error">{error}</div>}

        <form className="ai-input-area" onSubmit={sendMessage}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your research..."
            rows="1"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />

          <button type="submit" disabled={!question.trim() || loading}>
            <Send size={18} />
          </button>
        </form>

        <p className="ai-disclaimer">
          AI-generated answers may contain errors. Verify important research information.
        </p>
      </div>
    </div>
  );
};

export default AIAssistant;
