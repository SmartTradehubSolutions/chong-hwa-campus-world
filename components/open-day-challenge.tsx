'use client';

import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { ArrowLeft, Check, Compass, Lightbulb } from 'lucide-react';
import Image from 'next/image';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import Panorama from './panorama';
import './open-day-challenge.css';

type Mission = 'hall' | 'library' | 'canteen';

type ChallengeProps = {
  mission: Mission;
  onSolved: () => void;
  onClose: () => void;
};

type Answers = {
  section: string;
  view: string;
  floor: string;
  meal: string;
  drink: string;
  change: string;
};

type AnswerProps = {
  answers: Answers;
  updateAnswer: (field: keyof Answers, value: string) => void;
};

const hallImage = 'guangqiantang-1.jpg';
const hallSections = [
  { id: 'A', description: 'Rows of white chairs in front of a balcony.' },
  {
    id: 'B',
    description: 'A raised platform with curtains and a bright screen.',
  },
  { id: 'C', description: 'More rows of white chairs alongside a balcony.' },
];
const libraryViews = [
  {
    id: 'A',
    image: 'pusatsumber-1.jpg',
    description: 'Rows of reading tables with yellow seats.',
  },
  {
    id: 'B',
    image: 'pusatsumber-3.jpg',
    description: 'A curved pale display table in front of dark bookshelves.',
  },
];

const budget = 1000;
const meals = [
  { name: 'Nasi lemak', cents: 550 },
  { name: 'Noodles', cents: 650 },
  { name: 'Fried rice', cents: 850 },
];
const drinks = [
  { name: 'Water', cents: 100 },
  { name: 'Chrysanthemum tea', cents: 200 },
  { name: 'Milo', cents: 250 },
];

const challenges = {
  hall: {
    title: 'Find the stage',
    description:
      'Find where performers would stand in the Kong Chen Hall photo. Mark its section.',
    hints: [
      'Look beyond the rows of white chairs.',
      'Find the curtains and the large, bright screen.',
      'The stage is in Section B, in the middle of the photo guide.',
    ],
    success:
      'Section B contains the stage. The chairs in front of it face the performers.',
  },
  library: {
    title: 'Match the library photo',
    description:
      'Find which library view contains this photo detail, then mark its floor.',
    hints: [
      'Compare the shape of the pale table and the shelves behind it.',
      'The clue shows a book display. The visitor directory tells you which floor has book displays.',
      'Choose View B and Level 13.',
    ],
    success: 'The curved display table is in View B, photographed on Level 13.',
  },
  canteen: {
    title: 'Make a canteen order',
    description:
      'Choose one meal and one drink for RM10 or less, then work out your change.',
    hints: [
      'Add the meal price and drink price. Together they need to cost RM10 or less.',
      'Subtract the order total from RM10 to find the change.',
      'Try nasi lemak and chrysanthemum tea. They cost RM7.50 together, leaving RM2.50.',
    ],
    success: 'Your order is within budget and the change matches the total.',
  },
};

const emptyAnswers: Answers = {
  section: '',
  view: '',
  floor: '',
  meal: '',
  drink: '',
  change: '',
};

function ringgit(cents: number) {
  return `RM${(cents / 100).toFixed(2)}`;
}

function orderTotal({ meal, drink }: Answers) {
  const mealPrice = meals.find((option) => option.name === meal)?.cents ?? 0;
  const drinkPrice = drinks.find((option) => option.name === drink)?.cents ?? 0;
  return mealPrice + drinkPrice;
}

function checkAnswer(mission: Mission, answers: Answers) {
  if (mission === 'hall') {
    if (!answers.section) return 'Mark a section of the photo first.';
    if (answers.section !== 'B')
      return 'That section shows seating. Look for the raised platform.';
    return '';
  }

  if (mission === 'library') {
    if (!answers.view || !answers.floor)
      return 'Choose a matching view and mark its floor.';
    if (answers.view !== 'B')
      return 'Compare the display table in the clue with both library views.';
    if (answers.floor !== '13')
      return 'You found the matching view. Check the floor in the visitor directory.';
    return '';
  }

  if (!answers.meal || !answers.drink)
    return 'Choose one meal and one drink first.';
  const total = orderTotal(answers);
  if (total > budget)
    return 'That order is over RM10. Choose a cheaper meal or drink.';

  const change = answers.change.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(change))
    return 'Enter your change in ringgit, using up to two decimal places.';
  const changeCents = Math.round(Number(change.replace(',', '.')) * 100);
  return changeCents === budget - total
    ? ''
    : 'Subtract your order total from RM10 and try again.';
}

