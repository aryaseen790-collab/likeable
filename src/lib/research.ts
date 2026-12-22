// Published studies the test's questions and the site's guides draw on, shown in
// the homepage's "research" section. Each finding is a plain-language summary of
// the paper's main result; keep it that way (no claims beyond what the paper says).
export type Study = { finding: string; authors: string; year: number; title: string; journal: string; ref: string; doi: string };

export const studies: Study[] = [
  {
    finding: 'People judge others on two universal dimensions, warmth and competence, and warmth is judged first and carries more weight.',
    authors: 'Fiske, S. T., Cuddy, A. J. C., & Glick, P.',
    year: 2007,
    title: 'Universal dimensions of social cognition: Warmth and competence',
    journal: 'Trends in Cognitive Sciences',
    ref: '11(2), 77–83',
    doi: '10.1016/j.tics.2006.11.005',
  },
  {
    finding: 'Likeability can be measured: the Reysen Likability Scale rates how friendly, warm and approachable a person seems.',
    authors: 'Reysen, S.',
    year: 2005,
    title: 'Construction of a new scale: The Reysen Likability Scale',
    journal: 'Social Behavior and Personality',
    ref: '33(2), 201–208',
    doi: '10.2224/sbp.2005.33.2.201',
  },
  {
    finding: 'People decide how likeable and trustworthy a face looks within a tenth of a second, and longer looks mostly add confidence.',
    authors: 'Willis, J., & Todorov, A.',
    year: 2006,
    title: 'First impressions: Making up your mind after a 100-ms exposure to a face',
    journal: 'Psychological Science',
    ref: '17(7), 592–598',
    doi: '10.1111/j.1467-9280.2006.01750.x',
  },
  {
    finding: 'After a conversation, people consistently underestimate how much the other person liked them: the “liking gap”.',
    authors: 'Boothby, E. J., Cooney, G., Sandstrom, G. M., & Clark, M. S.',
    year: 2018,
    title: 'The liking gap in conversations: Do people like us more than we think?',
    journal: 'Psychological Science',
    ref: '29(11), 1742–1756',
    doi: '10.1177/0956797618783714',
  },
  {
    finding: 'Asking more questions, especially follow-up questions, makes people like you more.',
    authors: 'Huang, K., Yeomans, M., Brooks, A. W., Minson, J., & Gino, F.',
    year: 2017,
    title: 'It doesn’t hurt to ask: Question-asking increases liking',
    journal: 'Journal of Personality and Social Psychology',
    ref: '113(3), 430–452',
    doi: '10.1037/pspi0000097',
  },
];
