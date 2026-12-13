import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { submitSupportRequest } from "../lib/blocks";
import { EASE_OUT } from "../lib/motion";

const ISSUE_CATEGORIES = [
  "Account & Profile",
  "Networking & Privacy",
  "Report a Bug",
  "Learning & Goals",
  "Opportunities & Finance",
  "General Feedback",
];

const QUICK_ACTIONS = [
  {
    id: "bug",
    title: "Report a Bug",
    description: "Something broken, stuck, or not saving properly?",
    icon: "bug_report",
    category: "Report a Bug",
    subjectPrefix: "Bug report: ",
    faqGroup: "all",
  },
  {
    id: "account",
    title: "Account & Profile Help",
    description: "Profile photo, sign-in, email verification, or details",
    icon: "manage_accounts",
    category: "Account & Profile",
    subjectPrefix: "Account / Profile help: ",
    faqGroup: "Profile",
  },
  {
    id: "networking",
    title: "Networking Help",
    description: "Peer discovery, friend requests, or visibility questions",
    icon: "hub",
    category: "Networking & Privacy",
    subjectPrefix: "Networking help: ",
    faqGroup: "Networking",
  },
  {
    id: "feedback",
    title: "General Feedback",
    description: "Share ideas or improvements for CareerMitra",
    icon: "chat_bubble_outline",
    category: "General Feedback",
    subjectPrefix: "",
    faqGroup: "all",
  },
];

const FAQ_ITEMS = [
  {
    id: "faq-stage",
    group: "Account",
    question: "How do I switch my life stage without losing my progress?",
    answer:
      "You can update your stage from your Profile or onboarding settings at any time. Your XP, goals, saved opportunities, and learning history are preserved across all stages.",
  },
  {
    id: "faq-verify",
    group: "Account",
    question: "Why do I need to verify my email address, and how can I resend the link?",
    answer:
      "Email/password accounts require verification to keep your profile and networking requests secure. If you haven't received the link, check your spam folder or click 'Resend verification email' on the verification screen.",
  },
  {
    id: "faq-avatar",
    group: "Profile",
    question: "How do I upload or change my profile picture?",
    answer:
      "Go to My Profile, click 'Change photo' on your avatar card (or open Edit profile), choose any PNG, JPG, or WebP image under 5 MB, review the preview, and click Save. Your avatar updates across the navbar, profile, and network.",
  },
  {
    id: "faq-xp-skills",
    group: "Profile",
    question: "How are XP, streaks, and earned skills updated?",
    answer:
      "You earn XP and maintain your streak by completing daily syllabus tasks, passing topic quizzes, and verifying completed goals. Skills unlock automatically as you finish quizzes and certified courses in Learn.",
  },
  {
    id: "faq-discover",
    group: "Networking",
    question: "How does Networking discoverability work?",
    answer:
      "Discoverability is opt-in and off by default. You can toggle 'Discoverable in Career Mitra Networking' directly on your Profile page. When turned off, your career track, milestones, and goals stay private.",
  },
  {
    id: "faq-block",
    group: "Networking",
    question: "How do friend requests and blocking work?",
    answer:
      "Open any peer card in Networking to send, accept, or cancel a friend request. If you block someone, their profile and shared content are hidden both ways; you can unblock them anytime from the Networking privacy section on your Profile page.",
  },
];

const FAQ_FILTERS = ["All", "Account", "Profile", "Networking"];