function HallChallenge({ answers, updateAnswer }: AnswerProps) {
  const [exploring, setExploring] = useState(false);
  const sectionId = useId();

  return (
    <section
      className="open-day-puzzle-section"
      aria-label="Kong Chen Hall photo"
    >
      <figure className="open-day-puzzle-photo">
        {exploring ? (
          <Panorama image={hallImage} name="Kong Chen Hall" />
        ) : (
          <div className="open-day-hall-sections">
            <Image
              src={`/media/${hallImage}`}
              width={3008}
              height={1504}
              unoptimized
              alt="Kong Chen Hall, divided into three marked sections"
            />
            {hallSections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-label={`Section ${section.id}`}
                aria-describedby={`${sectionId}-${section.id}`}
                aria-pressed={answers.section === section.id}
                onClick={() => updateAnswer('section', section.id)}
              >
                <span aria-hidden="true">{section.id}</span>
                <span className="sr-only" id={`${sectionId}-${section.id}`}>
                  {section.description}
                </span>
              </button>
            ))}
          </div>
        )}
        <figcaption>
          <span>
            {answers.section
              ? `Section ${answers.section} marked`
              : 'Kong Chen Hall · School photograph'}
          </span>
          <button
            className="open-day-puzzle-text-button"
            type="button"
            onClick={() => setExploring(!exploring)}
          >
            <Compass size={16} aria-hidden="true" />
            {exploring ? 'Back to photo' : 'Explore in 360°'}
          </button>
        </figcaption>
      </figure>
    </section>
  );
}

