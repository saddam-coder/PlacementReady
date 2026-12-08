const resume = (name, degree, skills, section, lines) => `${name}
${name.split(' ')[0].toLowerCase()}@example.com | linkedin.com/in/example

Education
${degree}

Skills
${skills}

${section}
${lines.join('\n')}
`;

const job = (title, required, preferred) =>
  `${title}\n\nRequirements:\n${required.map((r) => `- ${r}`).join('\n')}\n\nNice to have:\n${preferred.map((r) => `- ${r}`).join('\n')}\n`;

export const SAMPLES = {
  'Software': {
    resume: resume('Asha Rao', 'B.Tech in Computer Science, third year', 'Python, Java, SQL, HTML, CSS, Git, Teamwork', 'Projects',
      ['Library tracker: built a Python and SQL app used by 120 students.', 'Portfolio site: designed pages with HTML and CSS.']),
    job: job('Software Engineer Intern', ['Strong Python or Java programming', 'Data structures and algorithms', 'SQL and REST APIs', 'Git', 'Good communication'], ['React', 'Docker']),
  },
  'Mechanical': {
    resume: resume('Ravi Kumar', 'B.E. in Mechanical Engineering, final year', 'AutoCAD, SolidWorks, Welding, Teamwork', 'Projects',
      ['Go-kart chassis: modelled parts in SolidWorks and cut weight by 12%.', 'Workshop: practised machining and welding.']),
    job: job('Graduate Engineer Trainee', ['AutoCAD and SolidWorks', 'Manufacturing processes', 'Quality control and Six Sigma', 'Good communication'], ['ANSYS', 'MS Project']),
  },
  'Civil': {
    resume: resume('Neha Singh', 'B.Tech in Civil Engineering, final year', 'AutoCAD, Surveying, MS Excel', 'Industrial Training',
      ['Site supervision on a residential block for 60 hours.', 'Prepared drawings in AutoCAD.']),
    job: job('Junior Site Engineer', ['AutoCAD', 'Estimation and costing', 'Site execution', 'Surveying', 'Workplace safety'], ['STAAD', 'Primavera']),
  },
  'Marketing': {
    resume: resume('Imran Ali', 'MBA in Marketing, second year', 'Digital marketing, SEO, Canva, Communication', 'Internships',
      ['Ran social media marketing that reached 5000 users.', 'Wrote content for a student startup.']),
    job: job('Marketing Executive', ['Digital marketing and SEO', 'Market research', 'MS Excel', 'Communication', 'Sales and negotiation'], ['CRM', 'Video editing']),
  },
  'Accounting and finance': {
    resume: resume('Priya Nair', 'B.Com, final year', 'Tally, GST, Accounting, MS Excel', 'Internships',
      ['Reconciled 300 invoices in Tally at a local firm.', 'Assisted with GST returns.']),
    job: job('Accounts Associate', ['Accounting and bookkeeping', 'Tally', 'GST and TDS', 'Advanced MS Excel'], ['SAP', 'Financial analysis']),
  },
  'Nursing': {
    resume: resume('Mary Thomas', 'B.Sc. Nursing, final year', 'Patient care, First aid, Teamwork, Communication', 'Clinical Postings',
      ['Monitored vital signs for 40 patients in a general ward.', 'Followed infection control procedures.']),
    job: job('Staff Nurse', ['Patient care and patient assessment', 'Infection control and BLS', 'Communication', 'Teamwork'], ['Pharmacology', 'Leadership']),
  },
};
