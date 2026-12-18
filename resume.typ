// Build with typst compile resume.typ
#set document(title: "Rohan Balkondekar | AI Lead and Founder", author: "Rohan Balkondekar")
#set page(paper: "us-letter", margin: (x: 34pt, y: 22pt))
#set text(font: "Georgia", size: 10.3pt, lang: "en", hyphenate: false)
#set par(leading: 5.3pt, spacing: 5pt)
#set list(indent: 3pt, body-indent: 9pt, spacing: 6.2pt, marker: text(size: 8pt)[•])

#let section(name) = {
  v(9pt)
  block(above: 0pt, below: 5pt, width: 100%, inset: (bottom: 5pt), stroke: (bottom: 0.55pt + black))[
    #text(size: 11.8pt, weight: "bold")[#upper(name)]
  ]
}
#let position(company, location, title, dates) = {
  block(above: 8.1pt, below: 5.7pt, width: 100%)[
    #set par(leading: 4.6pt)
    #text(size: 11.1pt, weight: "bold")[#company] #h(1fr) *#location* \
    #emph(title) #h(1fr) #emph(dates)
  ]
}

#align(center)[
  #block(below: 6.5pt)[#text(size: 22pt, weight: "bold")[Rohan Balkondekar]]
  #set text(size: 9pt)
  #set par(leading: 3.6pt)
  #link("mailto:rohan.balkondekar@gmail.com")[rohan.balkondekar\@gmail.com] |
  #link("tel:+919604295874")[\+91 96042 95874] |
  #link("https://linkedin.com/in/rohanbalkondekar")[linkedin.com/in/rohanbalkondekar] |
  #link("https://github.com/rohanbalkondekar")[github.com/rohanbalkondekar] \
  #link("https://rohanbalkondekar.com")[rohanbalkondekar.com]
]

#section[Work Experience]
#position(link("https://vibegrow.io")[VibeGrow], [San Francisco Bay Area / Remote], [Co-founder & CTO], [2025 – Present])
- Built VibeGrow’s *cloud platform* so small teams can delegate sales outreach and video production to *AI agents*. Each agent runs on its own computer and keeps working when the team signs off.
- Used our agents to find and contact grant programs, helping secure *over \$50,000 in compute credits*.
- Shipped authentication, billing and a *Chrome extension* for scheduling and publishing Instagram posts.

#position(link("https://xsolla.com")[Xsolla], [Los Angeles / Kuala Lumpur], [AI Lead], [Apr 2025 – Present])
- Helped shape Xsolla’s *AI roadmap* as one of its first AI engineers. Built a *company-wide Slack assistant* and set standards for generating *Xsolla CLI* commands from API specifications.
- Led development of *Xsolla Code Review*, which checked *24,460 code changes in 30 days* across GitLab and GitHub. Cut dashboard load time by *73%*, from 7.60 to 2.04 seconds, by batching queries and caching results.
- Co-designed *Xsolla School’s engineering curriculum* and taught two cohorts in Kuala Lumpur. Graduates helped the Business Accounts team launch on time.

#position([Aasra Inc. / #link("https://www.outsight.in")[OutSight AI]], [San Francisco Bay Area / Remote], [Founder], [Nov 2023 – Present])
- Founded *OutSight AI* to embed AI engineers in client teams. *Xsolla acqui-hired our founding team in 2025.*

#position(link("https://www.airarabia.com")[Air Arabia], [Sharjah / Dubai, UAE], [Data Scientist / Generative AI Lead], [Apr 2024 – Jun 2025])
- Led *four generative AI projects* across customer support, operations and engineering, from the first prototype through model evaluation and rollout.
- Built a support system that handled *92,000+ questions a month* with a *99.9% resolution rate*. Customer satisfaction rose *20~percentage points*.
- Shipped *AI agents* to clean up technical debt and verify engineering changes.

#position(link("https://lyzr.ai")[Lyzr AI], [Remote], [SDE-2, Generative AI (Contract)], [Nov 2023 – Mar 2024])
- Co-developed #link("https://rohanbalkondekar.com/writing/create-ai-data-science-agent-with-lyzr")[*DataAnalyzr*], Lyzr’s original flagship agent. Designed its SDK for querying structured data in plain English and built *one-click fine-tuning for 13 language and diffusion models*.

#position([#link("https://scale.com")[Scale AI] / Independent Consulting], [Remote], [Expert AI Trainer, AI Consultant], [Sep 2023 – Apr 2024])
- Evaluated *frontier language models* on *Rust, machine learning and data science* tasks. Reviewed test prompts, identified reasoning errors and checked generated code for correctness.
- As an independent consultant, advised *YC-backed startups and Fortune 500 teams* on deploying AI.

#position(link("https://iauro.com")[Iauro Systems], [Pune, India], [Software / Machine Learning Engineer], [Jan 2023 – Nov 2023])
- Fine-tuned and deployed models for banking, fintech and HR products, cutting *inference costs by 80%*.
- Built *Python, Rust and JavaScript* systems for language model applications, data simulation and ML tooling.

#section[Education]
#position([Shri Guru Gobind Singhji Institute of Engineering & Technology], [Nanded, India], [B.Tech, Engineering], [GPA: *9.20 / 10*])

#section[Awards & Recognition]
- Helped Xsolla secure the *RM2 million Malaysia Digital Acceleration Grant for AI*. Evaluated projects against the grant criteria and reviewed the technical pitch.
- *Top 60 in India*, Indian National Academy of Engineering Mentorship Program.
- *Top 15 in India*, Innovations for Defence Excellence (iDEX).

#section[Technical Skills]
#text(size: 9.65pt)[
  *Languages* · Python, Rust, TypeScript, JavaScript, C++, C, SQL \
  *AI / ML* · LLM agents, MCP, RAG, model evaluation, fine-tuning, NLP, MLOps, PyTorch, diffusion models \
  *Systems* · Docker, CI/CD, AWS, Azure, Git, PostgreSQL, MongoDB, React, Node.js, Flask, Django, Actix Web
]