export default function SupportSection({ user, profile, showToast, initialCategory }) {
  const [category, setCategory] = useState(
    ISSUE_CATEGORIES.includes(initialCategory) ? initialCategory : "Account & Profile",
  );
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);

  const [faqFilter, setFaqFilter] = useState("All");
  const [openFaqId, setOpenFaqId] = useState("faq-avatar");

  const formRef = useRef(null);
  const subjectInputRef = useRef(null);
  const faqRef = useRef(null);

  const visibleFaqs =
    faqFilter === "All" ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.group === faqFilter);

  const handleQuickAction = (action) => {
    setCategory(action.category);
    if (!subject.trim() && action.subjectPrefix) {
      setSubject(action.subjectPrefix);
    }
    if (action.faqGroup && action.faqGroup !== "all") {
      setFaqFilter(action.faqGroup);
    }
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      subjectInputRef.current?.focus();
    }, 220);
  };

  const handleJumpToFaq = () => {
    faqRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast("Please sign in again before submitting a ticket.", "error");
      return;
    }

    const cleanCategory = category.trim();
    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();

    if (!cleanCategory) {
      showToast("Please choose an issue category.", "error");
      return;
    }
    if (!cleanSubject || !cleanDescription) {
      showToast("Please enter both a subject and a description.", "error");
      return;
    }

    setSending(true);
    try {
      await submitSupportRequest({
        userId: user.uid,
        email: profile?.email || user.email || "",
        category: cleanCategory,
        subject: cleanSubject,
        message: cleanDescription,
      });
      setSubject("");
      setDescription("");
      showToast("Support ticket submitted! Our team will follow up shortly.");
    } catch (err) {
      console.error("Failed to submit support ticket:", err);
      showToast("Could not submit your support ticket. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[840px] flex flex-col gap-2xl">
      {/* Quick-Action Support Options */}
      <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md font-bold cm-text">
              How can we help?
            </h2>
            <p className="font-body text-body-md cm-muted mt-xs">
              Pick a quick option to jump straight to a pre-filled ticket, or browse common questions below.
            </p>
          </div>
          <button
            type="button"
            onClick={handleJumpToFaq}
            className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md shrink-0"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              help_outline
            </span>
            <span>Browse FAQs</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          {QUICK_ACTIONS.map((action) => {
            const isSelected = category === action.category;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => handleQuickAction(action)}
                className={`p-lg rounded-sm border text-left transition-colors flex items-start gap-md cursor-pointer ${
                  isSelected
                    ? "cm-primary-soft border-[color:var(--primary)]"
                    : "cm-surface-2 cm-border hover:border-[color:var(--primary)]"
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-sm flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? "cm-primary cm-on-primary border-transparent"
                      : "cm-surface cm-border cm-ink"
                  }`}
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-headline-md">{action.icon}</span>
                </span>
                <div className="min-w-0">
                  <p className="font-headline text-headline-sm font-bold cm-text">{action.title}</p>
                  <p className="font-body text-body-md cm-muted mt-xs">{action.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Submit a Ticket / Contact Support Form */}
      <section ref={formRef} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
        <div>
          <h2 className="font-headline text-headline-md font-bold cm-text">
            Submit a ticket
          </h2>
          <p className="font-body text-body-md cm-muted mt-xs">
            Send a request directly to CareerMitra Support. Replies will go to{" "}
            <span className="cm-text font-medium">{profile?.email || user?.email || "your account email"}</span>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-lg" noValidate>
          <div>
            <label className="cm-label" htmlFor="support-category">
              Issue Category
            </label>
            <select
              id="support-category"
              className="cm-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {ISSUE_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="cm-label" htmlFor="support-subject">
              Subject
            </label>
            <input
              ref={subjectInputRef}
              id="support-subject"
              className="cm-input"
              type="text"
              maxLength={200}
              placeholder="Brief summary of your question or issue"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-md mb-sm">
              <label className="cm-label !mb-0" htmlFor="support-description">
                Description
              </label>
              <span className="font-mono text-label-sm cm-muted cm-num">
                {description.length}/4000 characters
              </span>
            </div>
            <textarea
              id="support-description"
              className="cm-input"
              rows={5}
              maxLength={4000}
              placeholder="Share what happened, steps to reproduce, or what you need help with…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="pt-sm border-t cm-border flex flex-wrap items-center justify-between gap-md">
            <p className="font-body text-body-md cm-muted">
              Typically reviewed within 24–48 hours.
            </p>
            <button
              type="submit"
              disabled={sending}
              className="cm-btn cm-btn-primary w-full sm:w-auto"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                support_agent
              </span>
              <span>{sending ? "Submitting…" : "Submit ticket"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Collapsible FAQ / Common Issues */}
      <section ref={faqRef} className="cm-card p-2xl flex flex-col gap-lg">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md font-bold cm-text">
              FAQ &amp; Common Issues
            </h2>
            <p className="font-body text-body-md cm-muted mt-xs">
              Quick answers for account, profile, and networking questions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-xs" role="group" aria-label="Filter FAQ by topic">
            {FAQ_FILTERS.map((group) => {
              const active = faqFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFaqFilter(group)}
                  className={`cm-pill cursor-pointer transition-colors ${
                    active
                      ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]"
                      : "hover:border-[color:var(--primary)]"
                  }`}
                >
                  <span className="font-label text-label-sm">{group}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-sm">
          {visibleFaqs.map((item) => {
            const isOpen = openFaqId === item.id;
            const panelId = `${item.id}-panel`;
            return (
              <div key={item.id} className="rounded-sm border cm-border cm-surface-2 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full p-lg text-left flex items-center justify-between gap-md cursor-pointer hover:[background-color:var(--surface)] transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-sm min-w-0">
                    <span className="cm-pill !py-0.5 !px-sm font-label text-label-sm cm-surface cm-muted shrink-0">
                      {item.group}
                    </span>
                    <span className="font-headline text-headline-sm font-bold cm-text">
                      {item.question}
                    </span>
                  </div>
                  <span
                    className={`material-symbols-outlined text-headline-md cm-muted shrink-0 transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      className="overflow-hidden"
                    >
                      <div className="px-lg pb-lg pt-xs border-t cm-border cm-surface">
                        <p className="font-body text-body-md cm-muted leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
