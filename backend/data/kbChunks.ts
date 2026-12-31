export interface KnowledgeChunk {
  id: string;
  headingPath: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
  isOverview?: boolean;
}

// Heading-path chunked Knowledge Base (~34 focused chunks, ~200–450 tokens each)
// Table headers stay attached to their rows. Every curriculum week, applied AI project,
// and alumni success story lives in its own chunk so facts stay tightly grouped.
export const KNOWLEDGE_CHUNKS: KnowledgeChunk[] = [
  // === Overview & Organization ===
  {
    id: 'org-about',
    headingPath: 'Alumnx AI Labs > About Us',
    category: 'Organization',
    title: 'About Alumnx AI Labs',
    isOverview: true,
    keywords: ['alumnx', 'about', 'hyderabad', 'company', 'mission', 'belief', 'builders', '2024', 'tagline'],
    content: `Alumnx AI Labs — "Learn AI by building it. Get hired for it."
Hyderabad-based AI training and applied-AI company founded in 2024 by Vijender Pochampally (IIT Guwahati alumnus, 20+ years in technology).
Belief: To lead in the AI era you have to be a builder, not just a consumer of AI reports. True understanding comes from building, not from listening.
Core principles: Builders, not just thinkers; Taught by someone who ships; Structure helps working professionals (daily live sessions, support, and assessments); Outcomes you can show.`,
  },
  {
    id: 'org-what-we-do',
    headingPath: 'Alumnx AI Labs > What We Do',
    category: 'Organization',
    title: 'What Alumnx AI Labs Offers (Overview)',
    isOverview: true,
    keywords: ['programs', 'courses', 'what do you offer', 'services', 'workshops', 'corporate', 'training', 'jobs board', 'blog', 'overview'],
    content: `Area | What it is
Programs | Flagship AI FDE Accelerator (live 6-week program in Standard & Placement Support plans) and Personalised AI Mentorship for senior professionals.
FDE Talent Hunt | Individual AI agent challenge. Top 2 win paid 2-month internship; ranks 3–5 get personal referral from Vijender; every participant gets a certificate.
Applied AI projects | Working AI systems in vision, agents, RAG, automation, and quantitative finance.
Corporate AI training | Hands-on GenAI and agentic AI workshops for companies (onsite in Hyderabad or online), customized to the team's tools and use cases.
Workshops and events | Hands-on sessions on RAG, agents, MCP, Claude automations, and spec-driven development (e.g., 4-hour AI workshop for business leaders in Hyderabad on 28 Nov 2026).
Jobs board | Curated AI, data science, and software jobs at https://alumnx.com/jobs.
Content | Practical guides on GenAI, agents, RAG, and AI careers at https://alumnx.com/blog.`,
  },
  {
    id: 'org-contact',
    headingPath: 'Alumnx AI Labs > Contact & Location',
    category: 'Organization',
    title: 'Contact Information & Office Address',
    keywords: ['contact', 'email', 'phone', 'whatsapp', 'support', 'address', 'office', 'kondapur', 'hyderabad', 'website', 'link'],
    content: `Channel | Details
Website | https://alumnx.com
Jobs Portal | https://alumnx.com/jobs
Blog | https://alumnx.com/blog
Talent Hunt Page | https://alumnx.com/fde-talent-hunt
Email | support@alumnx.com
Phone / WhatsApp | +91 99490 14298
Office | 5th Floor, CS Coworking Spaces, Whitefields, Kondapur, Hyderabad, Telangana 500084`,
  },

  // === Founder ===
  {
    id: 'founder-bio',
    headingPath: 'Leadership > Vijender Pochampally > Background',
    category: 'Leadership',
    title: 'Founder & CEO: Vijender Pochampally',
    keywords: ['founder', 'ceo', 'vijender', 'pochampally', 'iit guwahati', 'sibm', 'pune', 'tcs', 'infosys', 'deloitte', 'buzzboard', 'highradius', 'agrigpt', 'linkedin'],
    content: `Vijender Pochampally is Founder & CEO of Alumnx AI Labs and primary instructor of all programs.
Credentials: 20+ years in technology | B.Tech from IIT Guwahati | MBA from Symbiosis Institute of Business Management (SIBM), Pune.
Career: Software engineering at TCS and Infosys, enterprise consulting at Deloitte, Engineering & Data Science leadership at BuzzBoard and HighRadius. Stepped away from a Director-level role in 2024 to found Alumnx AI Labs. Has shipped AI products including AgriGPT.
LinkedIn: https://linkedin.com/in/vijenderp`,
  },
  {
    id: 'founder-role',
    headingPath: 'Leadership > Vijender Pochampally > Role in Programs',
    category: 'Leadership',
    title: 'Vijender’s Role in Every Program',
    keywords: ['vijender', 'teach', 'live session', 'mentorship', 'placement', 'mock interview', 'referral', 'instructor'],
    content: `Vijender teaches the weekday evening live sessions (Mon–Fri, 9–10 PM IST) in the AI FDE Accelerator, hosts daily FDE Talent Hunt live sessions (8:30–9:00 PM IST), personally mentors senior leaders 1-on-1 in Personalised AI Mentorship, and supports deserving candidates with placement guidance, mock interviews, and referrals.`,
  },

  // === Programs, Fees & Plan Comparison ===
  {
    id: 'programs-fees',
    headingPath: 'Programs & Curriculum > Offerings & Fees',
    category: 'Programs & Fees',
    title: 'Programs & Fee Structure Table',
    isOverview: true,
    keywords: ['program', 'fee', 'price', 'cost', 'gst', '20060', '20,060', '25000', '25,000', '125000', '1,25,000', 'accelerator', 'mentorship', 'standard', 'placement'],
    content: `Program | Who it is for | Fee (per participant)
AI FDE Accelerator (Standard) | Engineers with 1 to 8 years of experience moving into AI and FDE roles (no prior AI experience needed, comfortable programming required) | ₹20,060 incl. GST (₹17,000 + 18% GST)
AI FDE Accelerator with Placement Support | Everything in Standard, plus placement training, mock interviews, and Vijender's placement support for deserving candidates | ₹25,000 incl. GST (₹21,186 + 18% GST)
Personalised AI Mentorship | Senior professionals (CXOs, VPs, department heads, managers) wanting 1-on-1 guidance on AI | ₹1,25,000 (₹1,05,932 + 18% GST)`,
  },
  {
    id: 'programs-plan-comparison',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Plan Comparison',
    category: 'Programs & Fees',
    title: 'Standard vs. Placement Support Comparison',
    keywords: ['compare', 'difference', 'standard', 'placement support', 'mock interview', 'referral', 'top 10', 'guarantee', 'job guarantee'],
    content: `Feature | Standard (₹20,060 incl. GST) | With Placement Support (₹25,000 incl. GST)
Full 6-week curriculum and live sessions | Yes | Yes
Daily self-paced videos and TA support | Yes | Yes
Saturday sessions & AI Orchard Agent project with certificate | Yes | Yes
Daily assessment and interview prep | Yes | Yes
Placement training and mock interviews | No | Yes
Placement support from Vijender for deserving candidates | No | Yes
Personal referral from Vijender for the top 10 graduates | Yes | Yes

Honest note on jobs: We do not guarantee a job. We guarantee the work: you leave with real projects you built and can explain, plus the support above.`,
  },
  {
    id: 'accelerator-schedule',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Cohort & Schedule',
    category: 'Cohorts & Schedule',
    title: 'AI FDE Accelerator Cohort Dates & Weekly Schedule',
    keywords: ['cohort', 'dates', 'next', 'schedule', 'timing', 'ist', 'jan 18', '18 jan', 'feb 26', 'feb 27', 'demo day', 'ta support', 'hours', 'commitment', '6 weeks'],
    content: `Cohort Dates: 18 January 2027 to 26 February 2027 (6 weeks, live) | Demo Day: Saturday, 27 February 2027 | Time Commitment: ~4 to 5 hours per weekday (including self-paced videos).

When (IST) | What happens
Every day | Short self-paced videos on the day's topic
Mon to Fri, 7:30 to 8:00 PM | Daily assessment and interview prep
Mon to Fri, 9:00 to 10:00 PM | Live session with Vijender (core topic + hands-on practicals)
Mon to Fri, 11:00 AM–1:00 PM & 5:00–7:00 PM | TA support for doubts and debugging
Saturday, 11:00 AM to 4:00 PM | Hands-on project session building the AI Orchard Agent capstone`,
  },
  {
    id: 'accelerator-outcomes',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Learning Outcomes',
    category: 'Curriculum',
    title: 'What You Will Be Able to Build & Do',
    keywords: ['outcomes', 'skills', 'tools', 'gemini', 'claude', 'openai', 'langchain', 'langgraph', 'crewai', 'google adk', 'agno', 'langsmith', 'ragas', 'mcp', 'rag'],
    content: `Graduates of the AI FDE Accelerator will be able to:
- Build and deploy GenAI apps and chatbots on Gemini, Claude, and OpenAI APIs.
- Design AI agents with LangChain, LangGraph, CrewAI, Google ADK, and Agno, plus observability (LangSmith) and evals (Ragas).
- Ship multi-agent apps with memory, guardrails, and security using Spec Driven Development (SDD).
- Build RAG systems with vector DBs, chunking strategies, hybrid/graph/agentic RAG, evaluation, and security.
- Build, connect, and secure local and remote MCP servers.
- Clearly explain architectural and design decisions in customer calls and interviews.`,
  },

  // === 6 Separate Curriculum Week Chunks ===
  {
    id: 'curriculum-week-1',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 1',
    category: 'Curriculum',
    title: 'Week 1: Generative AI & LLM Foundations (Jan 18–22, 2027)',
    keywords: ['week 1', 'curriculum', 'jan 18', 'llm', 'foundations', 'ecommerce chatbot', 'orchard'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 1 | Jan 18–22, 2027 | Generative AI & LLM Foundations | AI FDE role expectations; AI & LLM foundations; underlying LLM architecture; build a GenAI app with LLM APIs; build and deploy a chatbot | Weekly: The eCommerce Chatbot. Sat: AI Orchard Agent kickoff, architecture & simulator setup.`,
  },
  {
    id: 'curriculum-week-2',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 2',
    category: 'Curriculum',
    title: 'Week 2: Building AI Agents (Jan 25–29, 2027)',
    keywords: ['week 2', 'curriculum', 'jan 25', 'agents', 'langchain', 'langgraph', 'crewai', 'google adk', 'agno', 'langsmith', 'pet store', 'whatsapp agent'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 2 | Jan 25–29, 2027 | Building AI Agents | AI Agents vs Agentic AI; LangChain & LangGraph; CrewAI, Google ADK & Agno; Agent Observability (LangSmith); Agent Evals | Weekly: The Pet Store WhatsApp Agent. Sat: AI Orchard Agent camera data collection for fruit-detection CV model.`,
  },
  {
    id: 'curriculum-week-3',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 3',
    category: 'Curriculum',
    title: 'Week 3: Agentic Applications in Production (Feb 1–5, 2027)',
    keywords: ['week 3', 'curriculum', 'feb 1', 'memory', 'multi-agent', 'sdd', 'spec driven', 'guardrails', 'security', 'harness engineering'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 3 | Feb 1–5, 2027 | Agentic Applications in Production | Agent memory & deployment; multi-agent applications; AI coding agents (Harness & Loop Engineering); Spec Driven Development (SDD); AI security & guardrails | Weekly: The Agentic App. Sat: AI Orchard Agent mission-planner runs simulator survey with human approval step.`,
  },
  {
    id: 'curriculum-week-4',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 4',
    category: 'Curriculum',
    title: 'Week 4: Retrieval-Augmented Generation (Feb 8–12, 2027)',
    keywords: ['week 4', 'curriculum', 'feb 8', 'rag', 'embeddings', 'vector database', 'chunking', 'multimodal rag', 'rag chatbot'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 4 | Feb 8–12, 2027 | Retrieval-Augmented Generation (RAG) | RAG foundations; vector embeddings & vector databases; Multi-Modal RAG; chunking strategies; RAG with persistent memory & deployment | Weekly: The RAG Chatbot. Sat: AI Orchard Agent harvest knowledge base and fruit-detection CV model.`,
  },
  {
    id: 'curriculum-week-5',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 5',
    category: 'Curriculum',
    title: 'Week 5: Enterprise Knowledge Systems (Feb 15–19, 2027)',
    keywords: ['week 5', 'curriculum', 'feb 15', 'ragas', 'rag evals', 'graph rag', 'agentic rag', 'hybrid rag', 'observability', 'security'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 5 | Feb 15–19, 2027 | Enterprise Knowledge Systems | RAG evals (Ragas); RAG observability; Advanced / Graph / Agentic RAG; Hybrid RAG pipeline; Security in RAG applications | Weekly: The Knowledge Base. Sat: Evaluate harvest knowledge base & full agent run in simulator.`,
  },
  {
    id: 'curriculum-week-6',
    headingPath: 'Programs & Curriculum > AI FDE Accelerator > Week 6',
    category: 'Curriculum',
    title: 'Week 6: Tool Integration with MCP (Feb 22–26, 2027)',
    keywords: ['week 6', 'curriculum', 'feb 22', 'mcp', 'model context protocol', 'remote mcp', 'claude', 'demo day', 'feb 27'],
    content: `Week | Dates | Theme | Topics | Weekly & Saturday Project
Week 6 | Feb 22–26, 2027 | Tool Integration with MCP | MCP basics; build local MCP server & connect to Claude; build & deploy remote MCP server; connect AI agents to MCP servers; secure MCP server | Weekly: The MCP Toolbox. Sat Demo Day (Feb 27, 2027): AI Orchard Agent surveys farm, finds ripe fruit, produces harvest report.`,
  },

  // === Senior Mentorship ===
  {
    id: 'senior-mentorship',
    headingPath: 'Programs & Curriculum > Personalised AI Mentorship',
    category: 'Programs & Fees',
    title: 'Personalised AI Mentorship for Senior Professionals',
    keywords: ['senior', 'mentorship', 'cxo', 'vp', 'leader', 'executive', '1,25,000', '5 leaders', '6 months', '1-on-1', 'application'],
    content: `Application-only 1-on-1 mentorship with Vijender Pochampally for CXOs, VPs, department heads, business unit leaders, and senior managers (no prior AI/technical experience needed; explained in business language).
Fee: ₹1,25,000 per participant (₹1,05,932 + 18% GST) | Cohort Limit: 5 leaders | Support: 6 months priority WhatsApp & email support.
Includes: 1-on-1 sessions with Vijender, bespoke AI implementation roadmap for your organisation, warm referrals to CXOs/founders/investors, priority WhatsApp/email support for 6 months, and thought-leadership brand guidance.`,
  },

  // === Career Advice ===
  {
    id: 'career-roles',
    headingPath: 'Career Advice > Know the Roles',
    category: 'Career Guidance',
    title: 'AI Engineer vs ML Engineer vs Data Scientist vs FDE',
    keywords: ['role', 'ai engineer', 'ml engineer', 'data scientist', 'fde', 'forward deployed engineer', 'difference', 'compare'],
    content: `Role | Main focus | Typical tools
AI engineer | Builds apps on top of existing models (chatbots, agents, RAG, tool integrations) | LLM APIs, LangChain/LangGraph, vector DBs, MCP, Python, cloud
ML engineer | Trains, optimises, and deploys ML models at scale | PyTorch/TensorFlow, MLOps, data pipelines, model serving
Data scientist | Analyses data, builds statistical/predictive models | Python, SQL, statistics, notebooks, visualisation
Forward Deployed Engineer (FDE) | Builds and deploys AI inside a customer's real workflows and systems | Everything an AI engineer uses, plus customer communication and delivery

Fastest path for software engineers: usually AI Engineer, then FDE or solutions roles.`,
  },
  {
    id: 'career-roadmap',
    headingPath: 'Career Advice > Roadmap & Mistakes',
    category: 'Career Guidance',
    title: '7-Step Roadmap & Common Mistakes',
    keywords: ['roadmap', 'learn', 'steps', 'mistake', 'rag vs fine-tuning', 'interview', 'working full time', 'fresher', 'student'],
    content: `7-Step Practical Roadmap: 1) LLM APIs (tokens, context, structured outputs) -> 2) RAG (embeddings, vector DBs, chunking) -> 3) Agents & tool calling -> 4) Evals, observability & security -> 5) MCP & integrations -> 6) Deploy everything -> 7) Portfolio with 2–3 documented projects.
