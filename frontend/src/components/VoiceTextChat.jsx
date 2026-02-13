import React, { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Send, Sparkles, Mic, Volume2, Download } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

const createId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;

const SUGGESTIONS = {
  ne: [
    "नेपालमा मानक राहदानी शुल्क कति छ?",
    "नयाँ राहदानीका लागि मलाई कुन कागजातहरू चाहिन्छ?",
    "म कसरी दूतावासबाट मेरो राहदानी नवीकरण गर्न सक्छु?",
    "66 पृष्ठको राहदानी कति समय लाग्छ?",
  ],
  en: [
    "What are the passport fees in Nepal?",
    "How do I renew my passport?",
    "Which documents do I need for a new passport?",
    "How fast is the urgent passport?",
  ],
};

const CITIZEN_CHARTER = [
  "राहदानी, नागरिकता र प्यान सेवाहरूको लागि चरण-दर-चरण निर्देशन।",
  "DAO, विभाग र दूतावासहरूमा उपलब्ध सेवा समयरेखाहरू।",
  "आवश्यक कागजात र शुल्कहरूको आधिकारिक सूची।",
];

const NOTICE_BOARD = [
  { title: "अत्यावश्यक राहदानी आवेदन बारे सूचना।", date: "२०७८-११-१५" },
  { title: "अनलाइन फारम QR प्रमाणीकरणको साथ अद्यावधिक गरियो।", date: "२०७८-११-०५" },
  { title: "दूतावास सेवा परामर्श सहायता डेस्क।", date: "२०७८-१०-२८" },
];

const IMPORTANT_LINKS = [
  { label: "गृह मन्त्रालय · Ministry of Home Affairs", href: "https://www.moha.gov.np/" },
  { label: "परराष्ट्र मन्त्रालय · Ministry of Foreign Affairs", href: "https://mofa.gov.np/" },
  { label: "राहदानी विभाग · Department of Passports", href: "https://www.nepalpassport.gov.np/" },
];

const LANGUAGE_COPY = {
  ne: {
    heroLine: "राहदानी, नागरिकता वा प्यान प्रक्रियाहरूमा स्पष्टता चाहिन्छ?",
    heroSub: "नेपाली वा अंग्रेजीमा सोध्नुहोस् र ज्ञान आधारद्वारा समर्थित निर्देशनहरू प्राप्त गर्नुहोस्।",
    quickLabel: "द्रुत प्रम्प्टहरू / Quick prompts",
    statusBadge: "अनलाइन",
    placeholder: "राहदानी बारे केहि सोध्नुहोस् ...",
    connection: "मा जोडिएको छ",
    toggleLabel: "Language",
    assistantTitle: "सजिलो सेवा सहायक",
    startHeading: "कुराकानी सुरु गर्नुहोस्",
    listening: "सुन्दै...",
    micUnavailable: "यो ब्राउजरमा स्पीच इनपुट समर्थित छैन।",
    speakToggle: "जवाफहरू ठूलो स्वरले पढ्नुहोस्",
  },
  en: {
    heroLine: "Looking for guidance on passports, citizenship, or PAN registration?",
    heroSub: "Ask in English (or Nepali) and get knowledge-base backed instructions.",
    quickLabel: "Quick prompts / ???? ?????",
    statusBadge: "Online",
    placeholder: "Ask something about passports...",
    connection: "Connected to",
    toggleLabel: "Language",
    assistantTitle: "SajiloSewa Assistant",
    startHeading: "Start a conversation",
    listening: "Listening...",
    micUnavailable: "Speech input is not supported in this browser.",
    speakToggle: "Read answers aloud",
  },
};

const RECOGNITION_LOCALES = {
  ne: "ne-NP",
  en: "en-US",
};

const SPEECH_PRIORITY = {
  ne: ["ne", "hi", "en"],
  en: ["en"],
};

