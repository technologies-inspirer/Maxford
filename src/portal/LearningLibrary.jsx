import { useEffect, useRef } from 'react';
import { learningClasses, getLearningSubjects, getLearningBooks, libraryLink, schoolAllowsSelection } from '../data/learningCatalog.js';
import { useDemo } from './DemoContext.jsx';
import { BookTile } from './BookCollection.jsx';
import { EmptyState } from './Shared.jsx';
import { LibraryBookIcon } from './LibraryIcons.jsx';
import { LearningScenery } from './LearningScenery.jsx';
import classSelectionTemplate from '../../assets/maxford-classes.jpg';
import maxfordMark from '../../assets/maxford-mark.png';
import { DashboardArtwork } from './DashboardArtwork.jsx';
import subjectSelectionTemplate from '../../assets/subject-selection-company-books.jpeg';
import subjectSelectionNursery from '../../assets/subject-selection-company-books-nursery.jpeg';
import subjectSelectionPrep from '../../assets/subject-selection-company-books-prep.jpeg';
import mathsSelectionTemplate from '../../assets/subject-maths-two-hands.png';
import mathsSelectionNursery from '../../assets/subject-maths-two-hands-nursery.png';
import mathsSelectionPrep from '../../assets/subject-maths-two-hands-prep.png';
import computerBookCover from '../../assets/subject-computer-book-behind-laptop.png';


// The books drawn on the subject cards carry the class's age: Play Group 3, Nursery 4, Prep 5.
const subjectArtByClass = {
  nursery: { subjects: subjectSelectionNursery, maths: mathsSelectionNursery },
  prep: { subjects: subjectSelectionPrep, maths: mathsSelectionPrep }
};
const subjectsWithArt = ['english', 'maths', 'urdu', 'computer', 'social-studies', 'science', 'islamiat'];

