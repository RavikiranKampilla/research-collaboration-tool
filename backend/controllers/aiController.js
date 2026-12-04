
const chatWithAI = async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a message.",
      });
    }

    const conversation = messages
      .slice(-12)
      .filter(
        (message) =>
          ["user", "model"].includes(message.role) &&
          typeof message.text === "string" &&
          message.text.trim()
      )
      .map((message) => ({
        role: message.role,
        parts: [{ text: message.text.trim() }],
      }));

    if (
      conversation.length === 0 ||
      conversation[conversation.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        success: false,
        message: "Your latest message must be from the user.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured.",
      });
    }

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite", 
      contents: conversation,
      config: {
        systemInstruction:
          "You are an AI research assistant. Help researchers understand research topics, explain concepts, summarize information, suggest research directions, and answer academic questions. Give clear, accurate and structured answers. Do not invent research papers, citations or facts.",
      },
    });

    res.status(200).json({
      success: true,
      reply: response.text,
    });
  } catch (error) {
    console.error("AI Assistant Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate a response. Please try again.",
    });
  }
};

module.exports = { chatWithAI };
