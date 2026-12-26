import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FANS, ME, PAGES, type Fan, type Said } from "../data/insta";
import type { Roam } from "../game/roam";
import { clock } from "./normal";
import { Avatar, FanArt, Picture } from "./insta-art";
import { insta, keep, type Draft } from "./insta-store";
import { sound } from "./sound";

const count = (n: number) => (n < 10000 ? n.toLocaleString("en-IN") : `${(n / 1000).toFixed(1).replace(".0", "")}K`), handle = (who: string) => PAGES[who]?.[0] ?? who;
const Heart = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 C2 14 2.5 5 8 4.5 C10 4.4 11.3 5.6 12 7 C12.7 5.6 14 4.4 16 4.5 C21.5 5 22 14 12 20.5 Z" fill={on ? "#e0365f" : "none"} stroke={on ? "#e0365f" : "currentColor"} strokeWidth="2" strokeLinejoin="round" /></svg>;

/** One post: the picture, the likes, the words, and what people say. */
function Card({ id, who, name, sub, face, picture, likes, text, en, said, now, act }: { now: number; id: string; /** Who answers. */ who: string; name: string; sub: string; face: ReactNode; picture: ReactNode; likes: number; text: string; en?: string; said: Said[]; act: (first: boolean) => void }) {
  const [means, setMeans] = useState(false), [words, setWords] = useState(""), on = insta.data.liked.includes(id), all = [...said, ...insta.talk(id, now)];
  return (
    <article className="post">
      <header>{face}<b>{name}</b><small>{sub}</small></header><div className="shot">{picture}</div>
      <p className="likes"><button type="button" aria-pressed={on} aria-label={on ? "Take the like back" : "Like"} onClick={() => act(true)}><Heart on={on} /></button><b>{count(likes + (on ? 1 : 0))} likes</b></p>
      <p className="words"><b>{name}</b> <span lang="hi-Latn">{text}</span></p>{en && (means ? <p className="means">{en}</p> : <button type="button" className="see" onClick={() => setMeans(true)}>See translation</button>)}
      {all.length > 0 && <ul className="said">{all.map(([n, t], i) => <li key={i}><b>{handle(n)}</b> {t}</li>)}</ul>}
      <form onSubmit={(e) => { e.preventDefault(); insta.write(id, who, words, Date.now()); setWords(""); act(false); }}><input value={words} maxLength={140} aria-label={`Write to ${name}`} placeholder="Add a comment" onChange={(e) => setWords(e.target.value)} /><button type="submit" disabled={!words.trim()}>Post</button></form>
    </article>
  );
}

