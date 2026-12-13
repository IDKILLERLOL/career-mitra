/**
 * Domain-aware personalised goal roadmap generator.
 * Produces prerequisite-ordered milestones, concrete tasks, real learning
 * resources, hands-on exercises, and measurable exit criteria tailored to the
 * user's specific goal, category, and current skill level.
 */

function hasSkill(existingSkills = [], keywords = []) {
  const lower = existingSkills.map((s) => String(s).toLowerCase());
  return keywords.some((kw) => lower.some((s) => s.includes(kw.toLowerCase())));
}

function linkMeta(category) {
  if (category === "Financial") return { linkTo: "/app/finance", linkLabel: "Open Finance tracker" };
  if (category === "Career") return { linkTo: "/opportunities", linkLabel: "Explore Opportunities" };
  return { linkTo: "/app/learn", linkLabel: "Open Learn" };
}

function withIds(roadmap, category) {
  const links = linkMeta(category);
  const milestones = (roadmap.milestones || []).map((m, mIdx) => ({
    id: `m-${mIdx + 1}-${Date.now()}`,
    phase: m.phase,
    title: m.title,
    whyThisOrder: m.whyThisOrder,
    measurableOutcome: m.measurableOutcome,
    done: false,
    tasks: (m.tasks || []).map((t, tIdx) => ({
      id: `m-${mIdx + 1}-t-${tIdx + 1}-${Date.now()}`,
      title: t.title,
      exercise: t.exercise || "",
      resourceTitle: t.resourceTitle || "",
      resourceUrl: t.resourceUrl || "",
      done: false,
    })),
  }));

  const flatSteps = milestones.flatMap((m) => m.tasks.map((t) => `${m.phase}: ${t.title}`));

  return {
    overview: roadmap.overview,
    prerequisitesIntro: roadmap.prerequisitesIntro,
    prerequisites: roadmap.prerequisites || [],
    milestones,
    steps: flatSteps,
    tip: roadmap.tip,
    ...links,
  };
}

