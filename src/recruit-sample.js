const resume = (name, skills, projects) =>
  `${name}\n${name.split(' ')[0].toLowerCase()}@example.com\n\nSkills\n${skills}\n\nProjects\n${projects.join('\n')}\n`;

export const SAMPLE_OPENING = `Junior Web Developer

Requirements:
- JavaScript and HTML and CSS
- SQL
- Git
- Good communication

Nice to have:
- React
- Docker
`;

export const SAMPLE_RESUMES = [
  resume('Asha Rao', 'JavaScript, HTML, CSS, SQL, Git, React, Communication', ['Canteen app in React and JavaScript used by 300 students.', 'Stored 2000 records in SQL, tracked with Git.', 'Styled pages with HTML and CSS.']),
  resume('Vikram Shah', 'JavaScript, HTML, CSS, SQL, Git', ['Quiz site in JavaScript with HTML and CSS.']),
  resume('Sara Khan', 'Python, SQL, Communication', ['Sales report in SQL covering 5000 rows.']),
  resume('John Mathew', 'JavaScript, React, Docker, Git, Communication', ['Chat app with React and JavaScript for 50 users, shipped with Docker.']),
  resume('Meera Iyer', 'HTML, CSS, Communication, Teamwork', ['College fest website in HTML and CSS with 900 users.']),
];