const VoiceTextChat = () => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("ne");
  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voices, setVoices] = useState([]);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices() || []);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      (typeof window.SpeechRecognition === "undefined" &&
        typeof window.webkitSpeechRecognition === "undefined")
    ) {
      recognitionRef.current = null;
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.lang = RECOGNITION_LOCALES[language] || "en-US";

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript;
        } else {
          interim += transcript;
        }
      }
      if (finalText) {
        setInput(finalText);
        setInterimTranscript("");
        setTimeout(() => handleAsk(finalText), 50);
      } else {
        setInterimTranscript(interim);
      }
    };

    recognition.onerror = () => {
      setIsRecording(false);
      setInterimTranscript("");
    };
    recognition.onend = () => {
      setIsRecording(false);
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    return () => recognition.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const handleAsk = async (question) => {
    if (!question.trim() || isLoading) {
      return;
    }

    const sanitized = question.trim();
    setMessages((prev) => [
      ...prev,
      { role: "user", text: sanitized, id: createId() },
    ]);
    setInput("");
    setError("");
    setIsLoading(true);

    try {
      const resp = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: sanitized }),
      });

      if (!resp.ok) {
        const errPayload = await resp.json().catch(() => ({}));
        throw new Error(errPayload.error || resp.statusText);
      }

      const data = await resp.json();
      const answer = (data.answer || "").trim() || "No answer returned.";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: answer,
          intent: data.intent || "unknown",
          files: data.files || [],
          id: createId(),
        },
      ]);

      if (autoSpeak) {
        speakAnswer(answer);
      }
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleAsk(input);
  };

  const resetChat = () => {
    setMessages([]);
    setError("");
  };

  const copy = LANGUAGE_COPY[language];
  const suggestions = SUGGESTIONS[language];

  const startRecording = () => {
    if (!recognitionRef.current) {
      setError(copy.micUnavailable);
      return;
    }
    setInterimTranscript("");
    setIsRecording(true);
    recognitionRef.current.start();
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const speakAnswer = (text) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const priorityList = SPEECH_PRIORITY[language] || ["en"];
    const match = voices.find((voice) =>
      priorityList.some((tag) =>
        voice.lang?.toLowerCase().startsWith(tag.toLowerCase())
      )
    );
    utterance.lang = RECOGNITION_LOCALES[language] || "en-US";
    if (match) {
      utterance.voice = match;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const resolveFileUrl = (url) => {
    try {
      return new URL(url, API_URL).href;
    } catch {
      return url;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100 px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="rounded-3xl border border-white/10 bg-white/5 shadow-[0_25px_80px_rgba(15,23,42,0.35)] backdrop-blur-xl px-6 py-5 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#DC2626] via-[#EA580C] to-[#FACC15] flex items-center justify-center shadow-lg shadow-rose-900/40">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                राहदानी सहायक / Passport Guidance
              </p>
              <h1 className="text-2xl font-semibold tracking-tight">
                {copy.assistantTitle}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium uppercase tracking-wide text-emerald-400 bg-gradient-to-r from-emerald-900/70 to-emerald-700/70 border border-emerald-500/40 px-4 py-1.5 rounded-full">
              {copy.statusBadge}
            </span>
            <div className="flex items-center gap-2 border border-white/10 rounded-full px-3 py-1.5 text-xs">
              <span className="tracking-wide text-slate-300">
                {copy.toggleLabel}:
              </span>
              <div className="flex gap-1 bg-white/5 rounded-full p-1">
                {["ne", "en"].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-3 py-1 rounded-full transition text-[11px] ${
                      language === lang
                        ? "bg-gradient-to-r from-[#DC2626] to-[#EA580C] text-white shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {lang === "ne" ? "नेपाली" : "English"}
                  </button>
                ))}
              </div>
            </div>
            {messages.length > 0 && (
              <button
                onClick={resetChat}
                className="inline-flex items-center gap-2 text-sm text-slate-200/80 hover:text-white border border-white/10 px-3 py-1.5 rounded-full transition"
              >
                <RotateCcw size={16} />
                Reset
              </button>
            )}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,320px),1fr]">
          <aside className="gov-panel p-6 space-y-6 bg-white">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.4em] text-red-600">
                सेवा खोज
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="पासपोर्ट सेवामा खोज्नुहोस्..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-red-400"
                />
                <button className="px-3 py-2 rounded-xl bg-gradient-to-r from-red-600 to-red-500 text-white text-xs font-semibold tracking-wide">
                  खोज्नुहोस्
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-slate-500 mb-3">
                {copy.quickLabel}
              </p>
              <div className="flex flex-col gap-2">
                {suggestions.map((text) => (
                  <button
                    key={text}
                    onClick={() => handleAsk(text)}
                    className="text-left text-sm text-slate-700 bg-white border border-slate-200 rounded-2xl px-3 py-2 hover:border-red-400 hover:text-red-700 transition"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-600">
                Endpoint
              </p>
              <p className="font-medium text-slate-800 break-all">
                {API_URL}/ask
              </p>
              <p className="text-xs text-slate-500">
                Run `python app.py` for the backend + `npm run dev` for this UI.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm text-slate-700">
              <div className="flex items-center justify-between">
                <span>{copy.speakToggle}</span>
                <button
                  type="button"
                  onClick={() => setAutoSpeak((prev) => !prev)}
                  className={`px-3 py-1 rounded-full text-xs border ${
                    autoSpeak
                      ? "border-emerald-500 text-emerald-700 bg-emerald-50"
                      : "border-slate-200 text-slate-500"
                  }`}
                >
                  {autoSpeak ? "ON" : "OFF"}
                </button>
              </div>
            </div>
            <div className="gov-sidebar-card citizen-charter-card text-sm space-y-2">
              <h3 className="text-red-700 font-semibold tracking-wide">
                Citizen Charter
              </h3>
              <ul className="space-y-1 text-red-900">
                {CITIZEN_CHARTER.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span>•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="gov-sidebar-card notice-board-card text-sm space-y-2" id="notice-board">
              <h3 className="text-amber-700 font-semibold tracking-wide">
                Notice Board
              </h3>
              <div className="space-y-1 text-amber-900 text-xs">
                {NOTICE_BOARD.map((notice) => (
                  <div key={notice.title} className="flex justify-between gap-2">
                    <span>{notice.title}</span>
                    <span>{notice.date}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="gov-sidebar-card text-sm space-y-2" id="important-links">
              <h3 className="text-slate-700 font-semibold tracking-wide">
                Important Links
              </h3>
              <div className="flex flex-col gap-2">
                {IMPORTANT_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-red-600 hover:text-red-800 underline text-xs"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </aside>

          <section className="gov-panel bg-white flex flex-col h-[75vh] border border-red-100">
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-200">
              {messages.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-sm tracking-[0.35em] uppercase text-slate-400 mb-4">
                    {copy.startHeading}
                  </p>
                  <p className="text-lg text-slate-100/90 max-w-md mx-auto">
                    {copy.heroLine}
                    <br />
                    <span className="text-sm text-slate-400">{copy.heroSub}</span>
                  </p>
                </div>
              )}

              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xl rounded-3xl px-5 py-4 shadow-lg ${
                      msg.role === "user"
                        ? "bg-gradient-to-br from-violet-500 to-indigo-600 text-white"
                        : "bg-white/90 text-slate-900 border border-slate-200/70"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <p className="text-[11px] uppercase tracking-[0.4em] text-[#DC2626] font-semibold mb-2">
                        उद्देश्य · Intent · {msg.intent || "unknown"}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>
                    {msg.files && msg.files.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-[11px] uppercase tracking-[0.35em] text-slate-500">
                          Documents
                        </p>
                        <div className="flex flex-col gap-2">
                          {msg.files.map((file) => (
                            <a
                              key={`${msg.id}-${file.slug}`}
                              href={resolveFileUrl(file.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-sm text-violet-600 hover:text-violet-800 bg-white/80 rounded-xl px-3 py-2 transition"
                            >
                              <Download size={16} />
                              <span>{file.label || file.slug}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-3 text-sm text-slate-200 bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
                    <Loader2 className="animate-spin text-violet-400" size={18} />
                    Generating answer...
                  </div>
                </div>
              )}

              {error && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-100 px-4 py-3 text-sm">
                    {error}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-100 px-6 py-5 bg-slate-50"
            >
              <div className="flex items-end gap-3 rounded-3xl bg-white text-slate-950 px-5 py-3 shadow focus-within:ring-2 focus-within:ring-red-500 transition">
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-3 rounded-2xl border ${
                    isRecording
                      ? "bg-red-500 text-white border-red-500"
                      : "bg-white text-slate-700 border-slate-300"
                  }`}
                  title={isRecording ? copy.listening : "Start voice input"}
                >
                  <Mic size={18} />
                </button>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={copy.placeholder}
                  rows={1}
                  className="flex-1 resize-none bg-transparent text-sm placeholder-slate-500 focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-red-600 to-red-500 text-white px-4 py-2.5 text-sm font-medium shadow hover:scale-[1.02] disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <Send size={16} />
                  Ask
                </button>
              </div>
              {interimTranscript && (
                <div className="mt-2 text-xs text-rose-200 flex items-center gap-2">
                  <Volume2 size={14} />
                  <span>
                    {copy.listening} {interimTranscript}
                  </span>
                </div>
              )}
              <p className="text-[11px] text-slate-400 mt-3 text-center tracking-wide">
                {copy.connection} {API_URL}/ask
              </p>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default VoiceTextChat;