Learning while working: 60–90 focused min/day, learn by shipping, daily accountability, automate work tasks, learn in public.
Common mistakes: tutorial hopping, skipping evals, chasing every framework, confusing RAG (query-time knowledge) with fine-tuning (model behaviour), ignoring security, waiting until ready.`,
  },
  {
    id: 'career-stages',
    headingPath: 'Career Advice > Advice by Career Stage',
    category: 'Career Guidance',
    title: 'Career Advice by Experience Stage',
    keywords: ['student', 'fresher', 'early career', 'mid senior', 'manager', 'leader', 'stage', 'experience'],
    content: `Stage | Focus
Students and freshers | Strong programming fundamentals, 1–2 deployed projects, visible GitHub, internships/open source
Early-career engineers (1–3 yrs) | Move fast from tutorials to deployed projects; pair work with AI; target AI engineer or associate FDE roles
Mid and senior engineers (4–8+ yrs) | Add LLM, agent, RAG, and MCP skills; target FDE, solutions, and AI lead roles
Senior leaders and managers | Learn enough to evaluate proposals, challenge vendors, and build a small working solution`,
  },

  // === 5 Separate Applied AI Project Chunks ===
  {
    id: 'project-vet-clinic',
    headingPath: 'Projects & Success Stories > Applied Projects > Pet Vet Clinic Agent',
    category: 'Applied AI Projects',
    title: 'Project: WhatsApp Agent for a Pet Vet Clinic',
    keywords: ['project', 'pet', 'vet', 'clinic', 'whatsapp', 'image', 'vision', 'hand-off', 'appointment'],
    content: `Project: WhatsApp agent for a pet vet clinic (Conversational agents, image understanding).