function buildProgrammingArraysRoadmap(title, skillLevel, existingSkills) {
  const knowsBasics = skillLevel !== "Beginner" || hasSkill(existingSkills, ["python", "javascript", "c++", "java", "c"]);
  return {
    overview:
      skillLevel === "Beginner"
        ? `Beginner-friendly sequence for "${title}": start from variables and memory layout so array indexing and loops make intuitive sense.`
        : `Targeted roadmap for "${title}" (${skillLevel}): reinforce memory & indexing fundamentals, then master traversal patterns and algorithmic problems.`,
    prerequisitesIntro:
      "Arrays store values in contiguous memory blocks. Without understanding variables, data types, and how memory addresses work, array indexing, fixed vs dynamic sizing, and off-by-one bugs feel mysterious.",
    prerequisites: [
      {
        concept: "Variables & Primitive vs Non-Primitive Data Types",
        whyNeeded: "You must know what single values (int, char, float, boolean) look like before grouping multiple values in a collection.",
        alreadyCovered: knowsBasics,
        resourceTitle: "CS50 / MDN Data Types Guide",
        resourceUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures",
      },
      {
        concept: "Memory Allocation & Addresses",
        whyNeeded: "Explains why array indexing starts at 0 (base address + index * element_size) and why O(1) random access works.",
        alreadyCovered: skillLevel === "Advanced",
        resourceTitle: "Python Tutor Visual Memory Execution",
        resourceUrl: "https://pythontutor.com/",
      },
      {
        concept: "For & While Loops",
        whyNeeded: "Loops are the primary mechanism used to visit, search, and transform every element inside an array.",
        alreadyCovered: knowsBasics,
        resourceTitle: "freeCodeCamp Loops & Iteration",
        resourceUrl: "https://www.freecodecamp.org/learn",
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Prerequisites & Memory Model",
        title: "Variables, Data Types & Memory Layout",
        whyThisOrder: "Understanding how single variables live in memory makes array contiguous storage and indexing self-evident.",
        measurableOutcome: "Explain in your own words how 5 integers sit in memory and trace a 5-iteration loop by hand.",
        tasks: [
          {
            title: "Distinguish primitive types (int, float, char, bool) from reference/collection types",
            exercise: "Write 5 variable declarations in your chosen language and inspect their types.",
            resourceTitle: "W3Schools Data Types Reference",
            resourceUrl: "https://www.w3schools.com/programming/index.php",
          },
          {
            title: "Visualize how memory allocation assigns addresses to variables vs contiguous blocks",
            exercise: "Step through a 6-line script in Python Tutor to watch stack frames and references.",
            resourceTitle: "Python Tutor Visualizer",
            resourceUrl: "https://pythontutor.com/",
          },
        ],
      },
      {
        phase: "Phase 2 · Array Storage & Indexing",
        title: "How Arrays Work in Memory, Indexing & Modification",
        whyThisOrder: "Once memory slots are clear, 0-based indexing and O(1) read/write operations click immediately.",
        measurableOutcome: "Create an array, read first/last/middle indices, and update elements without off-by-one errors.",
        tasks: [
          {
            title: "Learn how arrays store elements contiguously and why index 0 is the base offset",
            exercise: "Draw a 5-element array starting at memory address 1000 (4 bytes each) and compute address of index 3.",
            resourceTitle: "GeeksforGeeks Array Data Structure",
            resourceUrl: "https://www.geeksforgeeks.org/array-data-structure/",
          },
          {
            title: "Access, update, append, and handle out-of-bounds boundaries safely",
            exercise: "Build a 7-day temperature array, replace Wednesday's value, and print first and last readings.",
            resourceTitle: "Programiz Arrays Tutorial",
            resourceUrl: "https://www.programiz.com/dsa/array",
          },
        ],
      },
      {
        phase: "Phase 3 · Loop Traversal & Beginner Problems",
        title: "Traversing Arrays with Loops & Solving Core Problems",
        whyThisOrder: "Scanning elements sequentially is the foundation for searching, aggregating, and filtering data.",
        measurableOutcome: "Solve 5 beginner array problems (sum, max, count, reverse, linear search) independently.",
        tasks: [
          {
            title: "Traverse arrays forward and backward using index-based and value-based loops",
            exercise: "Compute the sum, average, minimum, and maximum of an array of 10 numbers without built-in helpers.",
            resourceTitle: "Exercism Language Tracks",
            resourceUrl: "https://exercism.org/",
          },
          {
            title: "Solve 5 beginner array problems (linear search, reverse in-place, second largest, remove duplicates, frequency count)",
            exercise: "Complete 5 Easy array problems on LeetCode or HackerRank and trace edge cases (empty & 1-element arrays).",
            resourceTitle: "LeetCode Explore: Arrays 101",
            resourceUrl: "https://leetcode.com/explore/learn/card/fun-with-arrays/",
          },
        ],
      },
      {
        phase: "Phase 4 · Complex Array Operations",
        title: "Two-Pointer, Sliding Window & 2D Arrays",
        whyThisOrder: "Builds on single-loop traversal to reduce O(n^2) brute force into O(n) optimal solutions.",
        measurableOutcome: "Implement two-pointer palindrome/pair-sum and a 2D grid matrix traversal.",
        tasks: [
          {
            title: "Apply two-pointer and sliding-window patterns to sorted and unsorted arrays",
            exercise: "Solve 'Two Sum (sorted)', 'Move Zeroes', and 'Maximum Sum Subarray of size K'.",
            resourceTitle: "NeetCode Arrays & Hashing Guide",
            resourceUrl: "https://neetcode.io/roadmap",
          },
          {
            title: "Work with 2D arrays (matrices) using nested row/column loops",
            exercise: "Build a mini tic-tac-toe board or student grade table (rows=students, cols=subjects) and compute row averages.",
            resourceTitle: "Khan Academy / CS50 Arrays",
            resourceUrl: "https://cs50.harvard.edu/",
          },
        ],
      },
    ],
    tip: "Always dry-run your array loop on a 3-element test case and an empty array on paper before submitting code.",
  };
}