function LibraryChallenge({ answers, updateAnswer }: AnswerProps) {
  const [exploring, setExploring] = useState(false);
  const photoId = useId();
  const selectedView = libraryViews.find((view) => view.id === answers.view);

  return (
    <div className="open-day-puzzle-section">
      <div className="open-day-library-comparison">
        <figure className="open-day-library-clue">
          <figcaption>Photo clue</figcaption>
          <div>
            <Image
              src="/media/pusatsumber-3.jpg"
              width={3008}
              height={1504}
              unoptimized
              alt="A curved pale display table with dark bookshelves behind it"
            />
          </div>
        </figure>
        <fieldset>
          <legend>Choose the matching view</legend>
          <div className="open-day-library-choices">
            {libraryViews.map((view) => (
              <button
                type="button"
                key={view.id}
                aria-label={`View ${view.id}`}
                aria-describedby={`${photoId}-${view.id}`}
                aria-pressed={answers.view === view.id}
                onClick={() => updateAnswer('view', view.id)}
              >
                <Image
                  src={`/media/${view.image}`}
                  width={3008}
                  height={1504}
                  unoptimized
                  alt=""
                />
                <span>View {view.id}</span>
                <span className="sr-only" id={`${photoId}-${view.id}`}>
                  {view.description}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      {selectedView && (
        <div className="open-day-library-panorama">
          <button
            className="open-day-puzzle-text-button"
            type="button"
            aria-expanded={exploring}
            aria-controls={`${photoId}-panorama`}
            onClick={() => setExploring(!exploring)}
          >
            <Compass size={16} aria-hidden="true" />
            {exploring
              ? 'Hide 360° view'
              : `Explore View ${selectedView.id} in 360°`}
          </button>
          <div id={`${photoId}-panorama`} hidden={!exploring}>
            {exploring && (
              <Panorama
                image={selectedView.image}
                name={`Library View ${selectedView.id}`}
              />
            )}
          </div>
        </div>
      )}
      <div className="open-day-library-floor">
        <p>
          <strong>Visitor directory</strong>Level 12 · Reading tables
          <br />
          Level 13 · Book displays
        </p>
        <fieldset>
          <legend>Mark the floor</legend>
          <div className="open-day-floor-choices">
            {['12', '13'].map((floor) => (
              <label className="open-day-puzzle-radio" key={floor}>
                <input
                  type="radio"
                  name="library-floor"
                  value={floor}
                  checked={answers.floor === floor}
                  onChange={() => updateAnswer('floor', floor)}
                />
                Level {floor}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

function CanteenChallenge({ answers, updateAnswer }: AnswerProps) {
  const changeId = useId();
  const total = orderTotal(answers);
  const overBudget = total > budget;

  return (
    <div className="open-day-puzzle-section">
      <figure className="open-day-puzzle-photo open-day-canteen-photo">
        <Image
          src="/thumbs/meishifang-1.jpg"
          width={480}
          height={320}
          unoptimized
          alt="Rows of tables and food counters inside the school canteen"
        />
        <figcaption>
          <span>School canteen · School photograph</span>
          <span>Fictional prices for this challenge</span>
        </figcaption>
      </figure>
      <div className="open-day-canteen-menu">
        {(
          [
            { field: 'meal', title: 'Choose a meal', options: meals },
            { field: 'drink', title: 'Choose a drink', options: drinks },
          ] as const
        ).map(({ field, title, options }) => (
          <fieldset key={field}>
            <legend>{title}</legend>
            <div className="open-day-canteen-options">
              {options.map(({ name, cents }) => (
                <label className="open-day-puzzle-radio" key={name}>
                  <input
                    type="radio"
                    name={field}
                    value={name}
                    checked={answers[field] === name}
                    onChange={() => updateAnswer(field, name)}
                  />
                  {name}
                  <span>{ringgit(cents)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="open-day-canteen-checkout">
        <div className="open-day-canteen-total" aria-live="polite">
          <span>Order total</span>
          <strong>{ringgit(total)}</strong>
          {overBudget && (
            <span className="open-day-budget-warning">
              Over by {ringgit(total - budget)}
            </span>
          )}
        </div>
        <div className="open-day-canteen-change">
          <label htmlFor={changeId}>Change from RM10</label>
          <div>
            <span aria-hidden="true">RM</span>
            <input
              autoComplete="off"
              id={changeId}
              inputMode="decimal"
              value={answers.change}
              onChange={(event) =>
                updateAnswer('change', event.currentTarget.value)
              }
              placeholder="0.00"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const challengeComponents = {
  hall: HallChallenge,
  library: LibraryChallenge,
  canteen: CanteenChallenge,
};

function Challenge({ mission, onSolved, onClose }: ChallengeProps) {
  const [answers, setAnswers] = useState(emptyAnswers);
  const [feedback, setFeedback] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const collectButton = useRef<HTMLButtonElement>(null);
  const config = challenges[mission];
  const Puzzle = challengeComponents[mission];
  const hasMoreHints = hintCount < config.hints.length;

  useEffect(() => {
    if (solved) collectButton.current?.focus();
  }, [solved]);

  function updateAnswer(field: keyof Answers, value: string) {
    setAnswers((previous) => ({ ...previous, [field]: value }));
    setFeedback('');
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = checkAnswer(mission, answers);
    setFeedback(error);
    if (!error) setSolved(true);
  }

  return (
    <div className="open-day-puzzle">
      <header className="open-day-puzzle-heading">
        <DialogTitle>{config.title}</DialogTitle>
        <DialogDescription>{config.description}</DialogDescription>
      </header>
      {solved ? (
        <>
          <output className="open-day-puzzle-success">
            <Check size={22} aria-hidden="true" />
            <span>{config.success}</span>
          </output>
          <div className="open-day-puzzle-actions">
            <button
              className="open-day-puzzle-text-button"
              type="button"
              onClick={onClose}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back to route
            </button>
            <button
              className="open-day-puzzle-primary"
              type="button"
              ref={collectButton}
              onClick={onSolved}
            >
              Collect stamp
            </button>
          </div>
        </>
      ) : (
        <form className="open-day-puzzle-form" onSubmit={submit}>
          <Puzzle answers={answers} updateAnswer={updateAnswer} />
          <output className="open-day-puzzle-feedback">{feedback}</output>
          <div className="open-day-puzzle-hints">
            <div aria-live="polite">
              {!!hintCount && (
                <p>
                  <strong>
                    Hint {hintCount} of {config.hints.length}
                  </strong>{' '}
                  {config.hints[hintCount - 1]}
                </p>
              )}
            </div>
            <button
              className="open-day-puzzle-text-button"
              type="button"
              disabled={!hasMoreHints}
              onClick={() => setHintCount(hintCount + 1)}
            >
              <Lightbulb size={16} aria-hidden="true" />
              {hintCount === 0
                ? 'Get a hint'
                : hasMoreHints
                  ? 'Next hint'
                  : 'All hints shown'}
            </button>
          </div>
          <div className="open-day-puzzle-actions">
            <button
              className="open-day-puzzle-text-button"
              type="button"
              onClick={onClose}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back to route
            </button>
            <button className="open-day-puzzle-primary" type="submit">
              Check answer
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function OpenDayChallenge(props: ChallengeProps) {
  return <Challenge key={props.mission} {...props} />;
}
