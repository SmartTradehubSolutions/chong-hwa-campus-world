'use client';

import { ArrowRight, BookOpen, Check, Compass, Footprints, MapPin, Trophy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { openDayMissions } from '@/lib/campus/open-day';

type RouteStop = typeof openDayMissions[number];

export function OpenDayTracker({ stop, progress, guided, onPassport, onGuide, onTravel, onChallenge }: {
  stop: RouteStop;
  progress: number;
  guided: boolean;
  onPassport: () => void;
  onGuide: () => void;
  onTravel: () => void;
  onChallenge?: () => void;
}) {
  return (
    <aside className="quest-tracker" aria-label="Open Day quest">
      <button type="button" className="quest-tracker-passport" onClick={onPassport} aria-label="Quest passport">
        <BookOpen size={17} />
        <strong>Open Day</strong>
        <span>{progress}/{openDayMissions.length} stamps</span>
      </button>
      <div className="quest-tracker-body">
        <p aria-live="polite"><strong>{stop.title}</strong><span>{stop.clue}</span></p>
        {onChallenge ? (
          <button className="quest-guide" onClick={onChallenge}>Open challenge <ArrowRight size={14} /></button>
        ) : guided ? (
          <button className="quest-guide" onClick={onTravel} aria-label="Go to stop">
            <MapPin size={14} /> Go to {stop.destination}
          </button>
        ) : (
          <button className="quest-guide" onClick={onGuide}><Compass size={14} /> Guide me</button>
        )}
      </div>
    </aside>
  );
}

export function OpenDayPassport({ open, progress, playing, onClose, onStart, onPause, onBonus }: {
  open: boolean;
  progress: number | null;
  playing: boolean;
  onClose: () => void;
  onStart: () => void;
  onPause: () => void;
  onBonus?: () => void;
}) {
  const completed = progress ?? 0;
  const finished = completed === openDayMissions.length;

  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      <DialogContent className="quest-passport-dialog">
        <div className="quest-passport-hero">
          <img src="/thumbs/DataranCHKL-1.jpg" alt="" />
        </div>
        <div className="quest-passport-content">
          <DialogTitle>{finished ? 'Open Day complete' : 'Open Day'}</DialogTitle>
          <DialogDescription>
            {finished
              ? 'Your visitor map is ready. All three stops are stamped.'
              : 'Help a student guide finish the visitor map. Follow the clues and solve three challenges around campus.'}
          </DialogDescription>
          <ol className="quest-route" aria-label="Quest passport stamps">
            {openDayMissions.map((mission, index) => (
              <li key={mission.id} className={index < completed ? 'quest-stop-stamped' : ''} aria-current={index === completed ? 'step' : undefined}>
                <img src={mission.image} alt="" />
                <div><strong>{mission.title}</strong><span>{index < completed ? mission.destination : index === completed ? 'Current stop' : 'Upcoming stop'}</span></div>
                <span className="quest-route-mark" aria-label={index < completed ? 'Stamped' : undefined}>
                  {index < completed ? <Check size={16} /> : String(index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ol>
          <div className="quest-passport-actions">
            {finished ? <>
              {onBonus && <button onClick={onBonus} className="quest-primary"><Trophy size={17} /> Bonus basketball</button>}
              <button onClick={onPause} className="quest-secondary">Free roam</button>
              <button onClick={onStart} className="quest-secondary">Play again</button>
            </> : <>
              <button onClick={playing ? onClose : onStart} className="quest-primary">
                <Footprints size={17} /> {playing ? 'Continue walking' : progress === null ? 'Start quest' : 'Resume quest'}
              </button>
              {playing && <button onClick={onPause} className="quest-secondary">Pause quest</button>}
            </>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