function buildWebOrTechRoadmap(title, skillLevel, existingSkills) {
  const q = encodeURIComponent(title);
  const knowsHtmlCss = skillLevel !== "Beginner" || hasSkill(existingSkills, ["html", "css", "javascript"]);
  return {
    overview: `Structured ${skillLevel.toLowerCase()} technical roadmap for "${title}" moving from underlying language/protocol foundations to hands-on projects.`,
    prerequisitesIntro: `Jumping straight into frameworks or advanced builds for "${title}" fails without the core building blocks beneath them.`,
    prerequisites: [
      {
        concept: "Core Syntax, Git & Browser/Runtime DevTools",
        whyNeeded: "Debugging errors and tracking incremental changes saves hours of frustration on real tasks.",
        alreadyCovered: knowsHtmlCss,
        resourceTitle: "MDN Getting Started with the Web",
        resourceUrl: "https://developer.mozilla.org/en-US/docs/Learn",
      },
      {
        concept: "Problem Decomposition & Reading Documentation",
        whyNeeded: "Lets you look up official APIs accurately instead of copy-pasting fragile snippets.",
        alreadyCovered: skillLevel === "Advanced",
        resourceTitle: "freeCodeCamp Curriculum",
        resourceUrl: "https://www.freecodecamp.org/learn",
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Foundations & Environment",
        title: `Set up core concepts & tooling for ${title}`,
        whyThisOrder: "A working local sandbox and conceptual mental model prevent setup roadblocks later.",
        measurableOutcome: `Run a minimal working example related to "${title}" locally with zero console errors.`,
        tasks: [
          {
            title: `Study core mental model and official docs for ${title}`,
            exercise: `Write a 5-bullet cheat sheet summarizing the main building blocks of ${title}.`,
            resourceTitle: "MDN / Official Docs Search",
            resourceUrl: `https://developer.mozilla.org/en-US/search?q=${q}`,
          },
          {
            title: "Configure local editor, version control, and starter workspace",
            exercise: "Initialize a Git repository and commit your first working Hello World experiment.",
            resourceTitle: "GitHub Skills Interactive Courses",
            resourceUrl: "https://skills.github.com/",
          },
        ],
      },
      {
        phase: "Phase 2 · Guided Implementation",
        title: `Build small focused exercises on ${title}`,
        whyThisOrder: "Isolating one concept at a time builds muscle memory before combining multiple moving parts.",
        measurableOutcome: `Complete 3 small standalone exercises applying ${title} without copying tutorials line-by-line.`,
        tasks: [
          {
            title: `Implement core workflows and handle invalid inputs or edge cases in ${title}`,
            exercise: `Build a small single-purpose demo solving one real micro-problem in ${title}.`,
            resourceTitle: "The Odin Project / Roadmap.sh",
            resourceUrl: "https://roadmap.sh/",
          },
          {
            title: "Add unit checks or manual test cases covering happy path and failure cases",
            exercise: "Verify at least 4 test scenarios and document any edge case bugs you fixed.",
            resourceTitle: "freeCodeCamp Interactive Projects",
            resourceUrl: "https://www.freecodecamp.org/learn",
          },
        ],
      },
      {
        phase: "Phase 3 · Capstone & Real-World Validation",
        title: `Ship a complete project demonstrating ${title}`,
        whyThisOrder: "Synthesizing everything into a deployable artifact cements retention and creates portfolio proof.",
        measurableOutcome: `Deploy or demo an end-to-end project using ${title} and explain design trade-offs.`,
        tasks: [
          {
            title: `Design and build a realistic mini-project centered on ${title}`,
            exercise: "Ship v1 with clean README instructions, screenshots, and a live preview or walkthrough.",
            resourceTitle: "Roadmap.sh Project Ideas",
            resourceUrl: "https://roadmap.sh/projects",
          },
          {
            title: "Conduct a self-code-review and optimize bottlenecks or accessibility/usability issues",
            exercise: "Fix top 3 UX or performance gaps and publish your final version.",
            resourceTitle: "web.dev Learn Guides",
            resourceUrl: "https://web.dev/learn",
          },
        ],
      },
    ],
    tip: `Build small, verifiable demos after every concept in "${title}" instead of watching long passive playlists.`,
  };
}