Answers pet owner questions, accepts photos (rash, wound, swollen paw), schedules appointments, and hands off to a real human agent when needed. Same pattern learners build in Week 2 (Pet Store WhatsApp Agent).`,
  },
  {
    id: 'project-research-rag',
    headingPath: 'Projects & Success Stories > Applied Projects > Research Q&A RAG',
    category: 'Applied AI Projects',
    title: 'Project: Research Q&A over Hundreds of PDFs',
    keywords: ['project', 'research', 'pdf', 'rag', 'papers', 'vector', 'evals', 'faithfulness'],
    content: `Project: Research Q&A over hundreds of PDFs (RAG).
Ingests paper libraries, chunks and embeds passages into a vector database, and answers in plain language grounded in source passages with evaluation of retrieval quality and faithfulness. Same skills taught in Weeks 4–5.`,
  },
  {
    id: 'project-algo-trading',
    headingPath: 'Projects & Success Stories > Applied Projects > Algorithmic Trading',
    category: 'Applied AI Projects',
    title: 'Project: Algorithmic Trading Screening & Backtesting',
    keywords: ['project', 'trading', 'stock', 'backtesting', 'quant', 'finance', 'python'],
    content: `Project: Algorithmic trading — rule-based stock screening and backtesting (Quantitative finance, Python).
