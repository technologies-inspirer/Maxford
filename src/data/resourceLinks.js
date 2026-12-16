// Resource destinations used by the dashboard and class resources page.
export const resourceLinks = [
  { id: 'dropbox', title: 'Activities & Resources', description: 'Browse learning materials for Play Group, Nursery and Prep.', action: 'Start Activity', url: '' },
  { id: 'paper-maker', title: 'Paper Maker', description: 'Sign in to prepare papers for your classroom.', action: 'Open Paper Maker', url: 'https://papermaker.impliesapp.com/account/login' },
  { id: 'resources-app', title: 'Fun Learning Apps', description: 'Explore, read and download books with the LearnBee app.', action: 'Explore Apps', url: 'https://play.google.com/store/apps/details?id=com.rza.bookseriesapp' },
  { id: 'school-management', title: 'School & Parent Portal', description: 'Sign in to manage your school.', action: 'Enter Portal', url: 'https://aims.inspirertechnologies.com/' }
];

// Maxford's own folder (daily lesson plans, syllabus breakdowns and flashcards of 3+, 4+ and 5+): one shared
// folder for every class, with a subfolder for each class inside it.
const maxfordFolder = 'https://www.dropbox.com/scl/fo/xhgefb64av4ayym27733p/AP7Zmrx3L7c-VPunn8J9Q5Q?rlkey=eaegi4p3vy5szjg75ftegcekd&st=dts3euvg&dl=0';

export const classResourceLinks = [
  { id: 'play-group', title: 'Play Group', url: maxfordFolder },
  { id: 'nursery', title: 'Nursery', url: maxfordFolder },
  { id: 'prep', title: 'Prep', url: maxfordFolder }
];