function buildFinancialRoadmap(title, skillLevel) {
  const isInvesting = /invest|sip|mutual|stock|etf|retire|wealth|equity/i.test(title);
  const isDebt = /debt|loan|emi|credit card/i.test(title);
  return {
    overview: `Actionable ${skillLevel.toLowerCase()} financial plan for "${title}" grounded in cash-flow clarity, safety buffers, and automated execution.`,
    prerequisitesIntro:
      "Financial goals stall when people jump into products or aggressive targets without knowing their net monthly surplus, fixed obligations, and emergency buffer.",
    prerequisites: [
      {
        concept: "Monthly Net Cash Flow Audit (Income minus Fixed Costs)",
        whyNeeded: "Tells you the exact realistic monthly amount you can allocate toward this goal without missing rent or bills.",
        alreadyCovered: false,
        resourceTitle: "CareerMitra Finance Tracker",
        resourceUrl: "/app/finance",
      },
      {
        concept: isInvesting
          ? "Emergency Buffer & Risk Horizon Check"
          : "High-Interest Leak & Subscription Audit",
        whyNeeded: isInvesting
          ? "Prevents forced selling during unexpected expenses."
          : "Eliminating hidden recurring leaks frees immediate monthly savings.",
        alreadyCovered: skillLevel === "Advanced",
        resourceTitle: "Zerodha Varsity — Personal Finance",
        resourceUrl: "https://zerodha.com/varsity/module/personalfinance/",
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Cash-Flow & Baseline",
        title: `Audit income, expenses & baseline for "${title}"`,
        whyThisOrder: "You cannot optimize or automate a number you haven't measured accurately.",
        measurableOutcome: "Know your exact monthly surplus and target monthly contribution for this goal.",
        tasks: [
          {
            title: "Log last 30 days of income, fixed bills, and discretionary categories",
            exercise: "Import your bank CSV or add recent expenses in CareerMitra Finance to see category totals.",
            resourceTitle: "Zerodha Varsity Personal Finance",
            resourceUrl: "https://zerodha.com/varsity/module/personalfinance/",
          },
          {
            title: `Calculate the exact monthly contribution and timeline needed for "${title}"`,
            exercise: "Divide target amount by months to deadline and identify 2 discretionary categories to trim by 15%.",
            resourceTitle: "RBI Financial Literacy Portal",
            resourceUrl: "https://www.rbi.org.in/financialeducation/home.aspx",
          },
        ],
      },
      {
        phase: "Phase 2 · Automation & Protection",
        title: isDebt
          ? "Prioritize highest-APR balance with automated repayment"
          : "Separate goal funds & automate payday transfers",
        whyThisOrder: "Separating goal money on payday removes willpower from saving.",
        measurableOutcome: "First automated transfer or debt payoff installment executed on payday.",
        tasks: [
          {
            title: isInvesting
              ? "Select low-cost diversified instruments matching your risk appetite & horizon"
              : "Set up a dedicated high-yield savings / liquid account or recurring deposit for this goal",
            exercise: "Compare expense ratios / interest rates & minimum balance rules on at least 2 reputable options.",
            resourceTitle: "SEBI Investor Education",
            resourceUrl: "https://investor.sebi.gov.in/",
          },
          {
            title: "Automate a standing instruction within 48 hours of salary/allowance credit",
            exercise: "Schedule the recurring transfer and record the confirmation in your goal check-in.",
            resourceTitle: "ET Money / Goal Calculators",
            resourceUrl: "https://www.etmoney.com/tools-and-calculators",
          },
        ],
      },
      {
        phase: "Phase 3 · Quarterly Review & Optimization",
        title: `Track milestones & protect against setbacks for "${title}"`,
        whyThisOrder: "Periodic rebalancing keeps your pace aligned with changing income or expenses.",
        measurableOutcome: "Hit 50% then 100% of your target balance with zero missed monthly contributions.",
        tasks: [
          {
            title: "Audit tax implications (80C/capital gains/interest tax) and redirect windfalls",
            exercise: "Channel 50% of any bonus or tax refund directly into this goal.",
            resourceTitle: "Income Tax India Official Portal",
            resourceUrl: "https://www.incometax.gov.in/",
          },
          {
            title: "Review monthly savings pace and increase contribution by 5–10% when income rises",
            exercise: "Complete a monthly net-worth check-in and verify target completion date.",
            resourceTitle: "Zerodha Varsity Tax & Investing",
            resourceUrl: "https://zerodha.com/varsity/",
          },
        ],
      },
    ],
    tip: "Pay your goal first via an automatic transfer on payday — saving what is left at month-end rarely works.",
  };
}

