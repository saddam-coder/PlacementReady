// Skills outside computing. Format: id | name | study hours | aliases | topics | two questions.
// An alias starting with "=" is case-sensitive (short forms that are also ordinary words).
const TABLE = `
autocad|AutoCAD|15|autocad, auto cad|2D drafting, layers, dimensioning, plotting|What are layers used for?|How do you check a drawing before issue?
solidworks|3D CAD modelling|20|solidworks, solid works, catia, creo, fusion 360, 3d modelling, 3d modeling|part modelling, assemblies, drawings, design intent|How do you capture design intent in a model?|How do you check an assembly for interference?
fea|Simulation and analysis|25|ansys, finite element, =FEA, =CFD|meshing, boundary conditions, result validation|How do you know a mesh is fine enough?|How would you validate a simulation result?
manufacturing|Manufacturing processes|18|manufacturing process, manufacturing processes, machining, =CNC, welding, casting|machining, forming, joining, process selection|How would you choose a process for a part?|What causes common welding defects?
thermo|Thermodynamics and fluids|20|thermodynamics, fluid mechanics, heat transfer, =HVAC|energy balance, cycles, flow, heat exchange|Explain the second law with an example.|What causes pressure loss in a pipe?
quality|Quality and lean methods|12|six sigma, lean manufacturing, quality control, quality assurance, =5S, kaizen, =FMEA|root cause analysis, control charts, waste reduction|How do you find the root cause of a defect?|What does a control chart tell you?
safety|Workplace safety|8|industrial safety, workplace safety, occupational safety, =HSE, =OSHA|hazard identification, permits, protective equipment|How do you assess a hazard?|What would you do on seeing an unsafe act?
staad|Structural analysis|25|staad, etabs, structural analysis, structural design, =RCC|loads, bending, shear, reinforcement, design codes|How do you estimate loads on a beam?|Why is steel placed in the tension zone?
surveying|Surveying|15|surveying, total station, land survey|levelling, traversing, total station, error checks|How do you check a levelling run?|What does a total station measure?
estimation|Estimation and costing|14|quantity surveying, estimation and costing, cost estimation, bill of quantities, =BOQ|quantity take-off, rate analysis, budgets|How do you prepare a bill of quantities?|What goes into a unit rate?
site|Site execution|14|site supervision, site execution, construction management|scheduling, material checks, quality at site|How do you handle a delay on site?|What do you check before a concrete pour?
planning-tools|Project planning tools|12|primavera, ms project, microsoft project, gantt|work breakdown, dependencies, critical path|What is the critical path?|How do you recover a slipping schedule?
circuits|Circuit analysis and electronics|20|circuit analysis, circuit design, analog electronics, digital electronics|network laws, amplifiers, logic design|How would you debug a circuit that gives no output?|What does an op-amp do?
power|Electrical power systems|20|power systems, electrical machines, switchgear, transformers|generation, protection, machines, load flow|Why is power transmitted at high voltage?|How does a relay protect a system?
plc|PLC and automation|20|=PLC, =SCADA, industrial automation|ladder logic, sensors, actuators, interlocks|What is an interlock?|How would you trace a fault in ladder logic?
matlab|MATLAB|15|matlab, simulink|matrices, scripting, plotting, simulation|How do you vectorise a loop?|When would you use Simulink?
embedded|Embedded systems and IoT|25|embedded systems, embedded c, arduino, raspberry pi, microcontroller, microcontrollers, =IoT|GPIO, timers, interrupts, serial protocols|What is an interrupt?|How do I2C and SPI differ?
vlsi|VLSI design|30|=VLSI, verilog, vhdl, =FPGA|RTL design, testbenches, timing|What is setup time?|How do blocking and non-blocking assignments differ?
process|Chemical process engineering|25|process engineering, mass transfer, chemical reaction, aspen hysys, aspen plus, distillation|material balance, unit operations, process simulation|How do you set up a mass balance?|What affects distillation efficiency?
lab|Laboratory techniques|15|laboratory techniques, lab techniques, =HPLC, =PCR, titration, chromatography, spectroscopy, =GLP|sample handling, instruments, records, lab safety|How do you avoid contaminating a sample?|How do you calibrate an instrument?
digital-marketing|Digital marketing|18|digital marketing, social media marketing, performance marketing, google ads, meta ads|channels, targeting, budgets, campaign metrics|How would you measure a campaign?|How do reach and engagement differ?
seo|SEO and content writing|12|=SEO, content writing, content marketing, copywriting|keywords, search intent, headlines, editing|How do you choose keywords?|How would you rewrite a weak headline?
sales|Sales and negotiation|10|sales, negotiation, lead generation, business development|prospecting, objections, closing, follow-up|Sell me this pen.|How do you answer "it costs too much"?
market-research|Market research|12|market research, consumer behaviour, consumer behavior, competitor analysis|surveys, sampling, segmentation, insights|How would you size a market?|What makes a survey question biased?
crm|CRM tools|8|=CRM, salesforce, hubspot, zoho|pipelines, records, reports|What belongs in a sales pipeline?|How do you keep customer data clean?
accounting|Accounting|25|accounting, accountancy, bookkeeping, journal entries, ledger, balance sheet, accounts payable, accounts receivable|journals, ledgers, final accounts, reconciliation|How do the three financial statements link?|What is accrual accounting?
tally|Tally and accounting software|10|=Tally, tally prime, tally erp, quickbooks|vouchers, inventory, reports|How do you correct a wrong voucher?|How do you reconcile a bank statement?
tax|Taxation and GST|20|taxation, income tax, =GST, =TDS, tax filing|GST returns, income tax heads, TDS, due dates|What is input tax credit?|How do direct and indirect taxes differ?
finance|Financial analysis|20|financial analysis, financial modelling, financial modeling, valuation, ratio analysis, budgeting|ratios, cash flow, forecasting, valuation|Which ratios show liquidity?|Why can a profitable firm run out of cash?
audit|Auditing and compliance|18|auditing, internal audit, statutory audit, compliance|evidence, sampling, internal controls|What is an internal control?|What would you do if you found a mismatch?
hr|Human resources and recruitment|12|human resources, recruitment, talent acquisition, onboarding, payroll, employee engagement|hiring funnel, interviews, onboarding, payroll basics|How would you screen 200 applications fairly?|How would you reduce early attrition?
supply|Supply chain and logistics|18|supply chain, logistics, inventory management, procurement, warehouse management|forecasting, reorder points, vendors, transport|What is safety stock?|How would you choose a supplier?
sap|SAP or ERP|20|=SAP, =ERP|modules, master data, transactions|What is master data?|Why do firms use an ERP?
project-management|Project management|15|project management, =PMP, =Agile, =Scrum|scope, schedule, risk, stakeholders|How do you handle a change in scope?|How do you track project risk?
graphic-design|Graphic design|18|photoshop, illustrator, coreldraw, graphic design, =Canva|layout, typography, colour, export formats|How do raster and vector images differ?|Walk me through one design decision.
ui-ux|UI and UX design|20|=UI/UX, =UX, user experience, figma, wireframing, prototyping|user research, wireframes, prototypes, usability tests|How do you test a design with users?|What makes a form easy to use?
video|Video editing|15|video editing, premiere pro, after effects, final cut, davinci resolve|cuts, audio, colour, export|How do you pace an edit?|How do you fix poor audio?
patient|Patient care|30|patient care, nursing care, vital signs, patient assessment, bedside care|assessment, vital signs, documentation, hygiene|Which vital signs do you check first and why?|How do you calm an anxious patient?
clinical|Clinical protocols and infection control|15|infection control, =CPR, =BLS, =ACLS, first aid, sterilisation, sterilization, clinical protocols|hand hygiene, asepsis, emergency response|What are the moments for hand hygiene?|What do you do first when someone collapses?
pharma|Pharmacology and dispensing|25|pharmacology, dispensing, pharmacovigilance, drug safety, =GMP|drug classes, interactions, safe dispensing, records|How do you check a prescription before dispensing?|What is an adverse drug reaction?
food|Food production and service|20|food production, food and beverage, culinary, food safety, =HACCP, =FSSAI, housekeeping|kitchen operations, hygiene, service standards|How do you prevent cross-contamination?|How would you handle a complaint about a dish?
front-office|Front office and guest relations|10|front office, guest relations, hotel operations, reservations|check-in, reservations, complaints, upselling|How do you handle an overbooking?|How do you deal with an angry guest?
legal|Legal research and drafting|25|legal research, legal drafting, contract drafting, contract law, litigation, case law|research method, drafting, citations, contracts|What makes a contract valid?|How do you research a point of law?
teaching|Teaching and lesson planning|15|teaching, lesson plan, lesson planning, classroom management, curriculum|objectives, lesson design, assessment, engagement|How would you teach a topic to a weak class?|How do you know students understood?
customer|Customer service|8|customer service, customer support, customer handling, client relations|listening, resolution, escalation|Describe how you would handle an upset customer.|When should you escalate?
problem|Problem solving and aptitude|20|problem solving, problem-solving, analytical skills, aptitude, logical reasoning|quantitative aptitude, reasoning, structured thinking|Describe a hard problem you solved.|How would you break down an unfamiliar problem?
leadership|Leadership|6|leadership, team lead, led a team, event coordination|STAR stories about ownership and decisions|Describe a time you led people.|How do you handle a teammate who is not contributing?
`;

export const SECTOR_SKILLS = TABLE.trim().split('\n').map((row) => {
  const [id, name, hours, aliases, topics, ...questions] = row.split('|').map((part) => part.trim());
  const list = aliases.split(',').map((a) => a.trim());
  return {
    id, name, hours: Number(hours), topics, questions,
    aliases: list.filter((a) => !a.startsWith('=')),
    exact: list.filter((a) => a.startsWith('=')).map((a) => a.slice(1)),
  };
});
