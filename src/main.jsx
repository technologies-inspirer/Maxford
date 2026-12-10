import { createRoot } from 'react-dom/client';
import { LoadingScreen } from './loading/LoadingScreen.jsx';
import '../data.js';
import '../books/library.js';
import '../books/zones.js';
import '../books/activities.js';
import '../styles.css';
import './theme.css';

const root = createRoot(document.getElementById('root'));
root.render(<LoadingScreen />);

// Each book's activities live in their own file (books/activities-<book>.js, written by tools/make_<book>.py).
// Add an import for a new book here; docs/adding-a-book.md lists the steps.
async function startApp() {
  // locked book pages open through the service worker (src/bookLock.js); start it first. Unlocked pages load directly,
  // so a page opener left from the locked site is removed (one reload when it still controls this page).
  try {
    const lock = await import('./bookLock.js');
    if (lock.BOOKS_LOCKED) await lock.startBookLock();
    else if (await lock.stopBookLock() && !sessionStorage.getItem('book-lock-removed')) {
      sessionStorage.setItem('book-lock-removed', '1');
      location.reload();
      return;
    }
  } catch (error) { console.warn('Book pages: could not set up the page opener.', error); }
  const minimumStartup = new Promise(resolve => setTimeout(resolve, 1000));   // the owl shows briefly, not for long
  await Promise.all([
    import('../books/activities-maxford.js'),
    import('../books/say-words-maxford.js'),
    import('../books/activities-maxford-maths.js'),
    import('../books/activities-maxford-english4.js'),
    import('../books/activities-maxford-urdu5.js'),
    import('../books/game-crops.js'),
    import('../books/questions.js'),
    import('../books/questions-maxford.js'),
    import('../books/questions-maxford-english4.js'),
    import('../books/questions-maxford-english5.js'),
    import('../books/questions-maxford-maths.js'),
    import('../books/questions-maxford-maths4.js'),
    import('../books/questions-maxford-maths5.js'),
    import('../books/questions-maxford-urdu.js'),
    import('../books/questions-maxford-urdu4.js'),
    import('../books/questions-maxford-urdu5.js')
  ]);
  // the publisher's video buttons add to the pages the files above fill in, so they load after them
  await import('../books/activities-maxford-videos.js');
  // the English 3+ word games' pictures measured whole (over books/game-crops.js), loaded after it
  await import('../books/game-pictures-maxford.js');
  const { App } = await import('./App.jsx');
  await minimumStartup;
  root.render(<App />);
}

startApp().catch(error => {
  console.error('Could not load the interactive book data.', error);
  root.render(<p role="alert">Could not load the book data. Refresh the page or check the network connection.</p>);
});