function buildCareerRoadmap(title, skillLevel, existingSkills) {
  const lower = title.toLowerCase();
  if (/\b(engineer|engineering|b\.?tech|btech|diploma)\b/.test(lower)) {
    return {
      overview: `Full qualification roadmap for "${title}": choose your entry route (JEE Main / State CET → 4-year B.Tech, or Polytechnic Diploma → Lateral Entry B.Tech), complete core coursework & internships, and graduate as a qualified engineer.`,
      prerequisitesIntro: "Becoming a qualified engineer requires completing an accredited engineering degree (B.Tech/B.E.) or Polytechnic Diploma.",
      prerequisites: [
        { concept: "Class 10/12 Physics, Chemistry & Mathematics (PCM)", whyNeeded: "Mandatory academic foundation for JEE Main, State CETs, and B.Tech admissions.", alreadyCovered: skillLevel !== "Beginner", resourceTitle: "NCERT PCM Textbooks", resourceUrl: "https://ncert.nic.in/textbook.php" },
      ],
      milestones: [
        {
          id: "eng-p1",
          phase: "Phase 1 · Entry Route & Entrance Prep",
          title: "Qualify for Engineering Admission (JEE / State CET or Diploma)",
          whyThisOrder: "You must clear an entrance exam or secure diploma admission before starting your engineering degree.",
          tasks: [
            { id: "eng-t1", title: "Master Class 11–12 PCM & solve 10 years of JEE / State CET PYQs", exercise: "Complete timed mock tests for JEE Main or your state CET (MHT-CET, KCET, WBJEE), or apply for AICTE Polytechnic Diploma.", resourceTitle: "NTA Abhyas / JEE Main", resourceUrl: "https://jeemain.nta.nic.in/" },
            { id: "eng-t2", title: "Complete JoSAA / State CET / Polytechnic Counselling", exercise: "Submit ranks, lock college & branch preferences, and confirm your seat.", resourceTitle: "JoSAA Counselling", resourceUrl: "https://josaa.nic.in/" },
          ],
          measurableOutcome: "Confirmed admission in B.Tech/B.E. or Polytechnic Diploma.",
          done: false,
        },
        {
          id: "eng-p2",
          phase: "Phase 2 · Degree Coursework & Internships",
          title: "Complete Core Engineering Degree & Practical Projects",
          whyThisOrder: "Accredited degree coursework + real projects + internships make you employable upon graduation.",
          tasks: [
            { id: "eng-t3", title: "Clear all semester exams & core branch labs (maintain 7.5+ CGPA)", exercise: "Complete core engineering subjects, labs, and minor/major capstone projects.", resourceTitle: "NPTEL Engineering Courses", resourceUrl: "https://nptel.ac.in/" },
            { id: "eng-t4", title: "Complete at least 1 industry internship & build 2 portfolio projects", exercise: "Apply to engineering internships on CareerMitra Opportunities and document your work.", resourceTitle: "CareerMitra Opportunities", resourceUrl: "/opportunities" },
          ],
          measurableOutcome: "B.Tech/B.E. degree completed with internship experience.",
          done: false,
        },
      ],
      tip: "If you prefer a hands-on route without JEE/CET pressure, a 3-year Polytechnic Diploma lets you enter directly into 2nd-year B.Tech via Lateral Entry.",
      recommendedResources: ["NCERT PCM", "NPTEL", "JoSAA / State CET Portal"],
      linkTo: "/app/learn",
      linkLabel: "Open Learn",
    };
  }

  if (/\b(doctor|mbbs|medical|physician|surgeon)\b/.test(lower)) {
    return {
      overview: `Full medical qualification roadmap for "${title}": qualify NEET-UG, complete the 5.5-year MBBS degree (including 1-year compulsory internship), and obtain Medical Council registration.`,
      prerequisitesIntro: "Practicing as a doctor in India requires an accredited MBBS degree and registration with the National/State Medical Council.",
      prerequisites: [
        { concept: "Class 11–12 Physics, Chemistry & Biology (PCB)", whyNeeded: "Mandatory eligibility and syllabus for NEET-UG.", alreadyCovered: skillLevel !== "Beginner", resourceTitle: "NCERT PCB Textbooks", resourceUrl: "https://ncert.nic.in/textbook.php" },
      ],
      milestones: [
        {
          id: "med-p1",
          phase: "Phase 1 · NEET-UG Qualification",
          title: "Clear NEET-UG & Secure MBBS Seat",
          whyThisOrder: "NEET-UG is the mandatory single-window entrance exam for all MBBS seats in India.",
          tasks: [
            { id: "med-t1", title: "Master NCERT Biology, Chemistry & Physics and solve NEET PYQs", exercise: "Score consistently above the qualifying cutoff in full-length 720-mark mock tests.", resourceTitle: "NTA NEET Portal", resourceUrl: "https://neet.nta.nic.in/" },
          ],
          measurableOutcome: "MBBS seat allotted via MCC / State counselling.",
          done: false,
        },
        {
          id: "med-p2",
          phase: "Phase 2 · MBBS Degree & Registration",
          title: "Complete 4.5-year MBBS + 1-year Internship & Register",
          whyThisOrder: "Clinical rotations, internship, and council registration are legally required to practice.",
          tasks: [
            { id: "med-t2", title: "Pass all MBBS professional exams & complete 1-year rotating internship", exercise: "Complete pre-clinical, para-clinical, and clinical postings.", resourceTitle: "NMC Guidelines", resourceUrl: "https://www.nmc.org.in/" },
          ],
          measurableOutcome: "Permanent Medical Council registration obtained.",
          done: false,
        },
      ],
      tip: "Focus 85% of your NEET-UG Biology and Chemistry prep strictly on NCERT line-by-line.",
      recommendedResources: ["NCERT PCB", "NTA NEET", "National Medical Commission (NMC)"],
      linkTo: "/app/learn",
      linkLabel: "Open Learn",
    };
  }

  const q = encodeURIComponent(title);
  return {
    overview: `Targeted ${skillLevel.toLowerCase()} career roadmap for "${title}" covering skill-gap closure, proof-of-work portfolio, and targeted outreach.`,
    prerequisitesIntro:
      "Hiring managers and mentors filter by verifiable proof of skills and role clarity. Sending applications before closing core skill gaps and tailoring artifacts reduces response rates.",
    prerequisites: [
      {
        concept: `Core Role Requirements & Skill Gap Map for "${title}"`,
        whyNeeded: "Identifies the exact 3–5 skills employers test so you don't waste weeks on low-impact prep.",
        alreadyCovered: existingSkills.length >= 3 && skillLevel !== "Beginner",
        resourceTitle: "CareerMitra Opportunities & Skill Match",
        resourceUrl: "/opportunities",
      },
      {
        concept: "Public Proof-of-Work (Resume, Portfolio / Case Studies)",
        whyNeeded: "Demonstrates real capability beyond listing buzzwords on a CV.",
        alreadyCovered: skillLevel === "Advanced",
        resourceTitle: "Harvard Career Services Resume Guide",
        resourceUrl: "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/",
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Role Benchmark & Skill Audit",
        title: `Map target role expectations for "${title}"`,
        whyThisOrder: "Benchmarking 5 real job descriptions gives you an objective checklist.",
        measurableOutcome: "List top 5 required skills and identify your top 2 skill gaps to close.",
        tasks: [
          {
            title: `Analyze 5 real role listings related to "${title}" and extract recurring skills`,
            exercise: "Write a 2-column table: Skills I Have vs Skills to Build, and update your CareerMitra Profile.",
            resourceTitle: "Roadmap.sh Role Guides",
            resourceUrl: "https://roadmap.sh/",
          },
          {
            title: "Close your highest-priority skill gap using a focused hands-on module",
            exercise: "Complete one practical mini-project or case study demonstrating that missing skill.",
            resourceTitle: "Coursera / NPTEL Role Prep",
            resourceUrl: `https://www.coursera.org/search?query=${q}`,
          },
        ],
      },
      {
        phase: "Phase 2 · Proof of Work & Application Assets",
        title: "Build quantified resume bullets & portfolio artifact",
        whyThisOrder: "Concrete evidence turns cold applications and networking messages into interviews.",
        measurableOutcome: "One tailored 1-page resume and 2 documented project/case-study links.",
        tasks: [
          {
            title: "Rewrite project bullets using Action + Context + Measurable Impact",
            exercise: "Draft 3 quantified bullet points per project and have a peer review them.",
            resourceTitle: "Harvard Resume & Cover Letter Templates",
            resourceUrl: "https://careerservices.fas.harvard.edu/",
          },
          {
            title: `Practice 10 role-specific interview or case questions for "${title}"`,
            exercise: "Record timed 2-minute spoken answers using the STAR structure and refine weak spots.",
            resourceTitle: "Interviewing.io / Prep Guides",
            resourceUrl: `https://www.youtube.com/results?search_query=${q}+interview+preparation`,
          },
        ],
      },
      {
        phase: "Phase 3 · Network Outreach & Targeted Submissions",
        title: "Connect with domain peers & submit high-fit opportunities",
        whyThisOrder: "Warm referrals and tailored outreach convert far better than mass-applying.",
        measurableOutcome: "Connect with 3 relevant peers/mentors and complete 5 tailored applications.",
        tasks: [
          {
            title: "Discover 3 peers or mentors in your target track inside CareerMitra Network",
            exercise: "Send thoughtful connection requests mentioning shared track or specific project feedback.",
            resourceTitle: "CareerMitra Network",
            resourceUrl: "/network",
          },
          {
            title: `Shortlist and apply to 5 well-matched opportunities for "${title}"`,
            exercise: "Customize each resume/note to mirror the listing's top 3 requirements.",
            resourceTitle: "CareerMitra Opportunities",
            resourceUrl: "/opportunities",
          },
        ],
      },
    ],
    tip: "Combine every 5 applications with 2 genuine peer/mentor conversations in Network — warm intros dramatically improve callback rates.",
  };
}

