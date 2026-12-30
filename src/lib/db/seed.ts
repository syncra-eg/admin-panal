import type { Activity, DB, Invoice, Lead, LeadSource, LeadStage, Payment, Project, Quote, Task } from "./types";

/**
 * Demo data for the front-end. Dates are relative to `now`, so the dashboard
 * always looks alive. The same seed always produces the same records.
 */
export function createSeed(now = new Date()): DB {
  let s = 20261225;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)];
  const int = (min: number, max: number) => Math.floor(min + rnd() * (max - min + 1));
  const day = 86_400_000;
  const ago = (days: number, hours = 10) => {
    const d = new Date(now.getTime() - days * day);
    d.setUTCHours(hours, int(0, 59), 0, 0);
    // Past events never land later than "now"
    if (days >= 0 && d.getTime() > now.getTime()) d.setTime(now.getTime() - int(20, 180) * 60_000);
    return d.toISOString();
  };
  const ahead = (days: number) => ago(-days);
  /** A time later today (follow-ups, meetings) */
  const today = (hours: number) => {
    const d = new Date(now);
    d.setUTCHours(Math.min(23, Math.max(hours, now.getUTCHours() + 1)), int(0, 59), 0, 0);
    return d.toISOString();
  };
  const unitId = "solutions" as const;

  const users = [
    { id: "u_omar", name: "Omar Mohamed", initials: "OM", email: "omar@syncra.eg", role: "admin" as const, unitIds: ["solutions", "academy", "training"] as DB["units"][number]["id"][], active: true },
    { id: "u_sara", name: "Sara Ahmed", initials: "SA", email: "sara@syncra.eg", role: "sales" as const, unitIds: ["solutions"] as DB["units"][number]["id"][], active: true },
    { id: "u_marwan", name: "Marwan Tarek", initials: "MT", email: "marwan@syncra.eg", role: "automation" as const, unitIds: ["solutions"] as DB["units"][number]["id"][], active: true },
  ];
  const sales = ["u_omar", "u_sara"];

  const services = [
    { id: "svc_autoreply", unitId, name: "Social media auto-reply", description: "Smart automated replies to comments and messages on Facebook, Instagram and WhatsApp.", priceFrom: 12000, durationDays: 10, recurring: false, active: true, phases: ["Discovery", "Build", "Testing", "Live", "Support"] },
    { id: "svc_starter", unitId, name: "Starter automation package", description: "Connect website forms to Google Sheets and send instant WhatsApp notifications.", priceFrom: 8500, durationDays: 5, recurring: false, active: true, phases: ["Discovery", "Build", "Live"] },
    { id: "svc_crm", unitId, name: "Sales system (CRM)", description: "A custom CRM setup with deal tracking and sales team performance reports.", priceFrom: 24000, durationDays: 21, recurring: false, active: true, phases: ["Pipeline analysis", "Setup & integration", "Team training", "Launch"] },
    { id: "svc_custom", unitId, name: "Custom automation", description: "Design and build advanced custom n8n flows that connect the company's internal systems.", priceFrom: 30000, durationDays: 30, recurring: false, active: true, phases: ["Discovery", "Build", "Testing", "Live", "Support"] },
    { id: "svc_care", unitId, name: "Monthly support plan", description: "Continuous flow monitoring, monthly updates and fast technical support.", priceFrom: 4000, durationDays: 30, recurring: true, active: true, phases: ["Onboarding", "Monthly support"] },
  ];

  const companies: [string, string, string][] = [
    ["Alpha Fitness Gym", "Fitness", "Ahmed Samir"], ["Maadi Bistro", "Restaurants", "Salma Radwan"], ["Koshary El Tahrir Restaurant", "Restaurants", "Mahmoud El Shafei"],
    ["Al Nour Specialized Clinics", "Healthcare", "Dr. Karim Mansour"], ["Delta Real Estate Office", "Real estate", "Mostafa El Gamal"], ["Fit Zone Club", "Fitness", "Khaled Nassar"],
    ["Nile View Hotel", "Hospitality", "Hany Fouad"], ["Cairo Smiles Dental", "Healthcare", "Dr. Mona Adel"], ["Zamalek Flowers", "Retail", "Nour Hassan"],
    ["Heliopolis Kids Academy", "Education", "Rania Lotfy"], ["Bab El Louq Bakery", "Restaurants", "Ashraf Saleh"], ["Giza Auto Parts", "Automotive", "Tamer Wahba"],
    ["Sahel Beach Rentals", "Real estate", "Youssef Kamal"], ["Glow Beauty Salon", "Beauty", "Dina Farouk"], ["Urban Coffee Lab", "Restaurants", "Omar Zaki"],
    ["Tanta Furniture House", "Retail", "Ibrahim Galal"], ["Smart Home Egypt", "Electronics", "Ahmed Fathy"], ["Mansoura Optics", "Retail", "Sherif Nabil"],
    ["Elite Physio Center", "Healthcare", "Dr. Heba Samy"], ["Pharaoh Tours", "Travel", "Mina Girgis"], ["Fresh Market Dokki", "Retail", "Hassan Ali"],
    ["Pyramids Language School", "Education", "Laila Mostafa"], ["Golden Spoon Catering", "Restaurants", "Adel Hamdy"], ["Alex Marine Supplies", "Industrial", "Wael Hegazy"],
    ["New Cairo Pediatrics", "Healthcare", "Dr. Amr Sobhy"], ["Lavender Spa", "Beauty", "Yasmin Ezzat"], ["Ostool Car Rental", "Automotive", "Karim Shawky"],
    ["October Gym", "Fitness", "Sameh Ragab"], ["Bloom Fashion", "Retail", "Farida Hosny"], ["Tech Hub Coworking", "Services", "Ziad Morsy"],
    ["Sultan Grill", "Restaurants", "Fady Botros"], ["Rehab Laundry", "Services", "Nabil Saad"], ["Prime Properties", "Real estate", "Hesham Badr"],
    ["Little Stars Nursery", "Education", "Mai Abdallah"], ["Cleopatra Perfumes", "Retail", "Aya Ramzy"], ["Nasr City Motors", "Automotive", "Ehab Lotfy"],
    ["Green Leaf Organic", "Retail", "Reem Shaker"], ["Vision Eye Clinic", "Healthcare", "Dr. Tarek Helmy"], ["Pizza Station", "Restaurants", "Mohamed Anwar"],
    ["Elegant Weddings", "Events", "Nada Kamel"], ["Sheikh Zayed Dental", "Healthcare", "Dr. Rana Saber"], ["Power Gym Maadi", "Fitness", "Hossam Eid"],
    ["Book Corner", "Retail", "Ola Mahmoud"], ["Shams Solar", "Industrial", "Mostafa Riad"], ["Crave Burger", "Restaurants", "Seif Ashraf"],
    ["Royal Clinic Derma", "Healthcare", "Dr. Sally Nour"], ["Masr Logistics", "Services", "Gamal Fekry"], ["Cozy Home Decor", "Retail", "Hend Yehia"],
    ["Downtown Barber", "Beauty", "Ayman Said"], ["Oasis Water Parks", "Hospitality", "Sherif Lotfy"], ["Swift Courier", "Services", "Bassem Adly"],
    ["Mediterranean Fish Market", "Restaurants", "Ramy Fawzy"], ["Pro Dental Lab", "Healthcare", "Dr. Waleed Zein"], ["Blue Lagoon Diving", "Travel", "Ali Mekky"],
    ["Hayat Pharmacy", "Healthcare", "Dr. Sameh Nasr"], ["Saray Events Hall", "Events", "Khaled Abdelaziz"], ["Kids Planet Toys", "Retail", "Marwa Hany"],
    ["Ebda3 Print Shop", "Services", "Tarek Mounir"], ["Roastery Café", "Restaurants", "Hossam Fikry"], ["Dr. Karim Clinic", "Healthcare", "Dr. Karim Abdelrahman"],
    ["Zahra Clothing Brand", "Retail", "Zahra Ibrahim"], ["Maestro Music Academy", "Education", "Hany Shenouda"],
  ];
  const cities = ["Cairo", "Giza", "Alexandria", "New Cairo", "6th of October", "Mansoura", "Tanta", "Sheikh Zayed"];
  const sourceWeights: LeadSource[] = ["google_maps", "google_maps", "google_maps", "facebook", "facebook", "instagram", "website", "referral", "whatsapp"];
  const stageWeights: LeadStage[] = ["new", "new", "new", "new", "contacted", "contacted", "contacted", "audit", "audit", "quote", "quote", "negotiation", "won", "lost", "lost"];
  const tagsPool = ["Hot", "Has website", "No website", "WhatsApp only", "Decision maker", "Budget OK", "Follow up"];
  const lostReasons = ["Price or budget", "Postponed decision", "No reply", "Chose a competitor"];
  const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const leads: Lead[] = [];
  const activities: Activity[] = [];
  let actN = 0;
  const act = (a: Omit<Activity, "id" | "unitId" | "clientId" | "projectId"> & Partial<Pick<Activity, "clientId" | "projectId">>) =>
    activities.push({ id: `act_${++actN}`, unitId, clientId: null, projectId: null, ...a });

  companies.forEach(([company, industry, contactName], i) => {
    // The last three are existing clients; give them a won deal
    const isClient = i >= companies.length - 4 && i < companies.length - 1;
    const stage: LeadStage = i === 0 ? "quote" : isClient ? "won" : pick(stageWeights);
    const source = pick(sourceWeights);
    const created = int(1, 75);
    const service = pick(services);
    const value = Math.round((service.priceFrom * (1 + rnd() * 1.2)) / 500) * 500;
    const phone = `+20 1${pick(["0", "1", "2", "5"])} ${int(1000, 9999)} ${int(1000, 9999)}`;
    const hasSite = rnd() > 0.4;
    const stageAgo = Math.max(0, created - int(0, created));
    const lastContact = stage === "new" ? null : ago(Math.max(0, stageAgo - int(0, 3)), int(9, 17));
    const roll = rnd();
    const follow = stage === "won" || stage === "lost" ? null : roll < 0.12 ? today(int(10, 18)) : roll < 0.2 ? ago(int(1, 4)) : roll < 0.6 ? ahead(int(1, 6)) : null;
    const id = `lead_${slug(company)}`;
    const lead: Lead = {
      id, unitId, company, contactName, phone,
      email: rnd() > 0.35 ? `${slug(contactName.replace("Dr. ", "")).split("-")[0]}@${slug(company).slice(0, 14)}.com` : "",
      website: hasSite ? `${slug(company).replace(/-/g, "")}.com` : "",
      city: pick(cities), industry, source,
      stage, serviceId: service.id, value,
      ownerId: pick(sales),
      tags: Array.from(new Set([pick(tagsPool), ...(rnd() > 0.6 ? [pick(tagsPool)] : [])])),
      notes: i === 0 ? "Owner wants automatic replies on Instagram and WhatsApp for membership prices. Two branches." : "",
      lostReason: stage === "lost" ? pick(lostReasons) : null,
      clientId: null, importId: null,
      createdAt: ago(created, int(9, 18)),
      stageChangedAt: ago(stageAgo, int(9, 18)),
      lastContactAt: lastContact,
      nextFollowUpAt: follow,
    };
    if (i === 0) {
      lead.city = "Cairo"; lead.source = "facebook"; lead.serviceId = "svc_autoreply"; lead.value = 35000; lead.ownerId = "u_omar";
      lead.tags = ["Hot", "Decision maker"]; lead.website = "alphafitness.eg"; lead.email = "ahmed@alphafitness.eg"; lead.phone = "+20 10 1234 5678";
      lead.nextFollowUpAt = today(13);
    }
    leads.push(lead);

    act({ leadId: id, type: "system", text: "", meta: { event: "created", source }, userId: lead.ownerId, at: lead.createdAt });
    if (stage !== "new") {
      act({ leadId: id, type: pick(["call", "whatsapp"] as const), text: pick(["First call, interested and asked for prices", "Sent WhatsApp intro and demo video", "Talked to the owner, wants to see a demo"]), userId: lead.ownerId, at: lastContact ?? lead.stageChangedAt });
      act({ leadId: id, type: "stage", text: "", meta: { event: "stage", stage }, userId: lead.ownerId, at: lead.stageChangedAt });
    }
  });

  // Clients: three won deals + one paused client without a lead
  const clientRows = [
    { lead: "lead_roastery-caf", id: "cl_roastery", name: "Roastery Café", contact: "Hossam Fikry", industry: "Restaurants", city: "Cairo", phone: "+20 10 5566 7788", since: 62 },
    { lead: "lead_dr-karim-clinic", id: "cl_karim", name: "Dr. Karim Clinic", contact: "Dr. Karim Abdelrahman", industry: "Healthcare", city: "Giza", phone: "+20 11 2233 4455", since: 48 },
    { lead: "lead_zahra-clothing-brand", id: "cl_zahra", name: "Zahra Clothing Brand", contact: "Zahra Ibrahim", industry: "Retail", city: "Alexandria", phone: "+20 12 9988 7766", since: 35 },
  ];
  const clients: DB["clients"] = clientRows.map((c) => ({
    id: c.id, unitId, name: c.name, contactName: c.contact, phone: c.phone,
    email: `hello@${slug(c.name).replace(/-/g, "")}.com`, city: c.city, industry: c.industry,
    driveUrl: "https://drive.google.com/drive/folders/demo", leadId: c.lead, status: "active" as const, createdAt: ago(c.since),
  }));
  clients.push({ id: "cl_nile", unitId, name: "Nile Dental Center", contactName: "Dr. Mai Sherif", phone: "+20 10 4455 1122", email: "info@niledental.com", city: "Cairo", industry: "Healthcare", driveUrl: "https://drive.google.com/drive/folders/demo", leadId: null, status: "paused", createdAt: ago(95) });
  for (const c of clientRows) {
    const l = leads.find((x) => x.id === c.lead);
    if (l) { l.clientId = c.id; l.stage = "won"; l.stageChangedAt = ago(c.since); l.nextFollowUpAt = null; }
  }

  const projects: Project[] = [
    { id: "prj_roastery", unitId, clientId: "cl_roastery", serviceId: "svc_autoreply", name: "Social media auto-reply", stage: "testing", progress: 57, value: 30000, ownerId: "u_marwan", startDate: ago(40), dueDate: ahead(3), driveUrl: "https://drive.google.com/drive/folders/demo", automations: [{ name: "Roastery_AutoReply", status: "active", runs: 1240 }], createdAt: ago(40) },
    { id: "prj_karim", unitId, clientId: "cl_karim", serviceId: "svc_crm", name: "Patient booking CRM", stage: "build", progress: 35, value: 26000, ownerId: "u_marwan", startDate: ago(20), dueDate: ahead(12), driveUrl: "https://drive.google.com/drive/folders/demo", automations: [{ name: "Karim_Bookings_Sync", status: "paused", runs: 86 }], createdAt: ago(20) },
    { id: "prj_zahra", unitId, clientId: "cl_zahra", serviceId: "svc_crm", name: "Full sales system", stage: "discovery", progress: 10, value: 20000, ownerId: "u_omar", startDate: ago(6), dueDate: ahead(24), driveUrl: "https://drive.google.com/drive/folders/demo", automations: [], createdAt: ago(6) },
    { id: "prj_karim_care", unitId, clientId: "cl_karim", serviceId: "svc_care", name: "Monthly care plan", stage: "support", progress: 100, value: 5200, ownerId: "u_marwan", startDate: ago(45), dueDate: ahead(15), driveUrl: "", automations: [{ name: "Karim_Reminders", status: "active", runs: 412 }], createdAt: ago(45) },
    { id: "prj_nile", unitId, clientId: "cl_nile", serviceId: "svc_starter", name: "Website form to WhatsApp", stage: "live", progress: 100, value: 9000, ownerId: "u_marwan", startDate: ago(90), dueDate: ago(80), driveUrl: "", automations: [{ name: "Nile_Form_Alerts", status: "error", runs: 2310 }], createdAt: ago(90) },
  ];

  const tasks: Task[] = [];
  let taskN = 0;
  const task = (t: Omit<Task, "id" | "unitId" | "createdAt">) => tasks.push({ id: `task_${++taskN}`, unitId, createdAt: ago(int(2, 20)), ...t });
  task({ projectId: "prj_roastery", leadId: null, title: "Set up customer reply templates", status: "done", priority: "medium", assigneeId: "u_marwan", dueDate: ago(5) });
  task({ projectId: "prj_roastery", leadId: null, title: "Connect Meta API to the Facebook page", status: "done", priority: "high", assigneeId: "u_marwan", dueDate: ago(3) });
  task({ projectId: "prj_roastery", leadId: null, title: "Test the n8n flow on live messages", status: "review", priority: "high", assigneeId: "u_marwan", dueDate: ago(0, 16) });
  task({ projectId: "prj_roastery", leadId: null, title: "Review the price list with the client", status: "doing", priority: "medium", assigneeId: "u_omar", dueDate: ahead(1) });
  task({ projectId: "prj_roastery", leadId: null, title: "Handover meeting and training", status: "todo", priority: "low", assigneeId: "u_omar", dueDate: ahead(3) });
  task({ projectId: "prj_karim", leadId: null, title: "Map the booking flow with reception", status: "done", priority: "high", assigneeId: "u_marwan", dueDate: ago(10) });
  task({ projectId: "prj_karim", leadId: null, title: "Build the patients table and stages", status: "doing", priority: "high", assigneeId: "u_marwan", dueDate: ahead(2) });
  task({ projectId: "prj_karim", leadId: null, title: "WhatsApp reminder 24h before visits", status: "todo", priority: "medium", assigneeId: "u_marwan", dueDate: ahead(6) });
  task({ projectId: "prj_zahra", leadId: null, title: "Discovery call: current sales process", status: "doing", priority: "high", assigneeId: "u_omar", dueDate: ago(0, 15) });
  task({ projectId: "prj_zahra", leadId: null, title: "Collect product catalog sheet", status: "todo", priority: "medium", assigneeId: "u_sara", dueDate: ahead(4) });
  task({ projectId: "prj_nile", leadId: null, title: "Fix failing WhatsApp alert node", status: "todo", priority: "high", assigneeId: "u_marwan", dueDate: ago(1) });
  task({ projectId: null, leadId: "lead_alpha-fitness-gym", title: "Send revised quote to Alpha Fitness", status: "todo", priority: "high", assigneeId: "u_omar", dueDate: ago(0, 14) });
  task({ projectId: null, leadId: null, title: "Prepare December report for founders", status: "todo", priority: "low", assigneeId: "u_omar", dueDate: ahead(5) });

  const quotes: Quote[] = [
    { id: "q_1", unitId, number: "Q-2026-031", leadId: "lead_alpha-fitness-gym", clientId: null, items: [{ description: "Instagram + WhatsApp auto-reply setup", qty: 1, price: 28000 }, { description: "Monthly support (first 3 months)", qty: 3, price: 2500 }], discount: 0, status: "sent", issueDate: ago(4), validUntil: ahead(10), notes: "" },
    { id: "q_2", unitId, number: "Q-2026-030", leadId: null, clientId: "cl_zahra", items: [{ description: "Sales system (CRM) setup", qty: 1, price: 20000 }], discount: 0, status: "accepted", issueDate: ago(9), validUntil: ahead(5), notes: "" },
    { id: "q_3", unitId, number: "Q-2026-029", leadId: null, clientId: "cl_karim", items: [{ description: "Patient booking CRM", qty: 1, price: 26000 }], discount: 0, status: "accepted", issueDate: ago(24), validUntil: ago(10), notes: "" },
    { id: "q_4", unitId, number: "Q-2026-028", leadId: null, clientId: null, items: [{ description: "Starter automation package", qty: 1, price: 8500 }], discount: 10, status: "draft", issueDate: ago(1), validUntil: ahead(14), notes: "" },
    { id: "q_5", unitId, number: "Q-2026-027", leadId: null, clientId: "cl_nile", items: [{ description: "Custom automation", qty: 1, price: 32000 }], discount: 5, status: "rejected", issueDate: ago(30), validUntil: ago(16), notes: "" },
  ];
  // Attach the draft and pipeline quotes to real leads in quote/negotiation
  const quoteLeads = leads.filter((l) => (l.stage === "quote" || l.stage === "negotiation") && l.id !== "lead_alpha-fitness-gym");
  if (quoteLeads[0]) quotes[3].leadId = quoteLeads[0].id;

  const invoices: Invoice[] = [
    { id: "inv_14", unitId, number: "INV-2026-014", clientId: "cl_roastery", projectId: "prj_roastery", items: [{ description: "Second payment: auto-reply", qty: 1, price: 15000 }], discount: 0, sent: true, issueDate: ago(15), dueDate: ahead(5), notes: "" },
    { id: "inv_13", unitId, number: "INV-2026-013", clientId: "cl_karim", projectId: "prj_karim_care", items: [{ description: "Monthly care plan", qty: 1, price: 5200 }], discount: 0, sent: true, issueDate: ago(24), dueDate: ago(10), notes: "" },
    { id: "inv_12", unitId, number: "INV-2026-012", clientId: "cl_zahra", projectId: "prj_zahra", items: [{ description: "Full sales system: 50% upfront", qty: 1, price: 10000 }], discount: 0, sent: true, issueDate: ago(6), dueDate: ahead(8), notes: "" },
    { id: "inv_11", unitId, number: "INV-2026-011", clientId: "cl_karim", projectId: "prj_karim", items: [{ description: "Patient booking CRM: 50% upfront", qty: 1, price: 13000 }], discount: 0, sent: true, issueDate: ago(20), dueDate: ago(13), notes: "" },
    { id: "inv_10", unitId, number: "INV-2026-010", clientId: "cl_roastery", projectId: "prj_roastery", items: [{ description: "First payment: auto-reply", qty: 1, price: 15000 }], discount: 0, sent: true, issueDate: ago(40), dueDate: ago(33), notes: "" },
    { id: "inv_09", unitId, number: "INV-2026-009", clientId: "cl_nile", projectId: "prj_nile", items: [{ description: "Website form to WhatsApp", qty: 1, price: 9000 }], discount: 0, sent: true, issueDate: ago(90), dueDate: ago(83), notes: "" },
    { id: "inv_15", unitId, number: "INV-2026-015", clientId: "cl_karim", projectId: "prj_karim_care", items: [{ description: "Monthly care plan", qty: 1, price: 5200 }], discount: 0, sent: false, issueDate: ago(0), dueDate: ahead(14), notes: "" },
  ];
  const payments: Payment[] = [
    { id: "pay_1", unitId, invoiceId: "inv_14", amount: 5000, method: "instapay", date: ago(3), reference: "IP-77120" },
    { id: "pay_2", unitId, invoiceId: "inv_12", amount: 10000, method: "bank", date: ago(2), reference: "CIB-55102" },
    { id: "pay_3", unitId, invoiceId: "inv_11", amount: 13000, method: "bank", date: ago(14), reference: "CIB-54011" },
    { id: "pay_4", unitId, invoiceId: "inv_10", amount: 15000, method: "vodafone_cash", date: ago(35), reference: "VC-1180" },
    { id: "pay_5", unitId, invoiceId: "inv_09", amount: 9000, method: "cash", date: ago(84), reference: "" },
  ];

  act({ leadId: null, clientId: "cl_zahra", projectId: null, type: "system", text: "", meta: { event: "payment", name: "Zahra Clothing Brand", amount: 10000 }, userId: "u_omar", at: ago(2, 12) });
  act({ leadId: null, clientId: "cl_roastery", projectId: "prj_roastery", type: "system", text: "", meta: { event: "flow_runs", name: "Roastery_AutoReply", count: 32 }, userId: "u_marwan", at: ago(0, 9) });

  return {
    version: 1,
    units: [
      { id: "solutions", name: "Tech Solutions", active: true },
      { id: "academy", name: "Academy", active: false },
      { id: "training", name: "Training", active: false },
    ],
    users,
    leads,
    activities,
    clients,
    projects,
    tasks,
    services,
    quotes,
    invoices,
    payments,
    imports: [],
    notifications: [
      { id: "n_1", unitId, kind: "invoice_overdue", subject: "INV-2026-013", href: "/invoices", read: false, at: ago(0, 8) },
      { id: "n_2", unitId, kind: "flow_failed", subject: "Nile_Form_Alerts", href: "/projects/prj_nile", read: false, at: ago(0, 7) },
      { id: "n_3", unitId, kind: "quote_opened", subject: "Alpha Fitness Gym", href: "/leads/lead_alpha-fitness-gym", read: false, at: ago(1, 18) },
      { id: "n_4", unitId, kind: "payment_received", subject: "Zahra Clothing Brand", amount: 10000, href: "/payments", read: true, at: ago(2, 12) },
    ],
    settings: {
      companyName: "Syncra Solutions",
      companyEmail: "hello@syncra.solutions",
      companyPhone: "+20 100 000 0000",
      companyAddress: "Cairo, Egypt",
      invoiceNotes: "Payment by bank transfer, InstaPay or Vodafone Cash within 7 days.",
      templates: [
        { id: "tpl_quote", name: "Standard quote", kind: "quote", url: "https://docs.google.com/document/d/syncra-quote-template" },
        { id: "tpl_contract", name: "Service contract", kind: "contract", url: "https://docs.google.com/document/d/syncra-contract-template" },
        { id: "tpl_minutes", name: "Discovery meeting minutes", kind: "minutes", url: "https://docs.google.com/document/d/syncra-minutes-template" },
        { id: "tpl_handover", name: "Final handover report", kind: "handover", url: "https://docs.google.com/document/d/syncra-handover-template" },
      ],
      currency: "EGP",
      tags: tagsPool,
      lostReasons,
      industries: Array.from(new Set(companies.map((c) => c[1]))).sort(),
      cities,
    },
  };
}