Screens stocks by rules (momentum, mean-reversion) and back-tests on historical data including costs. Research and education project only — not investment advice.`,
  },
  {
    id: 'project-capacitor-cv',
    headingPath: 'Projects & Success Stories > Applied Projects > Capacitor Vision',
    category: 'Applied AI Projects',
    title: 'Project: Capacitor Label Checking & Counting',
    keywords: ['project', 'capacitor', 'conveyor', 'factory', 'computer vision', 'ocr', 'hardware'],
    content: `Project: Capacitor label checking and counting on a conveyor belt (Computer vision, hardware + software fusion).
Cameras read and verify capacitor labels in real time and count units entering boxes to catch mislabelled parts early on the factory floor.`,
  },
  {
    id: 'project-solar-drone',
    headingPath: 'Projects & Success Stories > Applied Projects > Autonomous Solar Drone',
    category: 'Applied AI Projects',
    title: 'Project: Autonomous Solar-Powered Farm Yield Drone',
    keywords: ['project', 'drone', 'solar', 'farm', 'yield', 'agriculture', 'autonomy', 'robotics', 'orchard'],
    content: `Project: Autonomous solar-powered drone for farm yield detection (Computer vision, autonomy, robotics).
Surveys a farm, detects and counts crops, estimates yield, extending to autonomous exploration and solar endurance. A smaller version is the AI Orchard Agent capstone built every Saturday in the Accelerator.`,
  },

  // === 9 Separate Alumni Success Story Chunks ===
  {
    id: 'story-deepanshu',
    headingPath: 'Projects & Success Stories > Alumni > Deepanshu Sonwane',
    category: 'Success Stories',
    title: 'Alumni Story: Deepanshu Sonwane (AI Engineer, DataBeat)',
    keywords: ['success', 'alumni', 'deepanshu', 'sonwane', 'databeat', 'ai engineer'],
    content: `Deepanshu Sonwane — Artificial Intelligence Engineer, DataBeat (individual outcome, not a guarantee):