function buildHealthOrPersonalRoadmap(title, category, skillLevel) {
  const isHealth = category === "Health" || /run|fit|gym|sleep|diet|yoga|weight|marathon|health|walk/i.test(title);
  const q = encodeURIComponent(title);
  return {
    overview: `Progressive ${skillLevel.toLowerCase()} roadmap for "${title}" built around baseline measurement, safe foundational mechanics, and escalating milestones.`,
    prerequisitesIntro: isHealth
      ? `Jumping straight into high intensity for "${title}" risks injury or burnout. Baseline mobility, recovery habits, and proper form must come first.`
      : `Big personal goals fail without removing friction from your environment and mastering the core foundational sub-skill first.`,
    prerequisites: [
      {
        concept: isHealth ? "Baseline Assessment & Safe Form Mechanics" : `Core Foundational Sub-Skill for "${title}"`,
        whyNeeded: isHealth
          ? "Establishes your safe starting intensity so progression avoids strain or drop-off."
          : "Gives you early momentum and prevents getting stuck on advanced steps.",
        alreadyCovered: false,
        resourceTitle: isHealth ? "NHS Better Health Guides" : "Khan Academy / Open Guides",
        resourceUrl: isHealth
          ? "https://www.nhs.uk/better-health/"
          : `https://www.youtube.com/results?search_query=${q}+beginner+guide`,
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Baseline & Setup",
        title: `Measure starting point & learn proper form for "${title}"`,
        whyThisOrder: "A clear baseline lets you track real improvement instead of guessing.",
        measurableOutcome: `Record your Day-1 baseline metric and remove the #1 friction blocking "${title}".`,
        tasks: [
          {
            title: isHealth
              ? `Record your current baseline (pace, reps, hours, or resting metrics) for "${title}"`
              : `Audit your current weekly schedule and block 3 dedicated slots for "${title}"`,
            exercise: "Write down your starting measurement and environment checklist.",
            resourceTitle: isHealth ? "WHO Physical Activity Guidelines" : "James Clear Habit Guide",
            resourceUrl: isHealth
              ? "https://www.who.int/news-room/fact-sheets/detail/physical-activity"
              : "https://jamesclear.com/habits",
          },
          {
            title: `Study beginner technique & safety fundamentals for "${title}"`,
            exercise: "Follow one structured beginner walkthrough and note 3 form/execution cues.",
            resourceTitle: `Video Walkthrough: ${title}`,
            resourceUrl: `https://www.youtube.com/results?search_query=${q}+fundamentals+for+beginners`,
          },
        ],
      },
      {
        phase: "Phase 2 · Progressive Build",
        title: `Execute structured progression toward "${title}"`,
        whyThisOrder: "Gradual 10–15% weekly increments build sustainable capacity.",
        measurableOutcome: `Reach 60% of your target benchmark for "${title}" across 2 consecutive weeks.`,
        tasks: [
          {
            title: isHealth
              ? "Complete 3 progressive sessions/week increasing volume by max 10% weekly"
              : `Complete 2 focused practice drills per week targeting core skill in "${title}"`,
            exercise: "Log each session's output (distance/duration/output) and recovery note.",
            resourceTitle: isHealth ? "NHS Couch to 5K / Fitness Plans" : "Coursera Personal Development",
            resourceUrl: isHealth
              ? "https://www.nhs.uk/live-well/exercise/"
              : `https://www.coursera.org/search?query=${q}`,
          },
          {
            title: "Run a mid-point checkpoint test and adjust weak bottlenecks",
            exercise: "Compare Week-3 numbers against Day-1 baseline and adjust next week's load.",
            resourceTitle: "Practical Self-Assessment Worksheet",
            resourceUrl: `https://www.google.com/search?q=${q}+training+plan`,
          },
        ],
      },
      {
        phase: "Phase 3 · Target Achievement & Maintenance",
        title: `Achieve "${title}" & lock in long-term routine`,
        whyThisOrder: "Completing a capstone challenge turns temporary effort into lasting identity.",
        measurableOutcome: `Hit the full target defined by "${title}" and establish a maintenance cadence.`,
        tasks: [
          {
            title: `Complete your target milestone test/event for "${title}"`,
            exercise: "Record your final result and celebrate/archive your completed goal.",
            resourceTitle: `Community Guides for ${title}`,
            resourceUrl: `https://www.youtube.com/results?search_query=${q}+advanced+tips`,
          },
        ],
      },
    ],
    tip: "Design your environment so starting takes under 2 minutes (lay out gear or materials the night before).",
  };
}

