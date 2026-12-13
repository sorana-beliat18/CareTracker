import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import api from "../api/client";
import { getFaqAnswer } from "../utils/faqAssistant";

const suggestedQuestions = [
  "Where is the clinic?",
  "What are the opening hours?",
  "How do I book an appointment?",
  "How do I join the queue?"
];

const welcomeMessage = {
  from: "assistant",
  text: "I can help with clinic location and directions, opening hours, contact details, appointments, and the waiting queue. I can’t provide medical advice. Please don’t share symptoms or personal medical details here."
};

function AnswerLink({ link }) {
  if (!link) return null;

  const className =
    "inline-flex mt-2 text-sm font-semibold text-[#0f766e] hover:text-[#115e59] hover:underline";

  if (link.external) {
    return (
      <a className={className} href={link.href} target="_blank" rel="noopener noreferrer">
        {link.label}
      </a>
    );
  }

  if (link.href.startsWith("tel:")) {
    return <a className={className} href={link.href}>{link.label}</a>;
  }

  return <Link className={className} to={link.href}>{link.label}</Link>;
}

export default function FaqAssistant() {
  const [clinic, setClinic] = useState(null);
  const [clinicUnavailable, setClinicUnavailable] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;

    api.get("/clinic")
      .then(({ data }) => {
        if (active) setClinic(data);
      })
      .catch(() => {
        if (active) setClinicUnavailable(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendQuestion(question) {
    const text = question.trim();
    if (!text) return;

    setMessages((current) => [
      ...current,
      { from: "user", text },
      { from: "assistant", ...getFaqAnswer(text, clinic) }
    ]);
    setInput("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendQuestion(input);
  }

  return (
    <main className="min-h-screen bg-[#F6F8F7] text-slate-900">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
          HELP
        </p>
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Clinic FAQ <span className="text-[#0f766e]">Assistant</span>
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          Answers are limited to clinic and app information. This chat does not provide medical advice or save your messages.
        </p>

        {clinicUnavailable && (
          <p className="mb-4 text-sm text-amber-800" role="status">
            Clinic details could not be loaded. You can still ask app questions or{" "}
            <Link to="/clinic" className="font-semibold underline">open the clinic location page</Link>.
          </p>
        )}

        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div
            className="h-[min(55vh,30rem)] min-h-72 overflow-y-auto p-4 sm:p-6 space-y-4"
            role="log"
            aria-live="polite"
            aria-label="FAQ conversation"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.from}-${index}`}
                className={`flex ${message.from === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                    message.from === "user"
                      ? "bg-[#0f766e] text-white rounded-br-sm"
                      : "bg-slate-100 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  <p>{message.text}</p>
                  {message.from === "assistant" && <AnswerLink link={message.link} />}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 p-4 sm:p-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {suggestedQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendQuestion(question)}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0f766e] hover:text-[#0f766e]"
                >
                  {question}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="faq-question" className="sr-only">Ask a question</label>
              <input
                id="faq-question"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type a clinic or app question"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send question"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f766e] text-white hover:bg-[#115e59] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