"The daily structure and hands-on projects gave me the skills to build real AI systems, and helped me move into an AI Engineer role."`,
  },
  {
    id: 'story-sravan',
    headingPath: 'Projects & Success Stories > Alumni > Sravan Kumar Potharaju',
    category: 'Success Stories',
    title: 'Alumni Story: Sravan Kumar Potharaju (SDE 1, SuperPe)',
    keywords: ['success', 'alumni', 'sravan', 'potharaju', 'superpe', 'sde'],
    content: `Sravan Kumar Potharaju — SDE 1, SuperPe Marketplace Private Limited (individual outcome, not a guarantee):
"Learning with live sessions and daily assessments kept me consistent, and the practical focus helped me land my SDE role."`,
  },
  {
    id: 'story-santhosh',
    headingPath: 'Projects & Success Stories > Alumni > Sai Santhosh Mandava',
    category: 'Success Stories',
    title: 'Alumni Story: Sai Santhosh Mandava (SDE, EPAM)',
    keywords: ['success', 'alumni', 'sai santhosh', 'mandava', 'epam', 'sde'],
    content: `Sai Santhosh Mandava — SDE, EPAM (individual outcome, not a guarantee):
"The program covered what the industry actually uses, from fundamentals to building and shipping projects. It prepared me well for my role at EPAM."`,
  },
  {
    id: 'story-sowjanya',
    headingPath: 'Projects & Success Stories > Alumni > Sowjanya',
    category: 'Success Stories',
    title: 'Alumni Story: Sowjanya (GenAI Architect)',
    keywords: ['success', 'alumni', 'sowjanya', 'genai architect', 'architect'],
    content: `Sowjanya — GenAI Architect (individual outcome, not a guarantee):
