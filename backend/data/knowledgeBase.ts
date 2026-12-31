export interface KnowledgeBaseSection {
  id: string;
  category: string;
  title: string;
  summary: string;
  keywords: string[];
  content: string;
  sampleQuestions: string[];
}

export const KNOWLEDGE_BASE_SECTIONS: KnowledgeBaseSection[] = [
  {
    id: 'about',
    category: 'Organization',
    title: 'About Alumnx AI Labs',
    summary: 'Hyderabad-based AI training and applied-AI company founded in 2024 by Vijender Pochampally.',
    keywords: ['about', 'alumnx', 'hyderabad', 'company', 'mission', 'contact', 'email', 'phone', 'whatsapp', 'office', 'address', 'website', 'workshop', 'corporate', 'training'],
    sampleQuestions: [
      'What does Alumnx AI Labs do?',
      'Where is Alumnx AI Labs located and how can I contact them?',
    ],
    content: `Alumnx AI Labs ("Learn AI by building it. Get hired for it.") is a Hyderabad-based AI training and applied-AI company founded in 2024 by Vijender Pochampally (IIT Guwahati alumnus, 20+ years in technology).

Why We Exist & Core Belief:
After the generative AI boom, the market offered two extremes: technical bootcamps built only for developers, and executive seminars full of buzzwords without practical capability. Our belief: "To lead in the AI era you have to be a builder, not just a consumer of AI reports. True understanding comes from building, not from listening."

Core Principles:
- Builders, not just thinkers: every participant leaves with working AI solutions they built themselves, not slides.
- Taught by someone who ships: our instructor builds AI products today and teaches what he practises.
- Structure helps working professionals: daily live sessions, daily support, and daily assessments keep learners consistent.
- Outcomes you can show: what you build and can explain is what helps in interviews and on the job.

What Alumnx AI Labs Does:
1. Programs: Flagship AI FDE Accelerator (live 6-week program in two plans) and Personalised AI Mentorship for senior professionals.
2. FDE Talent Hunt: Individual challenge to build an AI agent (top 2 win paid internship, ranks 3-5 get personal referral from Vijender, every participant gets a certificate).
3. Applied AI projects: Working AI systems in vision, agents, RAG, automation, and quantitative finance.
4. Corporate AI training: Hands-on generative AI and agentic AI workshops for companies (executive awareness to developer upskilling), onsite in Hyderabad or online, built around the team's own tools and use cases.
5. Workshops and events: Hands-on workshops in Hyderabad and online on RAG, agents, MCP, Claude automations, and spec-driven development. Past event example: a 4-hour AI workshop for entrepreneurs and business leaders in Hyderabad on 28 Nov 2026.
6. Jobs board: Curated AI, data science, and software jobs from startups, corporates, and alumni networks at https://alumnx.com/jobs (with a Post a Job flow for recruiters).
7. Content: Practical guides on generative AI, agents, RAG, and AI careers at https://alumnx.com/blog.

Contact Details:
- Website: https://alumnx.com
- Jobs portal: https://alumnx.com/jobs
- Blog: https://alumnx.com/blog
- Talent Hunt page: https://alumnx.com/fde-talent-hunt
- Email: support@alumnx.com
- Phone / WhatsApp: +91 99490 14298
- Office: 5th Floor, CS Coworking Spaces, Whitefields, Kondapur, Hyderabad, Telangana 500084`,
  },
  {
    id: 'founder',
    category: 'Leadership',
    title: 'Founder & CEO: Vijender Pochampally',
    summary: 'Primary instructor of all programs with 20+ years in technology across TCS, Infosys, Deloitte, BuzzBoard, and HighRadius.',
    keywords: ['founder', 'ceo', 'vijender', 'pochampally', 'instructor', 'teacher', 'background', 'iit', 'guwahati', 'sibm', 'pune', 'agrigpt', 'linkedin', 'tcs', 'infosys', 'deloitte', 'buzzboard', 'highradius'],
    sampleQuestions: [
      'Who is the founder of Alumnx AI Labs?',
      'What is Vijender Pochampally’s background and role?',
    ],
    content: `Vijender Pochampally is the Founder and CEO of Alumnx AI Labs and the primary instructor of all programs.

Credentials:
- 20+ years in technology
- B.Tech from IIT Guwahati
- MBA from Symbiosis Institute of Business Management (SIBM), Pune
- LinkedIn: https://linkedin.com/in/vijenderp

Career Background:
Vijender's 20+ year career spans software engineering at TCS and Infosys, enterprise consulting at Deloitte, and leading Engineering and Data Science at high-growth product companies including BuzzBoard and HighRadius.
In 2024 he stepped away from a Director-level role to found Alumnx AI Labs after seeing a gap: people needed a place to actually build with AI, not just read about it. Since then he has shipped AI products including AgriGPT, run upskilling programs for corporate teams and working professionals, and designed the Alumnx programs from the ground up.

"He teaches what he practises, and practises what he teaches."

His Role in Every Program:
- Teaches the weekday evening live sessions in the AI FDE Accelerator.
- Hosts daily live sessions during the FDE Talent Hunt (8:30 to 9:00 PM IST).
- Personally supports deserving candidates with placement guidance, mock interviews, and referrals (as specified per plan).
- Mentors senior professionals one-on-one in the Personalised AI Mentorship program.
- Brings real-world context: actual wins, surprises, and mistakes from implementing AI.`,
  },
  {
    id: 'programs-fees',
    category: 'Programs & Fees',
    title: 'Programs Overview & Fee Structure',
    summary: 'AI FDE Accelerator (Standard ₹20,060 / Placement Support ₹25,000 incl. GST) and Personalised AI Mentorship (₹1,25,000).',
    keywords: ['program', 'course', 'fee', 'price', 'cost', 'gst', 'standard', 'placement', 'support', 'mentorship', 'comparison', 'plan', 'guarantee', 'referral'],
    sampleQuestions: [
      'What programs does Alumnx AI Labs offer and what are the fees?',
      'What is the difference between the Standard and Placement Support plans?',
    ],
    content: `Alumnx AI Labs runs three offerings across two flagship programs:

1. AI FDE Accelerator (Standard)
- Who it is for: Engineers with 1 to 8 years of experience moving into AI and FDE roles. No prior AI experience needed, but you should be comfortable programming.
- Fee: ₹20,060 incl. GST (₹17,000 + 18% GST)

2. AI FDE Accelerator with Placement Support
- Who it is for: Everything in Standard, plus placement training, mock interviews, and Vijender's placement support for deserving candidates.
- Fee: ₹25,000 incl. GST (₹21,186 + 18% GST)

Plan Comparison (AI FDE Accelerator):
- Full 6-week curriculum and live sessions: Standard (Yes) | With Placement Support (Yes)
- Daily self-paced videos and TA support: Standard (Yes) | With Placement Support (Yes)
- Saturday sessions and the AI Orchard Agent project, with certificate: Standard (Yes) | With Placement Support (Yes)
- Daily assessment and interview prep: Standard (Yes) | With Placement Support (Yes)
- Placement training and mock interviews: Standard (No) | With Placement Support (Yes)
- Placement support from Vijender for deserving candidates: Standard (No) | With Placement Support (Yes)
- Personal referral from Vijender for the top 10 graduates: Standard (Yes) | With Placement Support (Yes)

Honest Note on Jobs:
"We do not guarantee a job. What we do guarantee is the work: you leave with real projects you built and can explain, and the support above to get them in front of the right people."

3. Personalised AI Mentorship for Senior Professionals
- Who it is for: Senior professionals (CXOs, VPs, heads of departments, business unit leaders, senior managers) who want one-on-one guidance on AI in their role and organisation. No prior AI or technical experience needed.
- Fee: ₹1,25,000 per participant (₹1,05,932 + 18% GST)
- Cohort Limit: Application-only, limited to 5 leaders per cohort.
- Support Duration: 6 months priority support over WhatsApp and email.`,
  },
  {
    id: 'accelerator-schedule',
    category: 'Cohorts & Schedule',
    title: 'AI FDE Accelerator: Cohort Dates & Weekly Schedule',
    summary: 'Next cohort runs 18 Jan to 26 Feb 2027 (6 weeks, live) with Demo Day on Saturday, 27 Feb 2027.',
    keywords: ['cohort', 'date', 'start', 'next', 'schedule', 'timing', 'ist', 'saturday', 'demo day', 'january', 'february', '2027', 'ta support', 'hours', 'commitment', 'duration', '6 weeks'],
    sampleQuestions: [
      'When is the next AI FDE Accelerator cohort and what is the weekly schedule?',
      'How many hours per week should I plan for the Accelerator?',
    ],
    content: `AI FDE Accelerator — Cohort & Schedule Details:
- Cohort Dates: 18 January 2027 to 26 February 2027 (6 weeks, live)
- Demo Day: Saturday, 27 February 2027
- Weekly Time Commitment: Plan for about 4 to 5 hours per weekday, including self-paced videos.

Weekly Schedule (All times IST):
- Every day: Short self-paced videos on the day's topic, so you can learn at your own time.
- Mon to Fri, 7:30 to 8:00 PM IST: Daily assessment and interview prep.
- Mon to Fri, 9:00 to 10:00 PM IST: Live session with Vijender (core AI topic, concepts plus hands-on practicals).
- Mon to Fri, 11:00 AM to 1:00 PM IST and 5:00 to 7:00 PM IST: TA support for doubts and debugging.
- Saturday, 11:00 AM to 4:00 PM IST: Hands-on project session building the AI Orchard Agent (an AI agent with computer vision) across the six Saturdays.`,
  },
  {
    id: 'accelerator-curriculum',
    category: 'Curriculum',
    title: 'AI FDE Accelerator: 6-Week Curriculum & Outcomes',
    summary: 'Week-by-week syllabus covering LLM APIs, Agents, Multi-Agent Systems, RAG, Enterprise Knowledge Systems, and MCP.',
    keywords: ['curriculum', 'syllabus', 'week', 'week 1', 'week 2', 'week 3', 'week 4', 'week 5', 'week 6', 'rag', 'mcp', 'langchain', 'langgraph', 'crewai', 'google adk', 'agno', 'langsmith', 'ragas', 'orchard', 'project', 'capstone', 'ecommerce', 'pet store', 'security', 'evals', 'sdd'],
    sampleQuestions: [
      'Can you share the 6-week curriculum for the AI FDE Accelerator?',
      'What projects do learners build in the Accelerator?',
    ],
    content: `AI FDE Accelerator — Week-by-Week Curriculum:

Week 1 — Generative AI & LLM Foundations (Jan 18–22, 2027)
- Topics: What is AI FDE Role? Key expectations of an AI FDE in industry; AI & LLM Foundations; Underlying architecture of LLMs; Build a GenAI application using LLM APIs; Build and deploy a Chatbot powered by LLM APIs.
- Weekly Project: The eCommerce Chatbot.
- Saturday: AI Orchard Agent — project kickoff, agent architecture, and simulator setup.

Week 2 — Building AI Agents (Jan 25–29, 2027)
- Topics: AI Agents vs Agentic AI Applications; Agent Frameworks (LangChain, LangGraph); Agent Frameworks (CrewAI, Google ADK, Agno); Agent Observability (LangSmith); Agent Evals.
- Weekly Project: The Pet Store WhatsApp Agent.
- Saturday: AI Orchard Agent — camera data collection for the computer vision (fruit-detection) model.

Week 3 — Agentic Applications in Production (Feb 1–5, 2027)
- Topics: Agent Memory & Deploy your AI Agent; Multi-Agent applications; AI Coding Agents (Harness Engineering & Loop Engineering); Spec Driven Development (SDD); AI Security and Guardrails.
- Weekly Project: The Agentic App.
- Saturday: AI Orchard Agent — mission-planner agent runs a survey in the simulator, with a human approval step.

Week 4 — Retrieval-Augmented Generation / RAG (Feb 8–12, 2027)
- Topics: RAG foundations; Vector embeddings & Vector Databases; Multi Modal RAG & embedding models; RAG chunking strategies; RAG with persistent memory & deployment.
- Weekly Project: The RAG Chatbot.
- Saturday: AI Orchard Agent — harvest knowledge base and computer vision (fruit-detection) model.

Week 5 — Enterprise Knowledge Systems (Feb 15–19, 2027)
- Topics: RAG Evals (Ragas); RAG Observability; Advanced / Graph / Agentic RAG; Hybrid RAG pipeline; Security in RAG applications.
- Weekly Project: The Knowledge Base.
- Saturday: AI Orchard Agent — evaluate the harvest knowledge base, full agent run in simulator.

Week 6 — Tool Integration with MCP (Feb 22–26, 2027)
- Topics: Model Context Protocol (MCP) basics; Build a local MCP Server & connect to Claude; Build & deploy a remote MCP Server; Connecting AI Agents with MCP Servers; Secure your MCP Server.
- Weekly Project: The MCP Toolbox.
- Saturday (Demo Day, Feb 27, 2027): AI Orchard Agent plans a survey of a farm, finds ripe fruit, and produces the harvest report.

What You Will Be Able to Do:
- Build and deploy GenAI applications and chatbots on the Gemini, Claude, and OpenAI APIs.
- Design AI agents with LangChain, LangGraph, CrewAI, Google ADK, and Agno, with observability (LangSmith) and evals (Ragas).
- Ship multi-agent applications with memory, guardrails, and security using Spec Driven Development with AI coding agents.
- Build RAG systems with vector databases, chunking strategies, hybrid/graph/agentic RAG, and evaluate/secure them.
- Build local and remote MCP servers, connect agents to them, and secure them.
- Explain your design decisions clearly — the skill interviews and customers test.`,
  },
  {
    id: 'senior-mentorship',
    category: 'Programs & Fees',
    title: 'Personalised AI Mentorship for Senior Professionals',
    summary: 'Application-only 1-on-1 mentorship with Vijender for CXOs, VPs, and senior leaders. Limited to 5 leaders per cohort.',
    keywords: ['senior', 'mentorship', 'cxo', 'vp', 'leader', 'manager', 'executive', '1-on-1', 'one-on-one', '1,25,000', '5 leaders', '6 months', 'roadmap'],
    sampleQuestions: [
      'What is included in the Personalised AI Mentorship for senior professionals?',
    ],
    content: `Personalised AI Mentorship for Senior Professionals:
An application-only program for senior professionals who want one-on-one guidance from Vijender on using AI in their role and organisation.
- Fee: ₹1,25,000 per participant (₹1,05,932 + 18% GST)
- Cohort size: Limited to 5 leaders per cohort, by application
- Support: 6 months priority support over WhatsApp and email

What Is Included:
- Personalised one-on-one mentorship sessions with Vijender.
- A bespoke AI implementation roadmap for your organisation.
- Warm referrals and introductions to CXOs, founders, and investors.
- Priority support over WhatsApp and email for 6 months.
- Career and personal brand guidance for AI thought leadership.

Who It Is For:
CXOs, VPs, heads of departments, business unit leaders, and senior managers across any function or industry who need to move from AI-curious to AI-confident. No prior AI or technical experience is needed — everything is explained in business language.`,
  },
  {
    id: 'career-advice',
    category: 'Career Guidance',
    title: 'AI & ML Career Advice & FDE Roadmap',
    summary: 'Role comparisons (AI Engineer, ML Engineer, Data Scientist, FDE), 7-step engineering roadmap, interview tips, and common mistakes.',
    keywords: ['career', 'advice', 'roadmap', 'fde', 'forward deployed', 'ai engineer', 'ml engineer', 'data scientist', 'interview', 'mistake', 'fresher', 'student', 'role', 'rag vs fine-tuning', 'transition'],
    sampleQuestions: [
      'What is a Forward Deployed Engineer (FDE) and how does it compare to an AI Engineer?',
      'What is the recommended roadmap for software engineers moving into AI?',
    ],
    content: `AI & ML Career Advice (General guidance, not a promise of any outcome):

Role Comparison:
- AI Engineer: Builds applications on top of existing models (chatbots, agents, RAG, tool integrations). Tools: LLM APIs, LangChain/LangGraph, vector databases, MCP, Python, cloud.
- ML Engineer: Trains, optimises, and deploys ML models at scale. Tools: PyTorch/TensorFlow, MLOps, data pipelines, model serving.
- Data Scientist: Analyses data, builds statistical and predictive models to inform decisions. Tools: Python, SQL, statistics, notebooks, visualisation.
- Forward Deployed Engineer (FDE): Software engineer who builds and deploys AI inside a customer's real workflows and systems. Uses everything an AI engineer uses, plus customer communication and delivery.

Which to aim for: For software engineers, the fastest path is usually AI Engineer, and from there into FDE or solutions roles.

7-Step Practical Roadmap for Software Engineers:
1. Get comfortable with LLM APIs (tokens, context windows, prompting, structured outputs).
2. Learn RAG (embeddings, vector DBs, chunking, retrieval).
3. Learn agents and tool calling (agents vs workflows, frameworks, memory, when NOT to use an agent).
4. Learn evaluation, observability, and security (evals, tracing, guardrails, prompt-injection defence).
5. Learn MCP and integrations (connect agents to real tools and data sources).
6. Deploy everything (a deployed link beats a notebook).
7. Build a portfolio and write about it (2–3 solid projects with clear READMEs).

Projects That Get Noticed: Solve a real problem, show the whole system (not just a prompt), include evidence (even 30 test questions), be deployed with a demo video & README, and show variety (agent + RAG + vision/data).

Learning While Working Full Time: Fix a daily 60–90 minute schedule, learn by shipping, use live sessions/deadlines, apply AI to automate a task at work, and learn in public (LinkedIn/GitHub).

Common Mistakes to Avoid: Tutorial hopping; skipping evaluation; chasing every new framework; treating RAG and fine-tuning as the same (RAG adds knowledge at query time, fine-tuning changes model behaviour); ignoring security (prompt injection & data leakage); waiting until you feel ready.

Advice by Career Stage:
- Students & freshers: Strong programming/fundamentals, 1–2 deployed projects, visible GitHub, internships/open source.
- Early-career engineers (1–3 yrs): Move quickly from tutorials to deployed projects; pair work with AI; target AI engineer or associate FDE roles.
- Mid & senior engineers (4–8+ yrs): Add LLM, agent, RAG, and MCP skills; target FDE, solutions, and AI lead roles.
- Senior leaders & managers: Learn enough to evaluate proposals, challenge vendors, and build a small working solution yourself.`,
  },
  {
    id: 'projects',
    category: 'Applied AI Projects',
    title: 'Applied AI Projects Built by Alumnx AI Labs',
    summary: 'Five real-world systems spanning WhatsApp agents, RAG over PDFs, algorithmic trading, computer vision, and autonomous drones.',
    keywords: ['project', 'applied', 'pet', 'vet', 'clinic', 'research', 'pdf', 'trading', 'backtesting', 'capacitor', 'conveyor', 'drone', 'solar', 'farm', 'yield', 'orchard', 'vision'],
    sampleQuestions: [
      'What real-world AI projects has the Alumnx AI Labs team built?',
    ],
    content: `Real Applied AI Systems Built by the Alumnx AI Labs Team:
1. WhatsApp agent for a pet vet clinic (Conversational agents, image understanding): Answers common questions, accepts pet photos (rash, wound, swollen paw), schedules appointments, and hands off to a real human agent when needed. Same pattern taught in Week 2.
2. Research Q&A over hundreds of PDFs (RAG): Ingests large paper libraries, chunks/embeds into a vector database, answers in plain language grounded in source passages with evaluation of retrieval quality and faithfulness. Same skills taught in Weeks 4–5.
3. Algorithmic trading — rule-based screening & backtesting (Quantitative finance, Python): Screens stocks against rules (e.g., momentum or mean-reversion) and back-tests on historical data including costs. Note: Research and education project, not investment advice.
4. Capacitor label checking and counting on a conveyor belt (Computer vision, hardware + software fusion): Reads and verifies capacitor labels in real time on a factory conveyor belt and counts units entering boxes to catch mislabelled parts early.
5. Autonomous solar-powered drone for farm yield detection (Computer vision, autonomy, robotics): Surveys a farm, detects and counts crops, estimates expected yield, extending to autonomous exploration and solar endurance. A smaller version is the AI Orchard Agent capstone built every Saturday in the Accelerator.`,
  },
  {
    id: 'success-stories',
    category: 'Success Stories',
    title: 'Alumni Success Stories',
    summary: 'Nine documented alumni outcomes across DataBeat, SuperPe, EPAM, Tradl AI, Pi-Labs, GlobalData, and GATE IITs.',
    keywords: ['success', 'story', 'stories', 'alumni', 'review', 'testimonial', 'placed', 'placement', 'salary', 'lpa', 'deepanshu', 'sravan', 'sai santhosh', 'sowjanya', 'naveen', 'vamsi', 'vishal', 'ramu', 'saathvik', 'epam', 'tradl', 'databeat', 'pi-labs', 'globaldata', 'gate'],
    sampleQuestions: [
      'Can you share some alumni success stories from Alumnx AI Labs?',
    ],
    content: `Alumni Success Stories (Individual outcomes and not a guarantee of results):
1. Deepanshu Sonwane — Artificial Intelligence Engineer, DataBeat: "The daily structure and hands-on projects gave me the skills to build real AI systems, and helped me move into an AI Engineer role."
2. Sravan Kumar Potharaju — SDE 1, SuperPe Marketplace Private Limited: "Learning with live sessions and daily assessments kept me consistent, and the practical focus helped me land my SDE role."
3. Sai Santhosh Mandava — SDE, EPAM: "The program covered what the industry actually uses, from fundamentals to building and shipping projects. It prepared me well for my role at EPAM."
4. Sowjanya — GenAI Architect: "The program gave me a complete picture of how AI systems are built end-to-end, from prompt engineering to production APIs. I transitioned into a GenAI Architect role within months."
5. Naveen Hemanth — Frontend Developer, Tradl AI (7.2 LPA): "Placed at Tradl with 7.2 LPA while I was still in engineering. The program gave me real skills I could show on Day 1."
6. Vamsi Vardhan — Full Stack AI Engineer, Tradl: "The 5-week structure covering AI, React, Python and FastAPI together was unlike anything else. I built a production app and landed the role."
7. Vishal Pund — AI Engineer, Pi-Labs: "This program is structured exactly the way industry works: AI with real tools, a real backend, and a real frontend. Pi-Labs hired me because I could ship from Day 1."
8. Ramu Nukavarapu — Python Developer, GlobalData Plc: "I'd tried learning Python before but never finished anything real. The daily structure of videos, live sessions and an assessment every evening kept me consistent and I landed at GlobalData."
9. Saathvik Sheerla — GATE Qualifier (CSE at IIT Hyderabad and IIT Madras): "Cracked GATE and landed opportunities in CSE at IIT Hyderabad and CSE at IIT Madras. The structured daily learning and assessment sessions were key to my preparation."

What these stories have in common: Daily structure, hands-on projects they could show and explain in interviews, and industry tools hiring teams actually use.`,
  },
  {
    id: 'talent-hunt',
    category: 'FDE Talent Hunt',
    title: 'AI FDE Talent Hunt: Dates, Prizes, Rules & Evaluation',
    summary: 'Solo AI agent challenge (29 Dec 2026 – 3 Jan 2027). Top 2 win paid 2-month FDE internship; ranks 3–5 get referrals; all get certificates.',
    keywords: ['talent hunt', 'hackathon', 'challenge', 'deadline', 'prize', 'winner', 'internship', 'certificate', 'eligibility', 'submit', 'deliverables', 'form', 'architecture', 'rubric', 'points', 'evaluation', 'rules', 'mcp', 'post_job', 'dec 29', 'jan 3', 'jan 7', 'jan 8', '2026', '2027'],
    sampleQuestions: [
      'What are the prizes, dates, and submission requirements for the AI FDE Talent Hunt?',
      'How is the AI FDE Talent Hunt evaluated?',
    ],
    content: `AI FDE Talent Hunt — Complete Guide:
- Participation: Solo (individual challenge)
- Eligibility: Open to graduates of 2026 or earlier
- Starts: Tuesday, 29 December 2026, 11:00 AM IST
- Architecture Form Deadline: 2 January 2027 (eligible participants receive Gemini API credits) — https://forms.gle/6LDgVJLk9NKWiH869
- Final Submission Deadline: Sunday, 3 January 2027, 23:59:59 IST — https://forms.gle/qhPwLFgRcu87NuwNA
- Results Announcement: 7 January 2027
- Internship Starts: 8 January 2027
- WhatsApp Community: https://chat.whatsapp.com/IqvSbIIn3sbDHO5sHVXFPJ
- Details Page: https://alumnx.com/fde-talent-hunt

Prizes:
- Top 2 (Ranks 1 & 2): Paid 2-month FDE internship at Alumnx AI Labs.
- Next 3 (Ranks 3, 4 & 5): Personal referral from Vijender for FDE and AI Engineer roles.
- Top 10: Interview call.
- Every participant: Certificate.

Live Sessions & Mentoring:
Daily live sessions with Vijender from 8:30 to 9:00 PM IST (meeting link shared in the WhatsApp group), plus FDE career counselling and doubt resolution.

Mandatory Deliverables (before 3 Jan 2027, 23:59:59 IST):
1. GitHub repository URL (public, or add Alumnx as collaborator if private) with README explaining how to run it.
2. Deployed application URL (live link evaluators can open and test).
3. Explanation video (2 to 3 minutes walkthrough).

Evaluation Criteria (100 points total):
- Working product: 30 points
- Answer and job-match quality: 25 points
- Technical decisions: 20 points
- Architecture, video and explanation: 15 points
- Cost and security: 10 points

Project Scopes (all Must Have):
- Scope 1: Knowledge-based conversational agent with multi-turn memory, strict KB grounding, and token/cost tracking (query + conversation + stage-wise).
- Scope 2: Resume upload (PDF/Word), skill/experience analysis, and job recommendations via Alumnx Jobs MCP.
- Scope 3: Analytics dashboard with question categories, human feedback (Happy / Neutral / Not happy), AI-evaluated sentiment (clearly differentiated), tokens/costs, and conversation-level analytics.

Key Rules:
- Test only with your own resume or a made-up one (do not upload anyone else's).
- Keep API keys and your personal MCP URL in environment variables — never commit them to code, GitHub, or show them in the demo video.
- Jobs portal MCP: ONLY search for jobs using search_jobs_by_keyword and search_jobs_by_resume. Do NOT use the post_job tool.`,
  },
  {
    id: 'mcp-guide',
    category: 'Jobs & MCP',
    title: 'Alumnx Jobs Portal & MCP Integration Guide',
    summary: 'How to connect an AI agent to the Alumnx Jobs MCP server using read-only search tools.',
    keywords: ['mcp', 'model context protocol', 'jobs portal', 'connect', 'search_jobs_by_keyword', 'search_jobs_by_resume', 'claude', 'post_job', 'api.alumnx.com'],
    sampleQuestions: [
      'How do I connect to the Alumnx Jobs MCP server?',
    ],
    content: `Alumnx Jobs Portal & MCP Quick Guide:
1. Open https://alumnx.com/jobs and sign in with Google.
2. On the top-right, click "Connect through MCP".
3. Copy your personal MCP server URL (format: https://api.alumnx.com/mcp/xxxx). Keep it private in environment variables (ALUMNX_MCP_URL).
4. Available read-only search tools:
   - search_jobs_by_keyword: Searches for a word or short phrase in job titles and descriptions.
   - search_jobs_by_resume: Finds jobs matching the skills in a resume.
5. Safety Rule: NEVER call the post_job tool because it creates a real submission on the live jobs portal.`,
  },
];

export function getFullKnowledgeBaseText(): string {
  return KNOWLEDGE_BASE_SECTIONS.map(
    (s) => `### [${s.id}] ${s.title} (${s.category})\n${s.content}`
  ).join('\n\n---\n\n');
}

export function retrieveRelevantSections(query: string, topK = 5): KnowledgeBaseSection[] {
  const normalized = query.toLowerCase();
  const terms = normalized
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);

  const scored = KNOWLEDGE_BASE_SECTIONS.map((section) => {
    let score = 0;
    const haystack = `${section.title} ${section.summary} ${section.keywords.join(' ')} ${section.content}`.toLowerCase();

    for (const kw of section.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += 6;
      }
    }
    for (const term of terms) {
      if (section.title.toLowerCase().includes(term)) score += 3;
      if (section.keywords.some((k) => k.toLowerCase().includes(term))) score += 2.5;
      if (haystack.includes(term)) score += 1;
    }
    return { section, score };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const top = sorted.slice(0, topK).filter((x) => x.score > 0);

  if (top.length === 0) {
    // Include core overview sections so agent can accurately say if something is missing
    return KNOWLEDGE_BASE_SECTIONS.slice(0, 3);
  }
  return top.map((x) => x.section);
}
