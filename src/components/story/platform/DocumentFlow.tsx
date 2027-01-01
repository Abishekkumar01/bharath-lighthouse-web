'use client';
import PinStory, { type PinStep } from './PinStory';
import { DocDesk3D } from '@/components/scene3d';

const STEPS: PinStep[] = [
  { title: 'Every page is read, even scans', body: 'Printed, typed or handwritten, old or new: the page is read line by line.' },
  { title: 'The facts are found', body: 'File numbers, dates, the department and the subject are picked out of the text.' },
  { title: 'Facts become a record', body: 'Each fact lands in a search-ready record that remembers exactly where on the page it came from.' },
  { title: 'People check only what is uncertain', body: 'One unclear date is flagged. An officer confirms it in seconds; nothing else needs a second look.' },
  { title: 'Every answer shows its sources', body: 'Ask in plain words. The answer points back to the record and the page, so it is easy to check and defend.' },
];

/* The storyline plays on a working desk (components/scene3d/DocDesk): the page is scanned, the facts lift
   into a record, the uncertain date is checked by an officer, and the answer cites the page and the record. */
export default function DocumentFlow() {
  return (
    <PinStory id="read" eyebrow="Storyline" title="From a scanned page to an answer you can check" steps={STEPS} hud="Document intelligence" hudR="Illustrative">
      <DocDesk3D className="s3-fill s3-vault" />
    </PinStory>
  );
}