"The program gave me a complete picture of how AI systems are built end-to-end, from prompt engineering to production APIs. I transitioned into a GenAI Architect role within months."`,
  },
  {
    id: 'story-naveen',
    headingPath: 'Projects & Success Stories > Alumni > Naveen Hemanth',
    category: 'Success Stories',
    title: 'Alumni Story: Naveen Hemanth (Frontend Developer, Tradl AI)',
    keywords: ['success', 'alumni', 'naveen', 'hemanth', 'tradl', '7.2 lpa', 'frontend'],
    content: `Naveen Hemanth — Frontend Developer, Tradl AI (7.2 LPA, placed while still in engineering; individual outcome, not a guarantee):
"Placed at Tradl with 7.2 LPA while I was still in engineering. The program gave me real skills I could show on Day 1."`,
  },
  {
    id: 'story-vamsi',
    headingPath: 'Projects & Success Stories > Alumni > Vamsi Vardhan',
    category: 'Success Stories',
    title: 'Alumni Story: Vamsi Vardhan (Full Stack AI Engineer, Tradl)',
    keywords: ['success', 'alumni', 'vamsi', 'vardhan', 'tradl', 'full stack ai', 'fastapi'],
    content: `Vamsi Vardhan — Full Stack AI Engineer, Tradl (individual outcome, not a guarantee):
"The 5-week structure covering AI, React, Python and FastAPI together was unlike anything else. I built a production app and landed the role."`,
  },
  {
    id: 'story-vishal',
    headingPath: 'Projects & Success Stories > Alumni > Vishal Pund',
    category: 'Success Stories',
    title: 'Alumni Story: Vishal Pund (AI Engineer, Pi-Labs)',
    keywords: ['success', 'alumni', 'vishal', 'pund', 'pi-labs', 'ai engineer'],
    content: `Vishal Pund — AI Engineer, Pi-Labs (individual outcome, not a guarantee):
"This program is structured exactly the way industry works: AI with real tools, a real backend, and a real frontend. Pi-Labs hired me because I could ship from Day 1."`,
  },
  {
    id: 'story-ramu',
    headingPath: 'Projects & Success Stories > Alumni > Ramu Nukavarapu',
    category: 'Success Stories',
    title: 'Alumni Story: Ramu Nukavarapu (Python Developer, GlobalData)',
    keywords: ['success', 'alumni', 'ramu', 'nukavarapu', 'globaldata', 'python'],
    content: `Ramu Nukavarapu — Python Developer, GlobalData Plc (individual outcome, not a guarantee):
