#!/usr/bin/env node
// Seeds SkillBridge with a believable community THROUGH THE API GATEWAY (real workflows:
// registration events, escrow, confirmations, accepted solutions...). Safe to re-run:
// existing accounts are reused and content is only created on the first run.
// Usage: npm run seed   (API_URL defaults to http://localhost:4000)
const API = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const PASSWORD = process.env.SEED_PASSWORD ?? 'SkillBridge2026!';

async function call(method, path, body, token) {
  const res = await fetch(API + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${data?.message}`);
  return data;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const inDays = (d, h = 18) => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, 0, 0, 0); return t.toISOString(); };

const PEOPLE = {
  admin: { name: 'SkillBridge Team', email: 'admin@skillbridge.dev', profile: { headline: 'Community team at SkillBridge', careerStage: 'experienced', yearsExperience: 12, fields: ['Community'], languages: ['English', 'Arabic'], location: 'Cairo, Egypt' } },
  mahmoud: { name: 'Mahmoud Fahmy', email: 'mahmoud@skillbridge.dev', profile: { headline: 'Retired production manager · 35 years in manufacturing', bio: 'I spent 35 years on factory floors, from shift engineer to production manager of a plant with 600 people. I learned most of what I know from breakdowns, audits and the operators who taught me patience. I want that knowledge to stay useful.', careerStage: 'retired', yearsExperience: 35, fields: ['Manufacturing', 'Quality management', 'Lean operations'], languages: ['Arabic', 'English'], location: 'Alexandria, Egypt', interests: ['ai tools', 'mentoring'] },
    offered: [['Lean manufacturing', 'Engineering & Manufacturing', 'expert', 'Practical 5S, kaizen and waste reduction for small and medium factories.', 'Trained more than 200 supervisors.'], ['Root cause analysis', 'Engineering & Manufacturing', 'expert', '5 Whys, fishbone and fault trees on real cases.', ''], ['Leading shop-floor teams', 'Career & Leadership', 'expert', 'Shift handovers, safety culture and earning trust.', '']],
    wanted: [['AI tools for everyday work', 'Data & AI', 'beginner', 'Use AI assistants to write reports and analyse my notes.'], ['Video editing basics', 'Design & Creative', 'beginner', 'Record short lessons from my notebooks.']],
    mentor: { enabled: true, expertise: ['Manufacturing', 'Quality', 'Operations management'], topics: ['First job in a factory', 'Lean and quality', 'Becoming a supervisor'], availability: 'Two evenings a week', format: 'online', bio: 'I mentor young engineers who are entering manufacturing and want to understand the floor, not only the theory.', directions: ['traditional'] } },
  laila: { name: 'Laila Mostafa', email: 'laila@skillbridge.dev', profile: { headline: 'Computer science student · AI & automation enthusiast', bio: 'Final-year CS student. I love making tools that save people time and I enjoy teaching technology to people who think it is not for them.', careerStage: 'student', yearsExperience: 1, fields: ['Software', 'Artificial intelligence'], languages: ['Arabic', 'English'], location: 'Cairo, Egypt', interests: ['manufacturing', 'product design'] },
    offered: [['AI tools for everyday work', 'Data & AI', 'advanced', 'ChatGPT-style assistants, prompts that work, and automating boring documents.', 'Ran three workshops for my university staff.'], ['Python for beginners', 'Programming & Software', 'advanced', 'From zero to small useful scripts.', '']],
    wanted: [['Root cause analysis', 'Engineering & Manufacturing', 'beginner', 'Understand how real engineers investigate failures.'], ['Public speaking', 'Marketing & Communication', 'intermediate', 'Present my graduation project with confidence.']],
    mentor: { enabled: true, expertise: ['AI tools', 'Python'], topics: ['AI assistants for professionals', 'Getting comfortable with technology'], availability: 'Weekends', format: 'online', bio: 'Reverse mentor: I help experienced professionals use AI and modern digital tools without the jargon.', directions: ['reverse'] } },
  ahmed: { name: 'Ahmed Nabil', email: 'ahmed@skillbridge.dev', profile: { headline: 'Backend developer at a fintech startup', bio: 'Four years writing Python and Node.js services. I want to design my own side-project and become better at explaining technical ideas.', careerStage: 'early_career', yearsExperience: 4, fields: ['Software', 'Fintech'], languages: ['Arabic', 'English'], location: 'Giza, Egypt' },
    offered: [['Python', 'Programming & Software', 'expert', 'Clean, testable Python for automation and APIs.', 'Mentored two interns.'], ['SQL & database design', 'Programming & Software', 'advanced', 'Modelling data and writing fast queries.', '']],
    wanted: [['Graphic Design', 'Design & Creative', 'beginner', 'Design a logo and landing page for my side project.'], ['UI design', 'Design & Creative', 'beginner', 'Make my apps look professional.']] },
  sara: { name: 'Sara Adel', email: 'sara@skillbridge.dev', profile: { headline: 'Freelance graphic & brand designer', bio: 'I design brands for small businesses: bakeries, clinics and local shops. I want to automate my invoicing and learn to code simple websites.', careerStage: 'early_career', yearsExperience: 6, fields: ['Design', 'Branding'], languages: ['Arabic', 'English', 'French'], location: 'Cairo, Egypt' },
    offered: [['Graphic Design', 'Design & Creative', 'expert', 'Logos, brand identity and social media visuals.', 'Taught a design course at a community centre.'], ['Figma', 'Design & Creative', 'advanced', 'From wireframes to clickable prototypes.', '']],
    wanted: [['Python', 'Programming & Software', 'beginner', 'Automate invoices and client reports.'], ['Personal finance for freelancers', 'Finance & Accounting', 'beginner', 'Plan taxes and irregular income.']] },
  omar: { name: 'Omar Khaled', email: 'omar@skillbridge.dev', profile: { headline: 'Owner of a family bakery with 3 branches', bio: 'I took over my father\'s bakery five years ago. We are growing, but stock, staff schedules and online orders are a daily struggle.', careerStage: 'experienced', yearsExperience: 15, fields: ['Small business', 'Food & beverage'], languages: ['Arabic'], location: 'Tanta, Egypt' },
    offered: [['Running a small food business', 'Business & Entrepreneurship', 'expert', 'Suppliers, pricing, staff and daily operations.', ''], ['Bread and pastry making', 'Crafts & Trades', 'expert', 'Traditional Egyptian breads and pastries.', '']],
    wanted: [['Inventory management', 'Business & Entrepreneurship', 'beginner', 'Stop throwing away stock every week.'], ['Digital marketing', 'Marketing & Communication', 'beginner', 'Get more orders online.']] },
  nadia: { name: 'Dr. Nadia Hassan', email: 'nadia@skillbridge.dev', profile: { headline: 'Retired school principal · 30 years in education', bio: 'Teacher for twelve years, then principal of two public schools. I believe every adult can still learn anything, and I enjoy helping young people find their first job.', careerStage: 'retired', yearsExperience: 30, fields: ['Education', 'Leadership'], languages: ['Arabic', 'English'], location: 'Cairo, Egypt' },
    offered: [['Public speaking', 'Marketing & Communication', 'expert', 'Structure, voice and calm in front of any audience.', '30 years of assemblies, parents and ministries.'], ['Career guidance for graduates', 'Career & Leadership', 'expert', 'CVs, interviews and the first 90 days.', '']],
    wanted: [['Smartphone & online tools', 'Data & AI', 'beginner', 'Video calls, online forms and staying safe online.']],
    mentor: { enabled: true, expertise: ['Career guidance', 'Leadership', 'Communication'], topics: ['First job', 'Interviews', 'Leading people'], availability: 'Mornings', format: 'hybrid', bio: 'I have guided hundreds of young people through their first steps into work. I listen first and give honest, practical advice.', directions: ['traditional'] } },
  youssef: { name: 'Youssef Samir', email: 'youssef@skillbridge.dev', profile: { headline: 'Digital marketing specialist', bio: 'Social media, ads and content for e-commerce brands.', careerStage: 'early_career', yearsExperience: 5, fields: ['Marketing', 'E-commerce'], languages: ['Arabic', 'English'], location: 'Mansoura, Egypt' },
    offered: [['Digital marketing', 'Marketing & Communication', 'expert', 'Social media strategy, ads and content calendars for small brands.', '']],
    wanted: [['Inventory management', 'Business & Entrepreneurship', 'intermediate', 'Understand operations of the e-commerce brands I serve.'], ['Leading shop-floor teams', 'Career & Leadership', 'beginner', 'I just became a team lead.']] },
  hana: { name: 'Hana Ibrahim', email: 'hana@skillbridge.dev', profile: { headline: 'Fresh graduate · industrial engineering', bio: 'Just graduated and started as a junior process engineer. Eager to learn from people who have done this for decades.', careerStage: 'graduate', yearsExperience: 0, fields: ['Manufacturing', 'Industrial engineering'], languages: ['Arabic', 'English'], location: 'Alexandria, Egypt' },
    offered: [['Excel & data analysis', 'Data & AI', 'advanced', 'Pivot tables, charts and simple dashboards.', '']],
    wanted: [['Lean manufacturing', 'Engineering & Manufacturing', 'beginner', 'Apply lean on my production line.'], ['Root cause analysis', 'Engineering & Manufacturing', 'beginner', 'Investigate quality problems properly.']] },
};

const EXPERIENCES = [
  ['mahmoud', { kind: 'case_study', title: 'How we cut scrap by 40% without buying a single machine', field: 'Manufacturing', industry: 'Plastics', category: 'Engineering & Manufacturing', yearsInField: 35,
    summary: 'An injection moulding line was losing 12% of its output to scrap. The fix was not a new machine but three habits the operators owned.',
    situation: 'In 2009 I was production manager of a plastics plant supplying a large appliance maker. Line 3 produced washing-machine parts on four injection moulding machines running three shifts.',
    challenge: 'Scrap on line 3 was above 12% every week. Management wanted to replace two of the machines, a cost we could not justify, and morale on the line was low because everyone blamed someone else.',
    approach: 'We started measuring scrap per hour per machine on a whiteboard next to the line instead of a monthly report.\n\nThen we introduced a first-article check at every mould change and every shift start, done by the operator, not quality.\n\nFinally, a five-minute stand-up at each shift change: the outgoing operator explains the problems of the last eight hours to the incoming one.',
    lessons: 'The data you can see every hour changes behaviour; the data in a monthly report does not.\nOperators already knew the causes. They needed time and permission to act.\nMost "machine problems" were handover problems.',
    advice: 'Before you buy equipment, measure the problem where it happens, hour by hour, for two weeks. Ask the people who run the process what they would change. You will be surprised how much is already known.',
    tags: ['scrap', 'quality', 'lean', 'injection moulding', 'shift handover'] }],
  ['mahmoud', { kind: 'experience', title: 'The notebook that saved line 3: twenty years of breakdown notes', field: 'Manufacturing', industry: 'Plastics', category: 'Engineering & Manufacturing', yearsInField: 35,
    summary: 'Why I wrote down every breakdown for twenty years, and how a simple fault log becomes the most valuable document in a plant.',
    challenge: 'The same faults kept coming back every few months, and each time we lost hours rediscovering a fix someone had already found.',
    approach: 'I kept a paper notebook: date, machine, symptom, what we tried, what finally worked, who fixed it. Later we typed it into a shared sheet that any technician could search.',
    lessons: 'A searchable history of fixes is worth more than any manual. Write the symptom the way an operator would describe it, not the way an engineer would.',
    advice: 'Start today, even on paper. Five lines per breakdown is enough.', tags: ['maintenance', 'knowledge management', 'breakdowns'] }],
  ['nadia', { kind: 'experience', title: 'Speaking to 600 parents: what 30 years of school assemblies taught me', field: 'Education', industry: 'Public schools', category: 'Marketing & Communication', yearsInField: 30,
    summary: 'Practical lessons on speaking calmly and clearly to large, sometimes angry audiences.',
    challenge: 'As a new principal I had to announce an unpopular schedule change to 600 parents. I prepared a perfect speech and it failed in the first two minutes.',
    approach: 'I learned to open with what the audience cares about, speak in short sentences, and leave more time for questions than for talking. I rehearsed with two teachers who played the most difficult parents.',
    lessons: 'People forgive a simple speech, not a confusing one. Silence is not your enemy: pausing makes you look confident.',
    advice: 'Write your first sentence and your last sentence word for word. Improvise the middle.', tags: ['public speaking', 'communication', 'leadership'] }],
  ['omar', { kind: 'experience', title: 'Taking over my father\'s bakery: the first year mistakes', field: 'Small business', industry: 'Food & beverage', category: 'Business & Entrepreneurship', yearsInField: 15,
    summary: 'What went wrong when I changed too much too fast in a 40-year-old family business, and what I would do differently.',
    challenge: 'Within six months two senior bakers left and regular customers complained that the bread had changed.',
    approach: 'I paused all changes, sat with the remaining staff and asked them what customers loved. We kept the recipes, changed only packaging and ordering, and introduced one change per month.',
    lessons: 'In an old business, trust is the main asset. Change the process, not the product, and explain why.', advice: 'Spend your first three months listening and working every role yourself.', tags: ['family business', 'change management', 'bakery'] }],
  ['laila', { kind: 'experience', title: 'Teaching AI tools to people who are afraid of them', field: 'Software', industry: 'Education technology', category: 'Data & AI', yearsInField: 1,
    summary: 'What I learned running AI workshops for university staff aged 45 to 65.',
    challenge: 'Most participants were worried they would break something, look foolish, or that AI would replace them.',
    approach: 'I started from their own tasks (writing emails, summarising reports) instead of features. Everybody tried on their own real document in the first ten minutes.',
    lessons: 'Fear disappears after the first useful result. Experienced people ask better questions than students, because they know what good work looks like.', advice: 'Never start with how it works. Start with what it saves.', tags: ['ai tools', 'reverse mentorship', 'teaching'] }],
];

async function getToken(key) {
  const p = PEOPLE[key];
  try { return { token: (await call('POST', '/auth/login', { email: p.email, password: PASSWORD })).token, created: false }; }
  catch { return { token: (await call('POST', '/auth/register', { name: p.name, email: p.email, password: PASSWORD })).token, created: true }; }
}

console.log(`Seeding SkillBridge through ${API}`);
const T = {}; const ID = {}; let fresh = false;
for (const key of Object.keys(PEOPLE)) {
  const r = await getToken(key); T[key] = r.token; fresh ||= r.created;
  ID[key] = (await call('GET', '/auth/me', null, T[key])).account.id;
}
if (!fresh) { console.log('Accounts already exist: nothing to do. (Delete the databases to reseed.)'); process.exit(0); }
await wait(800); // let profile-service and wallet-service process user.registered

const SK = {};
for (const [key, p] of Object.entries(PEOPLE)) {
  await call('PATCH', '/profiles/me', p.profile, T[key]);
  SK[key] = {};
  for (const [name, category, level, description, teachingExperience] of p.offered ?? []) {
    const s = await call('POST', '/profiles/me/skills', { kind: 'offered', skill: { name, category, level, description, teachingExperience, availability: 'Flexible, evenings', format: 'online', language: p.profile.languages[0] } }, T[key]);
    SK[key][name] = s.id;
  }
  for (const [name, category, currentLevel, objective] of p.wanted ?? []) await call('POST', '/profiles/me/skills', { kind: 'wanted', skill: { name, category, currentLevel, objective, format: 'online', language: p.profile.languages[0] } }, T[key]);
  if (p.mentor) await call('PUT', '/profiles/me/mentor', p.mentor, T[key]);
}
console.log('✓ profiles, skills and mentors');

const EXP = {};
for (const [key, e] of EXPERIENCES) { const r = await call('POST', '/experiences', e, T[key]); EXP[e.title] = r.id; }
for (const [who, title] of [['hana', 'How we cut scrap'], ['ahmed', 'How we cut scrap'], ['laila', 'How we cut scrap'], ['omar', 'How we cut scrap'], ['sara', 'Speaking to 600'], ['laila', 'Speaking to 600'], ['mahmoud', 'Teaching AI tools'], ['nadia', 'Teaching AI tools'], ['hana', 'The notebook'], ['youssef', 'Taking over']]) {
  const id = Object.entries(EXP).find(([t]) => t.startsWith(title))[1];
  await call('POST', `/experiences/${id}/like`, null, T[who]);
}
const scrapId = Object.entries(EXP).find(([t]) => t.startsWith('How we cut scrap'))[1];
await call('POST', `/experiences/${scrapId}/comments`, { body: 'We had exactly this on our extrusion line. The whiteboard idea is brilliant in its simplicity. How did you get operators to keep updating it?' }, T.hana);
await call('POST', `/experiences/${scrapId}/comments`, { kind: 'question', body: 'Did the first-article check slow down mould changes at the beginning?' }, T.ahmed);
console.log('✓ experiences, likes and comments');

const prob = await call('POST', '/problems', { title: 'We throw away bread and flour every week: how do I manage inventory in a small bakery?', field: 'Small business', category: 'Business & Entrepreneurship', urgency: 'high',
  context: 'Family bakery, three branches, 22 staff. Each branch orders flour and ingredients by phone from the main branch. We bake based on what the head baker feels will sell.',
  challenge: 'Every week we waste bread at the end of the day and sometimes run out of key ingredients. I have no clear numbers, only feelings and complaints.',
  tried: 'A paper stock sheet at each branch. It stopped being updated after two weeks.', helpNeeded: 'Simple, low-cost first steps that my staff will actually follow.', tags: ['inventory', 'waste', 'small business', 'bakery'] }, T.omar);
const r1 = await call('POST', `/problems/${prob.id}/responses`, { kind: 'solution', body: 'Start with one number only: how many units of each product are left at closing, per branch, every day. Write it on a whiteboard in the kitchen, not in a notebook. After two weeks you will see patterns by weekday and can bake to that. Only then add ingredients.', linkedExperienceId: scrapId }, T.mahmoud);
await call('POST', `/problems/${prob.id}/responses`, { kind: 'experience', body: 'I went through this in my first year. What worked for us: the head baker and I review yesterday\'s leftovers together every morning for five minutes before baking.' }, T.youssef);
await call('POST', `/problems/${prob.id}/responses`, { kind: 'question', body: 'Do your branches have the same opening hours? Waste patterns often differ a lot between branches.', parentId: r1.id }, T.hana);
await call('POST', `/responses/${r1.id}/helpful`, null, T.youssef);
await call('POST', `/responses/${r1.id}/helpful`, null, T.hana);
await call('POST', `/problems/${prob.id}/accept`, { responseId: r1.id }, T.omar);

await call('POST', '/problems', { title: 'New team lead: two senior colleagues ignore my instructions', field: 'Marketing', category: 'Career & Leadership',
  context: 'I was promoted to lead a team of five marketers three months ago. Two of them have more years at the company than me.',
  challenge: 'They politely agree in meetings and then do things their own way. Deadlines are slipping and I do not want to escalate to my manager yet.',
  tried: 'One-to-one meetings where I explained the new process.', helpNeeded: 'How experienced leaders handled this situation', tags: ['leadership', 'team lead', 'conflict'] }, T.youssef);
await call('POST', '/problems', { title: 'Quality defects appear only on the night shift', field: 'Manufacturing', category: 'Engineering & Manufacturing',
  context: 'Junior process engineer in a packaging plant. Our sealing defects are three times higher on the night shift.',
  challenge: 'Same machine, same materials, same procedure. Nobody can explain the difference and the night supervisor feels accused.',
  tried: 'Compared the machine settings logs; they look identical.', helpNeeded: 'How to investigate without blaming people', tags: ['quality', 'root cause', 'shift', 'scrap'] }, T.hana);
console.log('✓ problems, responses and an accepted solution');

// Exchanges in different states
const ex1 = await call('POST', '/exchanges', { providerId: ID.sara, skillId: SK.sara['Graphic Design'], type: 'direct', returnSkillId: SK.ahmed['Python'], durationMinutes: 60, scheduledAt: inDays(-3), format: 'online', message: 'Hi Sara! I would love to learn logo design basics for my side project. In return I can help you automate your invoices with Python.' }, T.ahmed);
await call('POST', `/exchanges/${ex1.id}/respond`, { accept: true }, T.sara);
await call('POST', `/exchanges/${ex1.id}/confirm`, null, T.sara);
await call('POST', `/exchanges/${ex1.id}/confirm`, null, T.ahmed);
await call('POST', `/exchanges/${ex1.id}/review`, { rating: 5, comment: 'Sara explained design principles with real examples from her clients. I left with a logo draft!' }, T.ahmed);
await call('POST', `/exchanges/${ex1.id}/review`, { rating: 5, comment: 'Ahmed wrote a small script with me that generates my invoices. Patient and clear.' }, T.sara);

const ex2 = await call('POST', '/exchanges', { providerId: ID.laila, skillId: SK.laila['AI tools for everyday work'], type: 'credit', durationMinutes: 60, scheduledAt: inDays(-2, 11), format: 'online', message: 'Laila, I have twenty years of notebooks I want to turn into readable reports. Can you show me how AI assistants could help?' }, T.mahmoud);
await call('POST', `/exchanges/${ex2.id}/respond`, { accept: true }, T.laila);
await call('POST', `/exchanges/${ex2.id}/confirm`, null, T.laila);
await call('POST', `/exchanges/${ex2.id}/confirm`, null, T.mahmoud);
await call('POST', `/exchanges/${ex2.id}/review`, { rating: 5, comment: 'In one hour Laila showed me how to turn a page of notes into a clean report. Remarkable.' }, T.mahmoud);

const ex3 = await call('POST', '/exchanges', { providerId: ID.mahmoud, skillId: SK.mahmoud['Lean manufacturing'], type: 'credit', durationMinutes: 120, scheduledAt: inDays(2), format: 'online', message: 'Eng. Mahmoud, I just started as a junior process engineer and want to apply 5S on my line. Could you guide me through a real plan?' }, T.hana);
await call('POST', `/exchanges/${ex3.id}/respond`, { accept: true, note: 'With pleasure. Bring photos of your line.' }, T.mahmoud);
await call('POST', '/exchanges', { providerId: ID.youssef, skillId: SK.youssef['Digital marketing'], type: 'credit', durationMinutes: 60, format: 'online', message: 'Hello Youssef, I run a bakery with three branches and want more online orders. Where should I start?' }, T.omar);
await call('POST', '/exchanges', { providerId: ID.nadia, skillId: SK.nadia['Public speaking'], type: 'credit', durationMinutes: 60, scheduledAt: inDays(4, 10), format: 'online', message: 'Dr. Nadia, I present my graduation project in three weeks and I panic in front of committees.' }, T.laila);
console.log('✓ exchanges (completed, accepted, pending)');

const m1 = await call('POST', '/mentorships', { mentorId: ID.mahmoud, direction: 'traditional', topic: 'My first year as a process engineer', goals: 'Understand how a production line really works, learn to investigate defects, and earn the trust of operators.', message: 'I read your case study about scrap reduction. It was exactly what I am facing.' }, T.hana);
await call('POST', `/mentorships/${m1.id}/respond`, { accept: true, note: 'Welcome Hana. We will start with your line.' }, T.mahmoud);
await call('POST', `/mentorships/${m1.id}/sessions`, { scheduledAt: inDays(3, 19), durationMinutes: 60, agenda: 'Walk through your line layout and the night-shift defect data.', meetingLink: 'https://meet.example.com/hana-mahmoud' }, T.mahmoud);
const m2 = await call('POST', '/mentorships', { mentorId: ID.laila, direction: 'reverse', topic: 'Using AI assistants as a retired professional', goals: 'Write my experiences faster, record short videos, and stay safe online.', message: 'Laila, after our exchange I would like to continue learning regularly.' }, T.mahmoud);
await call('POST', `/mentorships/${m2.id}/respond`, { accept: true }, T.laila);
await call('POST', '/mentorships', { mentorId: ID.nadia, direction: 'traditional', topic: 'Leading people older than me', goals: 'Handle senior colleagues respectfully while keeping the team on track.', message: 'I recently became a team lead and some colleagues have far more experience than me.' }, T.youssef);
console.log('✓ mentorships (traditional and reverse)');

const groups = [
  ['ahmed', { name: 'Python Learning Community', tagline: 'From first script to real projects, together', description: 'A friendly place to learn Python at any age. Share small projects, ask questions without fear, and join weekly study sessions.', category: 'Programming & Software', color: 'teal', icon: 'code' }],
  ['mahmoud', { name: 'Factory Floor Wisdom', tagline: 'Manufacturing knowledge across generations', description: 'Experienced engineers and new graduates discussing quality, maintenance, lean and leadership on the shop floor.', category: 'Engineering & Manufacturing', color: 'amber', icon: 'factory' }],
  ['omar', { name: 'Small Business Owners Circle', tagline: 'Practical help for people running real businesses', description: 'Owners of shops, bakeries, clinics and workshops helping each other with suppliers, staff, pricing and marketing.', category: 'Business & Entrepreneurship', color: 'orange', icon: 'briefcase' }],
  ['nadia', { name: 'Career Development Community', tagline: 'First jobs, interviews and growing into leadership', description: 'Graduates and experienced professionals sharing advice on CVs, interviews, promotions and changing careers.', category: 'Career & Leadership', color: 'indigo', icon: 'compass' }],
  ['laila', { name: 'AI for Everyone', tagline: 'Modern tools explained without jargon', description: 'Learn to use AI assistants and digital tools for everyday work. Especially welcoming to people who think technology is not for them.', category: 'Data & AI', color: 'violet', icon: 'brain' }],
];
const G = {};
for (const [owner, g] of groups) G[g.name] = await call('POST', '/communities', g, T[owner]);
const join = { 'Python Learning Community': ['sara', 'laila', 'hana', 'mahmoud'], 'Factory Floor Wisdom': ['hana', 'laila', 'youssef'], 'Small Business Owners Circle': ['youssef', 'sara', 'mahmoud'], 'Career Development Community': ['hana', 'youssef', 'laila', 'ahmed'], 'AI for Everyone': ['mahmoud', 'nadia', 'omar', 'sara'] };
for (const [g, members] of Object.entries(join)) for (const m of members) await call('POST', `/communities/${G[g].id}/join`, null, T[m]);
const post = await call('POST', `/communities/${G['Factory Floor Wisdom'].id}/posts`, { kind: 'discussion', title: 'What is the one habit you wish you had learned in your first year?', body: 'For me it was writing down every breakdown. What about you? New engineers, ask anything here.' }, T.mahmoud);
await call('POST', `/communities/posts/${post.id}/replies`, { body: 'Walking the line at the start of every shift before opening my laptop.' }, T.hana);
await call('POST', `/communities/${G['Python Learning Community'].id}/posts`, { kind: 'session', title: 'Saturday study session: automate a spreadsheet', body: 'We will write a script together that cleans and summarises an Excel file. Bring your own file if you like.', eventAt: inDays(5, 12) }, T.ahmed);
await call('POST', `/communities/${G['AI for Everyone'].id}/posts`, { kind: 'resource', title: 'A one-page guide to writing good prompts', body: 'I prepared this guide for my workshops. Start with the task, give an example, and say who the reader is.', link: 'https://www.example.com/prompt-guide' }, T.laila);
await call('POST', `/communities/${G['Small Business Owners Circle'].id}/posts`, { kind: 'discussion', title: 'How do you price custom orders?', body: 'Wedding cakes and big events eat my time. How do you calculate a fair price?' }, T.omar);
console.log('✓ communities, members and posts');

const c1 = (await call('POST', '/conversations', { userId: ID.mahmoud, context: { type: 'exchange', id: ex3.id, title: 'Lean manufacturing' } }, T.hana)).conversation;
for (const [who, body] of [['hana', 'Good evening Eng. Mahmoud! I uploaded photos of my line. Should I also bring the defect data?'], ['mahmoud', 'Yes, bring two weeks of data per shift. We will look at it together before we talk about 5S.'], ['hana', 'Perfect, thank you. See you on Thursday.']]) await call('POST', `/conversations/${c1.id}/messages`, { body }, T[who]);
const c2 = (await call('POST', '/conversations', { userId: ID.sara }, T.ahmed)).conversation;
for (const [who, body] of [['ahmed', 'Sara, the invoice script is on our shared drive. Let me know if anything breaks!'], ['sara', 'It worked on all of last month\'s clients. You saved me a full day.']]) await call('POST', `/conversations/${c2.id}/messages`, { body }, T[who]);
console.log('✓ conversations');
console.log(`\nDone. Every account uses the password: ${PASSWORD}`);
console.log('Try: mahmoud@skillbridge.dev (retired mentor), laila@skillbridge.dev (student, reverse mentor), admin@skillbridge.dev (administrator)');