export function LearningLibrary({ segments = [], onBookOpen }) {
  const { account, assignedBooks, series: allSeries, customSubjects, subjectAssignments, libraryCards } = useDemo();
  // the classes, series and subjects this account may open (the server sends only those)
  const classes = learningClasses.filter(item => customSubjects.some(row => row.classId === item.id) && schoolAllowsSelection(account, { classId: item.id }));
  const titleRef = useRef(null);
  const selectedClass = classes.find(item => item.id === segments[0]);
  const classBooks = selectedClass ? getLearningBooks(assignedBooks, { classId: selectedClass.id }) : [];
  const series = selectedClass ? allSeries.filter(item => customSubjects.some(row => row.classId === selectedClass.id && row.seriesId === item.id)) : allSeries;
  const selectedSeries = series.find(item => item.id === segments[1]) || series.find(item => classBooks.some(item.of)) || series[0] || allSeries[0] || { id: '', name: '' };
  const selection = { classId: selectedClass?.id, seriesId: selectedSeries.id };
  const subjectOptions = selectedClass ? getLearningSubjects(classBooks, customSubjects, selection, subjectAssignments).filter(subject => schoolAllowsSelection(account, { ...selection, subjectId: subject.id })) : [];
  const selectedSubject = subjectOptions.find(item => item.id === segments[2]);
  const selectedBooks = selectedSubject ? getLearningBooks(assignedBooks, { ...selection, subjectId: selectedSubject.id }) : [];
  const step = !selectedClass ? 0 : !selectedSubject ? 1 : 2;
  const steps = [
    { label: 'Select Class', href: libraryLink() },
    { label: 'Select Subject', href: selectedClass && libraryLink(selectedClass.id, selectedSeries.id) },
    { label: 'Open Book' }
  ];
  const backHref = step === 0 ? '#/user' : step === 1 ? libraryLink() : libraryLink(selectedClass.id, selectedSeries.id);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [segments.join('/')]);

  return (
    <div className={`learning-library ${step === 0 ? 'library-class-selection' : step === 1 ? 'library-subject-selection' : 'library-open-selection'}`} style={{ '--class-template': `url("${classSelectionTemplate}")`, '--subject-template': `url("${subjectArtByClass[selectedClass?.id]?.subjects || subjectSelectionTemplate}")`, '--maths-template': `url("${subjectArtByClass[selectedClass?.id]?.maths || mathsSelectionTemplate}")`, '--computer-cover': `url("${subjectArtByClass[selectedClass?.id]?.computer || computerBookCover}")`, '--social-template': `url("${subjectArtByClass[selectedClass?.id]?.social || subjectSelectionTemplate}")`, '--science-template': `url("${subjectArtByClass[selectedClass?.id]?.science || subjectSelectionTemplate}")`, '--islamiat-template': `url("${subjectArtByClass[selectedClass?.id]?.islamiat || subjectSelectionTemplate}")` }}>
      {step === 2 && <LearningScenery />}
      <div className="library-navigation"><a className="library-back-link" href={backHref}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18" /></svg><span>{step === 0 ? 'Back to dashboard' : step === 1 ? 'Back to classes' : 'Back to subjects'}</span></a></div>
      <header className="library-heading portal-panel">
        <span className="library-heading-icon library-heading-mark">
          {step === 0 ? <DashboardArtwork variant="classes-mark" /> : <img src={maxfordMark} alt="" width="256" height="114" />}
        </span>
        <div>
          <h1 ref={titleRef} tabIndex="-1">Explore Books</h1>
          {selectedClass && <p>{selectedClass.name}{selectedSubject ? ` / ${selectedSubject.name}` : ''}</p>}
        </div>
        <DashboardArtwork variant="classes-top" />
      </header>
      <nav className="library-progress portal-panel" aria-label="Book selection progress" style={{ '--step-progress': `${step * 50}%` }}>
        <div className="library-progress-summary"><span>Your reading journey</span><span>Step {step + 1} of {steps.length}</span></div>
        <ol className="library-steps" aria-label="Book selection steps">
        {steps.map((item, index) => (
          <li key={item.label} className={index < step ? 'complete' : index === step ? 'current' : ''} aria-current={index === step ? 'step' : undefined}>
            {index < step ? <a href={item.href}><span className="library-step-number" aria-hidden="true">✓</span><span className="library-step-label">{item.label}</span><small>Completed · Change</small></a> : <div><span className="library-step-number" aria-hidden="true">{index + 1}</span><span className="library-step-label">{item.label}</span><small>{index === step ? 'You are here' : 'Up next'}</small></div>}
          </li>
        ))}
        </ol>
      </nav>
      {step === 0 ? (
        // The class cards always show, so Play Group, Nursery and Prep are there before their books arrive.
        <section aria-label="Select your class" className="library-choice-grid library-class-grid">
          {classes.map(item => {
            const count = getLearningBooks(assignedBooks, { classId: item.id }).length;
            const picture = libraryCards[`class:${item.id}`];
            return <a key={item.id} className={`library-choice-card library-class-card class-${item.id}${picture ? ' has-card-picture' : ''}`} href={libraryLink(item.id)}><span className="library-class-art" aria-hidden="true" style={picture ? { backgroundImage: `url("${picture}")` } : undefined} /><h2>{item.name}</h2><p>{count ? `${count} book${count === 1 ? '' : 's'} available` : 'No books available'}</p></a>;
          })}
        </section>
      ) : (
        <>
          {step === 1 && <section className="library-series" aria-label="Select series">
            <h2>Series</h2>
            <div className="library-series-options">
              {series.map(item => <a key={item.id} href={libraryLink(selectedClass.id, item.id)} className={selectedSeries.id === item.id ? 'selected' : ''} aria-current={selectedSeries.id === item.id ? 'true' : undefined}>{item.name}</a>)}
            </div>
          </section>}
          {step === 1 ? (
            subjectOptions.length ? <section className="library-choice-grid library-subject-grid" aria-label="Select your subject">
              {subjectOptions.map(subject => {
                const picture = libraryCards[`subject:${selectedClass.id}/${subject.id}`];
                const hasArtwork = subjectsWithArt.includes(subject.id) && !picture;
                const hasHeldBook = selectedSeries.id === 'maxford' && ['english', 'maths', 'urdu'].includes(subject.id);
                const cover = hasHeldBook && getLearningBooks(classBooks, { ...selection, subjectId: subject.id })[0]?.cover;
                return (
                  <a className={`library-choice-card library-subject-card library-class-card subject-${subject.id}`} key={subject.id} href={libraryLink(selectedClass.id, selectedSeries.id, subject.id)}>
                    <span className={picture ? 'library-subject-art library-card-picture' : hasArtwork ? 'library-subject-art' : 'library-subject-fallback'} aria-hidden="true" style={picture ? { backgroundImage: `url("${picture}")` } : undefined}>
                      {!hasArtwork && !picture && <LibraryBookIcon />}
                      {cover && <img className="library-held-book-cover" src={cover} alt="" />}
                    </span>
                    <h2><bdi>{subject.name}</bdi></h2>
                  </a>
                );
              })}
            </section> : <EmptyState title={assignedBooks.length ? 'No books available for this selection' : 'No books assigned'}>{assignedBooks.length ? `There are no assigned ${selectedSeries.name} books for ${selectedClass.name}. Choose another series or class.` : 'Contact your administrator to add books to your library.'}</EmptyState>
          ) : (
            <section className="library-results" aria-label={`${selectedSubject.name} books`}>
              <div className="portal-page-heading"><h2>{selectedSubject.name} books</h2><span className="portal-pill">{selectedBooks.length} available</span></div>
              {selectedBooks.length ? <div className="portal-book-grid">{selectedBooks.map(book => <BookTile key={book.id} book={book} onBookOpen={onBookOpen} showSeries={false} />)}</div> : <EmptyState title="No books added yet">Books for this subject will appear here when they are added.</EmptyState>}
            </section>
          )}
        </>
      )}
      {step === 2 && <DashboardArtwork variant="classes-ground" />}
    </div>
  );
}