"I'd tried learning Python before but never finished anything real. The daily structure of videos, live sessions and an assessment every evening kept me consistent and I landed at GlobalData."`,
  },
  {
    id: 'story-saathvik',
    headingPath: 'Projects & Success Stories > Alumni > Saathvik Sheerla',
    category: 'Success Stories',
    title: 'Alumni Story: Saathvik Sheerla (GATE CSE, IIT Hyderabad & IIT Madras)',
    keywords: ['success', 'alumni', 'saathvik', 'sheerla', 'gate', 'iit hyderabad', 'iit madras'],
    content: `Saathvik Sheerla — GATE Qualifier, CSE at IIT Hyderabad and IIT Madras (individual outcome, not a guarantee):
"Cracked GATE and landed opportunities in CSE at IIT Hyderabad and CSE at IIT Madras. The structured daily learning and assessment sessions were key to my preparation."`,
  },

  // === FDE Talent Hunt & MCP ===
  {
    id: 'talent-hunt-overview',
    headingPath: 'FDE Talent Hunt > Dates, Eligibility & Prizes',
    category: 'FDE Talent Hunt',
    title: 'AI FDE Talent Hunt: Dates, Eligibility & Prizes',
    keywords: ['talent hunt', 'hackathon', 'challenge', 'dates', 'deadline', 'prize', 'internship', 'certificate', 'eligibility', 'dec 29', 'jan 2', 'jan 3', 'jan 7', 'jan 8', '2026', '2027'],
    content: `Solo individual challenge | Eligibility: graduates of 2026 or earlier.
Key dates: Starts Tue 29 Dec 2026 (11:00 AM IST) | Architecture form deadline: 2 Jan 2027 (https://forms.gle/6LDgVJLk9NKWiH869, unlocks Gemini API credits) | Final submission deadline: Sun 3 Jan 2027, 23:59:59 IST (https://forms.gle/qhPwLFgRcu87NuwNA) | Results: 7 Jan 2027 | Internship starts: 8 Jan 2027.
Prizes: Ranks 1–2 get a paid 2-month FDE internship at Alumnx AI Labs; Ranks 3–5 get a personal referral from Vijender for FDE/AI Engineer roles; Top 10 get interview calls; every participant gets a certificate.
Live sessions: daily with Vijender 8:30–9:00 PM IST. WhatsApp group: https://chat.whatsapp.com/IqvSbIIn3sbDHO5sHVXFPJ`,
  },
  {
    id: 'talent-hunt-rubric',
    headingPath: 'FDE Talent Hunt > Deliverables, Evaluation & Rules',
    category: 'FDE Talent Hunt',
    title: 'Talent Hunt Evaluation Rubric (100 Points) & Rules',
    keywords: ['rubric', 'points', 'evaluation', 'deliverables', 'rules', 'github', 'video', 'post_job', 'resume'],
    content: `Mandatory deliverables (before 3 Jan 2027, 23:59:59 IST): GitHub repo URL (with README), deployed app URL, and 2–3 minute explanation video.
Area | What we look at | Points
Working product | Must-have parts work end-to-end on live link | 30
Answer & job-match quality | Grounded answers; jobs fit resume | 25
Technical decisions | Sensible design, clean code, clear trade-offs | 20
Architecture, video & explanation | Problem understanding & simple explanation | 15
Cost and security | Token costs tracked; keys & resumes handled safely | 10

Rules: Test only with your own or a made-up resume. Keep API keys and MCP URL in env vars. Only search jobs — never call post_job.`,
  },
  {
    id: 'mcp-guide',
    headingPath: 'Alumnx Jobs > MCP Integration Guide',
    category: 'Jobs & MCP',
    title: 'Connect to Alumnx Jobs MCP',
    keywords: ['mcp', 'alumnx jobs', 'connect', 'search_jobs_by_keyword', 'search_jobs_by_resume', 'post_job', 'api.alumnx.com'],
    content: `1. Open https://alumnx.com/jobs and sign in with Google.
2. Click "Connect through MCP" (top-right) and copy your personal URL (https://api.alumnx.com/mcp/...).
3. Keep the URL private in environment variable ALUMNX_MCP_URL.
4. Read-only tools allowed: search_jobs_by_keyword and search_jobs_by_resume (parameter: resumeText). NEVER call post_job.`,
  },
];
