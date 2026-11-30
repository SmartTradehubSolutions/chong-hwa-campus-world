'use client';
import{useEffect,useRef,useState}from'react';
import{Globe2,Layers,Map,Plus,Minus,RotateCcw,Maximize,Info,ArrowUpRight,MapPin,ChevronRight,Camera,Eye,EyeOff,Rotate3d,Pause,Navigation2,List,X,Move,Footprints,Compass,ArrowRight}from'lucide-react';
import CampusView,{type CampusApi}from'@/components/campus-view';
import CampusTourDialog from'@/components/campus-tour-dialog';
import BuildingVisitDialog from '@/components/building-visit-dialog';
import {type CampusTour} from '@/lib/campus/visits';
import OpenDayChallenge from '@/components/open-day-challenge';
import {OpenDayPassport,OpenDayTracker} from '@/components/open-day-passport';
import {advanceQuest,openDayMissions,openDaySaveKey,readQuest,type OpenDayMission} from '@/lib/campus/open-day';
import WalkHud from'@/components/walk-hud';
import type {WalkState} from '@/lib/campus/walk-controller';
import {campusSpawn,north} from '@/lib/campus/campus-layout.mjs';
import{Tabs,TabsList,TabsTrigger}from'@/components/ui/tabs';
import{Dialog,DialogContent,DialogTitle,DialogDescription}from'@/components/ui/dialog';
import{Sheet,SheetContent,SheetTitle,SheetDescription}from'@/components/ui/sheet';
import{places,featuredIds,SOURCE,type ViewMode}from'@/lib/campus/data';
export default function Home(){
 const[mode,setMode]=useState<ViewMode>('campus'),[selected,setSelected]=useState<string|null>(null),[labels,setLabels]=useState(true),[orbit,setOrbit]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(''),[directory,setDirectory]=useState(false),[about,setAbout]=useState(false),[tour,setTour]=useState<CampusTour|null>(null);
 const[entry,setEntry]=useState<string|null>(null);
 const[avatar,setAvatar]=useState<'boy'|'girl'>('boy'),[passport,setPassport]=useState(false);
 const[walkState,setWalkState]=useState<WalkState>({active:false,nearby:null,visited:[],...campusSpawn,game:{phase:'off',score:0,attempts:0,power:0,aim:0,charging:false,message:''}});
 const api=useRef<CampusApi|null>(null);
 const place=places.find(p=>p.id===selected);
 const [questProgress,setQuestProgress]=useState<number|null>(null);
 const [questOpen,setQuestOpen]=useState(false);
 const [questPlaying,setQuestPlaying]=useState(false);
 const [guided,setGuided]=useState(false);
 const [challenge,setChallenge]=useState<OpenDayMission|null>(null);
 const [basketballPending,setBasketballPending]=useState(false);

 useEffect(()=>{
  try { setQuestProgress(readQuest(window.localStorage.getItem(openDaySaveKey))); }
  catch { /* The current session can still play if storage is unavailable. */ }
 },[]);

 const stampCount=questProgress??0;
 const finished=stampCount===openDayMissions.length;
 const stop=questPlaying&&mode==='walk'?openDayMissions[stampCount]:undefined;
 const overlayOpen=!!selected||!!tour||!!entry||about||directory||passport||questOpen||!!challenge;
 useEffect(()=>{
  if (!basketballPending||mode!=='walk'||!walkState.active||overlayOpen) return;
  setBasketballPending(false);
  api.current?.walk.startBasketball();
 },[basketballPending,mode,overlayOpen,walkState.active]);

 const saveQuest=(count:number)=>{
  setQuestProgress(count);
  try { window.localStorage.setItem(openDaySaveKey,String(count)); }
  catch { /* Keep the new checkpoint in memory for this visit. */ }
 };
 const choose=(id:string)=>{setSelected(id);setDirectory(false);};
 const visit=(id:string)=>{
  if (!places.some(p=>p.id===id)) return;
  setSelected(null);
  setDirectory(false);
  if (stop?.placeId===id) { setChallenge(stop.id); return; }
  setEntry(id);
 };
 const changeMode=(value:unknown)=>{setSelected(null);setDirectory(false);setPassport(false);setMode(value as ViewMode);setOrbit(false);};
 const walkTo=(id:string)=>{changeMode('walk');api.current?.walk.goTo(id);};
 const openQuest=()=>{
  setDirectory(false);
  setSelected(null);
  setPassport(false);
  setQuestOpen(true);
 };
 const startQuest=()=>{
  if (questProgress===null||finished) saveQuest(0);
  setQuestOpen(false);
  setQuestPlaying(true);
  setGuided(false);
  walkTo('gate');
 };
 const pauseQuest=()=>{
  setQuestOpen(false);
  setQuestPlaying(false);
  setGuided(false);
 };
 const freeRoam=()=>{
  pauseQuest();
  if (ready) changeMode('walk');
 };
 const solveChallenge=()=>{
  if (!challenge||!questPlaying) return;
  const next=advanceQuest(stampCount,challenge);
  if (next===stampCount) return;
  saveQuest(next);
  setChallenge(null);
  setGuided(false);
  if (next===openDayMissions.length){
   setQuestPlaying(false);
   setQuestOpen(true);
  }
 };
 const playBonus=()=>{
  pauseQuest();
  walkTo('court');
  setBasketballPending(true);
 };
 const questLabel=finished?'View quest':questProgress===null?'Play Open Day':'Resume Open Day';
 const fullscreen=()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void document.documentElement.requestFullscreen().catch(()=>{});};
 return <main className={'campus-app mode-'+mode}>
  <CampusView mode={mode} selected={selected} labels={labels} orbit={orbit} avatar={avatar} paused={overlayOpen} suspended={!!entry||!!tour||!!challenge} questTarget={guided?stop?.placeId:undefined} onWalkState={setWalkState} onWalkInteract={visit} onSelect={choose} onReady={()=>setReady(true)} onError={setError} apiRef={api}/>
  <header className="topbar">
   <button className="school-brand" onClick={()=>{setSelected(null);api.current?.reset();}} aria-label="Chong Hwa campus home"><img className="school-logo" src="/branding/chkl-official-header.png" alt="Chong Hwa Independent High School official logo" width="753" height="166"/></button>
   <Tabs value={mode} onValueChange={changeMode} className="view-tabs"><TabsList aria-label="Campus view"><TabsTrigger value="campus"><Layers/>3D campus</TabsTrigger><TabsTrigger value="plan"><Map/>Flat plan</TabsTrigger><TabsTrigger value="walk"><Footprints/>Walk</TabsTrigger><TabsTrigger value="world"><Globe2/>World</TabsTrigger></TabsList></Tabs>
   <button className="about-button" onClick={()=>setAbout(true)}><Info size={17}/><span>About this campus</span></button>
  </header>
  <section className="map-intro" aria-label="Chong Hwa campus">
   <div className="location-line"><MapPin size={14}/> Kuala Lumpur, Malaysia</div>
   <h1>Chong Hwa<br/>Campus World</h1>
   <p>Walk the campus and solve three challenges to get ready for Open Day.</p>
   <button className="quest-primary quest-home-play" onClick={openQuest} disabled={!ready&&!error}>
    <Compass size={19}/> {questLabel} <ArrowRight size={17}/>
   </button>
   <div className="campus-quick-actions">
    <button className={'directory-trigger '+(directory?'active':'')} onClick={()=>{setDirectory(value=>!value);setSelected(null);}} aria-expanded={directory}><List size={16}/> Directory</button>
    <button className="start-walking" onClick={()=>changeMode('walk')} disabled={!ready}><Footprints size={16}/> Free roam</button>
   </div>
  </section>
  {directory&&<section className="directory-panel" aria-label="Campus directory"><div className="panel-heading"><h2>Campus directory</h2><button onClick={()=>setDirectory(false)} aria-label="Close directory"><X size={18}/></button></div><div className="directory-list">{places.map(p=><button key={p.id} onClick={()=>choose(p.id)}><span className="block-letter">{p.id.length===1?p.id:<MapPin size={14}/>}</span><span><strong>{p.name}</strong><span lang="zh">{p.zh}</span></span><ChevronRight size={16}/></button>)}</div></section>}
  {!ready&&!error&&<div className="loading-map" role="status"><span className="loading-model"/><strong>Bringing the campus to life…</strong><span>Chong Hwa, Kuala Lumpur</span></div>}
  {error&&<section className="map-error" role="alert"><p>{error}</p><button onClick={()=>setDirectory(true)}>Explore the campus directory</button><a href="/media/campus-map.jpg" target="_blank" rel="noreferrer">View the official campus map <ArrowUpRight size={14}/></a></section>}
  {mode==='plan'&&<div className="compass" aria-label="North"><Navigation2 size={22} style={{transform:'rotate('+Math.atan2(north.x,-north.z)+'rad)'}}/><span>N</span></div>}
  <nav className="map-tools" aria-label="Map controls"><button onClick={()=>api.current?.zoom(1.2)} aria-label="Zoom in" title="Zoom in"><Plus/></button><button onClick={()=>api.current?.zoom(1/1.2)} aria-label="Zoom out" title="Zoom out"><Minus/></button><span/><button onClick={()=>{api.current?.reset();setOrbit(false);}} aria-label="Reset campus view" title="Reset view"><RotateCcw size={19}/></button><button onClick={fullscreen} aria-label="Toggle fullscreen" title="Fullscreen"><Maximize size={18}/></button></nav>
  <div className="display-tools">
   <button onClick={()=>setLabels(v=>!v)} aria-pressed={labels}>{labels?<Eye size={16}/>:<EyeOff size={16}/>}<span>Labels</span></button><span/>
   {mode==='plan'?<a className="school-plan-link" href="/media/campus-map.jpg" target="_blank" rel="noreferrer"><Map size={15}/> School plan <ArrowUpRight size={13}/></a>:<button onClick={()=>setOrbit(v=>!v)} disabled={mode==='walk'} aria-pressed={orbit}>{orbit?<Pause size={16}/>:<Rotate3d size={16}/>}<span>{orbit?'Pause orbit':'Auto orbit'}</span></button>}
  </div>
  <section className="landmark-strip" aria-label="Campus highlights"><div className="strip-title"><span>Familiar places</span><span>Select a place to explore <ChevronRight size={13}/></span></div><div className="landmark-list">{featuredIds.map(id=>{const p=places.find(p=>p.id===id)!;return <button key={id} className={'landmark-item '+(selected===id?'selected':'')} onClick={()=>choose(id)}>{p.image?<img src={'/thumbs/'+p.image} alt="" width="90" height="64"/>:<span className="landmark-letter">{p.id}</span>}<span><span lang="zh">{p.zh.split(' · ')[0]}</span><strong>{p.name}</strong></span><ArrowUpRight size={14}/></button>;})}</div></section>
  {mode==='walk'&&<WalkHud state={walkState} avatar={avatar} onAvatar={setAvatar} api={api.current} passport={passport} setPassport={setPassport} blocked={overlayOpen} onGoTo={walkTo} questTarget={stop?.placeId} highlightedStop={guided?stop?.placeId:undefined} onQuest={openQuest}/>}
  {mode==='walk'&&stop&&walkState.game.phase==='off'&&(
   <OpenDayTracker stop={stop} progress={stampCount} guided={guided} onPassport={openQuest}
    onGuide={()=>setGuided(true)} onTravel={()=>walkTo(stop.placeId)}
    onChallenge={error?()=>setChallenge(stop.id):undefined}/>
  )}
  <footer className="map-footer"><span><Move size={13}/>{mode==='walk'?<><span className="walk-keyboard-copy">WASD to walk · E to explore · Drag to look</span><span className="walk-touch-copy">Use arrows to walk · Tap a place to explore</span></>:<span>{(mode==='plan'?'Drag to pan':'Drag to orbit')+' · Scroll to zoom · Select a building'}</span>}</span><div className="map-footer-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a><button onClick={()=>setAbout(true)}>School sources <ArrowUpRight size={12}/></button></div></footer>
  <Sheet open={!!place} onOpenChange={open=>{if(!open)setSelected(null);}} modal={false}><SheetContent side="right" className="place-sheet" aria-describedby="place-description"><div className="place-photo">{place?.image?<img src={'/thumbs/'+place.image} alt={place.name}/>:<div className="place-monogram"><span>{place?.id}</span><Layers size={48}/></div>}<span className="photo-caption">{place?.image?'Official school imagery':'Campus landmark'}</span></div><div className="place-body"><div className="place-category">{place?.kind}{place?.floors&&<span>{place.floors} floors</span>}</div><p className="place-chinese" lang="zh">{place?.zh}</p><SheetTitle className="place-title">{place?.name}</SheetTitle><SheetDescription id="place-description" className="place-description">{place?.description}</SheetDescription>{place?.views&&<div className="place-tours"><h3><Camera size={16}/> Step inside · 360°</h3>{place.views.map(v=><button key={v.image} onClick={()=>place&&setTour({...v,placeId:place.id})}><span>{v.name}</span><ArrowUpRight size={17}/></button>)}</div>}{place&&!place.views?.length&&<p className="no-panorama">{place.id==='L'?'An official arena photograph is available. A verified 360° view has not been located in the school sources.':'No verified 360° view is currently mapped to this building. Its location and facilities are shown here.'}</p>}{place?.id==='L'&&<a className="source-link" href="/media/arena-photo.jpg" target="_blank" rel="noreferrer">Open full arena photograph <ArrowUpRight size={14}/></a>}<button className="enter-building" onClick={()=>place&&visit(place.id)}><Footprints size={17}/> {place?.views?.length?'Enter the photographed space':'View available references'}</button><button className="walk-here" onClick={()=>place&&walkTo(place.id)}><Footprints size={17}/> Walk here</button><a className="source-link" href={SOURCE} target="_blank" rel="noreferrer">School facilities & source <ArrowUpRight size={14}/></a></div></SheetContent></Sheet>
  <Dialog open={about} onOpenChange={setAbout}><DialogContent className="about-dialog"><DialogTitle>Your campus, ready to explore.</DialogTitle><DialogDescription>A little digital world of Chong Hwa Independent High School, Kuala Lumpur.</DialogDescription><div className="about-modes"><p><Footprints/><span><strong>Walk as a student</strong>Choose a student, explore entrances, fill your campus passport and play basketball.</span></p><p><Globe2/><span><strong>World</strong>School landmarks spread across a complete little world.</span></p><p><Layers/><span><strong>3D campus</strong>Orbit the campus with its real building arrangement.</span></p><p><Map/><span><strong>Flat plan</strong>Look straight down. Drag to pan and find your way.</span></p></div><p>The 3D campus, flat plan, and walking map share projected OpenStreetMap footprints checked against the school’s 2026 plan and exterior photos. The front of campus is at the bottom of the flat plan. Building heights, façades and internal routes are approximations. World view spreads the landmarks around a globe for exploration.</p><p>Selected landmarks include real 360° imagery published by the school. Student clothing follows the official junior uniform guide. Teachers are illustrative characters. Signs and building forms are simplified from official references; 360° tours use actual school photos. This is an independent campus visualization. Architectural material textures are CC0 assets from Poly Haven; these are representative materials, not scans of the school.</p><div className="about-links"><a href="/media/campus-map.jpg" target="_blank" rel="noreferrer">Official campus map <ArrowUpRight size={15}/></a><a href="https://www.chonghwakl.edu.my/wp-content/uploads/2026/05/20251224-CampusMap.pdf" target="_blank" rel="noreferrer">2026 school plan PDF <ArrowUpRight size={15}/></a><a href="https://polyhaven.com/" target="_blank" rel="noreferrer">Material textures · Poly Haven <ArrowUpRight size={15}/></a><a href={SOURCE} target="_blank" rel="noreferrer">Photos & virtual tours <ArrowUpRight size={15}/></a></div><p className="keyboard-note">Keyboard: use Tab to reach controls, arrow keys on the model to pan, + / − to zoom, and Home to reset. Reduced motion follows your device setting.</p></DialogContent></Dialog>
  {entry&&<BuildingVisitDialog key={entry} place={places.find(p=>p.id===entry)!} onClose={()=>setEntry(null)}/>}
  <CampusTourDialog tour={tour} onChange={setTour}/>
  <OpenDayPassport open={questOpen} progress={questProgress} playing={questPlaying&&mode==='walk'}
   onClose={()=>setQuestOpen(false)} onStart={startQuest} onPause={finished?freeRoam:pauseQuest} onBonus={ready?playBonus:undefined}/>
  {challenge&&<Dialog open onOpenChange={value=>{if(!value)setChallenge(null);}}>
   <DialogContent className="quest-challenge-dialog">
    <OpenDayChallenge key={challenge} mission={challenge} onSolved={solveChallenge} onClose={()=>setChallenge(null)}/>
   </DialogContent>
  </Dialog>}
 </main>;
}