function buildGenericDomainLearningRoadmap(title, skillLevel, existingSkills) {
  const q = encodeURIComponent(title);
  return {
    overview: `${skillLevel} learning roadmap for "${title}" structured from essential prerequisites to applied exercises and real-world mastery.`,
    prerequisitesIntro: `Every subject has foundational vocabulary and mental models. Skipping prerequisites before studying "${title}" makes intermediate concepts feel arbitrary.`,
    prerequisites: [
      {
        concept: `Core Terminology & Foundational Principles behind "${title}"`,
        whyNeeded: `Gives you the mental anchors required to understand examples and problem statements in "${title}".`,
        alreadyCovered: skillLevel === "Advanced" || existingSkills.length > 4,
        resourceTitle: `Khan Academy / Wikipedia Overview: ${title}`,
        resourceUrl: `https://en.wikipedia.org/wiki/Special:Search?search=${q}`,
      },
      {
        concept: "Worked Concept Visualization",
        whyNeeded: "Seeing how parts interact visually prevents pure rote memorization.",
        alreadyCovered: skillLevel === "Advanced",
        resourceTitle: `YouTube Concept Explainer: ${title}`,
        resourceUrl: `https://www.youtube.com/results?search_query=${q}+explained+visually`,
      },
    ],
    milestones: [
      {
        phase: "Phase 1 · Prerequisite Foundations",
        title: `Understand building blocks needed for ${title}`,
        whyThisOrder: "Establishes the concepts that advanced rules in this topic depend on.",
        measurableOutcome: `Explain the core prerequisites of "${title}" in plain language without notes.`,
        tasks: [
          {
            title: `Read an introductory primer on the foundational concepts behind ${title}`,
            exercise: `Write a 1-page summary with 3 key definitions and 1 real-world analogy for ${title}.`,
            resourceTitle: "Britannica / Open Textbooks",
            resourceUrl: `https://www.britannica.com/search?query=${q}`,
          },
          {
            title: `Watch a step-by-step conceptual explanation of how ${title} works`,
            exercise: "Draw a diagram showing inputs, rules, and outputs of the core mechanism.",
            resourceTitle: "Khan Academy / CrashCourse Search",
            resourceUrl: `https://www.khanacademy.org/search?page_search_query=${q}`,
          },
        ],
      },
      {
        phase: "Phase 2 · Core Mechanics & Guided Practice",
        title: `Master core techniques & solve beginner exercises in ${title}`,
        whyThisOrder: "Active problem-solving exposes gaps that passive reading hides.",
        measurableOutcome: `Solve 5 beginner-to-intermediate exercises on ${title} accurately.`,
        tasks: [
          {
            title: `Work through 3 annotated examples of ${title} step by step`,
            exercise: "Cover the solution and reproduce each step independently.",
            resourceTitle: `MIT OCW / Open Courses for ${title}`,
            resourceUrl: `https://ocw.mit.edu/search/?q=${q}`,
          },
          {
            title: `Complete 5 practice problems covering common cases and edge cases of ${title}`,
            exercise: "Log every mistake in an error notebook and re-solve missed problems 48 hours later.",
            resourceTitle: "Coursera / Practice Exercises",
            resourceUrl: `https://www.coursera.org/search?query=${q}`,
          },
        ],
      },
      {
        phase: "Phase 3 · Applied Mastery",
        title: `Apply ${title} to complex scenarios & self-test`,
        whyThisOrder: "Combining multiple rules under realistic constraints confirms true mastery.",
        measurableOutcome: `Complete a mini capstone or mixed-topic test on ${title} with >= 80% accuracy.`,
        tasks: [
          {
            title: `Build a small practical artifact or solve 3 complex multi-step problems using ${title}`,
            exercise: "Teach the solution path aloud or upload it to your Learn notes.",
            resourceTitle: `Advanced Tutorials: ${title}`,
            resourceUrl: `https://www.youtube.com/results?search_query=${q}+advanced+problems`,
          },
        ],
      },
    ],
    tip: "After every study session, close your notes and write down 3 key ideas plus 1 worked example from memory.",
  };
}