/** The Insta on the phone. */
export function InstaPage({ roam, draft, onPhoto, onDone }: { roam: Roam; draft: Draft | null; onPhoto: (selfie: boolean) => void; onDone: () => void }) {
  const [view, setView] = useState<"feed" | "stars" | "me">("feed"), [now, setNow] = useState(() => Date.now()), again = () => setNow(() => Date.now()), day = roam.memory.day, d = insta.data, feed = insta.feed(day, roam.memory.diary);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(id); insta.read(Date.now()); keep(); }; }, []);
  const act = (id: string, who: string) => (like: boolean) => { if (like && insta.like(id, who, day)) { roam.love(1); sound.play("coin"); } keep(); again(); };
  const star = (f: Fan, i: number) => { const p = f.posts[i], id = `${f.id}:${i}`; return <Card key={id} id={id} who={f.page} name={f.page} sub={`Fan page of ${f.star}`} face={<Avatar name={f.star} art={f.art} />} picture={<FanArt art={f.art} text={`Drawing for ${f.star}`} />} likes={p.likes} text={p.text} en={p.en} said={p.said} now={now} act={act(id, f.page)} />; };
  const mine = d.mine.map((m) => <Card key={m.id} id={m.id} who={m.said[0]?.[0] ?? "Krish"} name={handle(ME)} sub={`${m.place} · Day ${m.day}, ${clock(m.time)}${m.and.length ? ` · with ${m.and.join(", ")}` : ""}`} face={<Avatar name={ME} />} picture={<img src={m.picture} alt={m.text} />} likes={insta.likes(m, now)} text={m.text} said={insta.said(m, now)} now={now} act={act(m.id, ME)} />);
  if (draft) return <Compose key={draft.picture.length} draft={draft} onDone={(text) => { if (text !== null) { insta.post(draft.shot, text, draft.picture, roam.memory.hearts, Date.now()); keep(); sound.play("coin"); setView("feed"); } onDone(); }} />;
  const known = [...FANS.filter((f) => d.follows.includes(f.id)), ...FANS.filter((f) => !d.follows.includes(f.id))], pages = known.map((_, i) => known[(i + (d.follows.length ? 0 : day)) % known.length]);
  return (
    <div className="insta">
      <div className="snaps"><button type="button" className="follow" onClick={() => onPhoto(true)}>Take a selfie</button><button type="button" className="follow light" onClick={() => onPhoto(false)}>Photo of the view</button></div>
      <div className="views" role="group" aria-label="What to see">{([["feed", "Friends"], ["stars", "Stars"], ["me", "My page"]] as const).map(([v, t]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}</div>
      {view === "feed" && <>{mine[0]}{feed.map((p, i) => <div key={p.id}><Card id={p.id} who={p.who} name={handle(p.who)} sub={p.and.length ? `with ${p.and.join(", ")}` : PAGES[p.who][1]} face={<Avatar name={p.who} />} picture={<Picture scene={p.scene} who={p.who} and={p.and} text={p.en} />} likes={p.likes} text={p.text} en={p.en} said={p.said} now={now} act={act(p.id, p.who)} />{i % 4 === 3 && pages[(i - 3) / 4] && star(pages[(i - 3) / 4], day % pages[(i - 3) / 4].posts.length)}</div>)}</>}
      {view === "stars" && <><p className="fine">These pages are run by fans in the game, not by the stars. Follow one to see it first among your friends.</p><ul className="pages">{FANS.map((f) => <li key={f.id} className="friend"><Avatar name={f.star} art={f.art} /><b>{f.star}<small>{f.about}</small></b><button type="button" aria-pressed={d.follows.includes(f.id)} onClick={() => { insta.follow(f.id); keep(); again(); }}>{d.follows.includes(f.id) ? "Following" : "Follow"}</button></li>)}</ul>{FANS.flatMap((f) => f.posts.map((_, i) => star(f, i)))}</>}
      {view === "me" && <><div className="mypage"><Avatar name={ME} /><div><b>{handle(ME)}</b><p>{count(d.followers)} followers · {d.mine.length} {d.mine.length === 1 ? "post" : "posts"}</p><p>{PAGES[ME][1]}</p></div></div>{mine.length ? mine : <p className="fine">No photos yet. Go somewhere nice, take somebody along, and press "Take a selfie". Your friends will have something to say.</p>}</>}
    </div>
  );
}

function Compose({ draft, onDone }: { draft: Draft; onDone: (text: string | null) => void }) {
  const ideas = useMemo(() => insta.captions(draft.shot.tags), [draft]), [text, setText] = useState(ideas[0]);
  return <div className="insta compose"><div className="shot"><img src={draft.picture} alt="The photo you just took" /></div><p className="fine">{draft.shot.place}{draft.shot.and.length ? ` · with ${draft.shot.and.join(", ")}` : ""}</p><label>Caption<input value={text} maxLength={90} onChange={(e) => setText(e.target.value)} /></label><ul>{ideas.map((t) => <li key={t}><button type="button" className="row" aria-current={t === text} onClick={() => setText(t)}>{t}</button></li>)}</ul><button type="button" className="follow" onClick={() => onDone(text.trim())}>Post it</button><button type="button" className="follow light" onClick={() => onDone(null)}>Delete</button></div>;
}