export function generateGoalRoadmap({
  title,
  category = "Learning",
  skillLevel = "Beginner",
  existingSkills = [],
}) {
  const cleanTitle = String(title || "").trim();
  const lower = cleanTitle.toLowerCase();

  let raw;
  if (/array|arrays/.test(lower)) {
    raw = buildProgrammingArraysRoadmap(cleanTitle, skillLevel, existingSkills);
  } else if (
    category === "Financial" ||
    /save|saving|fund|invest|sip|budget|debt|loan|tax|credit|₹|rs|rupee|lakh/i.test(lower)
  ) {
    raw = buildFinancialRoadmap(cleanTitle, skillLevel);
  } else if (
    category === "Career" ||
    /job|intern|resume|interview|placement|career|switch|pm|product manager|promote/i.test(lower)
  ) {
    raw = buildCareerRoadmap(cleanTitle, skillLevel, existingSkills);
  } else if (
    category === "Health" ||
    category === "Personal" ||
    /run|5k|fit|gym|sleep|habit|meditat|read|book|speak|language|health/i.test(lower)
  ) {
    raw = buildHealthOrPersonalRoadmap(cleanTitle, category, skillLevel);
  } else if (
    /react|javascript|typescript|python|html|css|web|node|sql|git|docker|aws|ml|machine learning|data structure|algorithm|program|coding/i.test(
      lower
    )
  ) {
    raw = buildWebOrTechRoadmap(cleanTitle, skillLevel, existingSkills);
  } else {
    raw = buildGenericDomainLearningRoadmap(cleanTitle, skillLevel, existingSkills);
  }

  return withIds(raw, category);
}
