import { useEffect, useRef } from "react";
import { GANGS, gangOf, OURS } from "../data/gangs";
import { attacker, standing, won, type Standing, type War } from "../game/war";
import { Cross } from "./person-card";

const WORDS: Record<Standing, string> = { own: "Yours", attacked: "Under attack", open: "Ready to fight", locked: "Locked" };
/** The panel next to the map of the gang war: whose area is whose, and the next fight. */
export function WarRoom({ war, picked, news, onPick, onFight, onReset, onClose }: { war: War; picked: string; news: string; onPick: (id: string) => void; onFight: (id: string) => void; onReset: () => void; onClose: () => void }) {
  const g = gangOf(picked), state = standing(war, picked), all = won(war), foe = state === "attacked" ? (picked === "goregaon" ? g : attacker(war, picked)) : g, box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: 0 }); }, [picked]);
  return (
    <aside ref={box} className="war-room card" aria-label="Gang war">
      <header><h2>{all ? "All of Mumbai is yours!" : "Gang war"}</h2><button type="button" className="x" aria-label="Close the gang war" onClick={onClose}><Cross /></button></header>
      <div className="held" role="img" aria-label={`${war.own.length} of ${GANGS.length} areas are yours`}>{GANGS.map((x, i) => <i key={x.id} style={i < war.own.length ? { background: OURS.colour } : undefined} />)}</div>
      <p className="score"><b>{war.own.length}</b> of {GANGS.length} areas are yours</p>
      {news && <p className="war-news" role="status">{news}</p>}
      <section className="target">
        <h3><i style={{ background: state === "own" ? OURS.colour : foe.colour }} />{g.area}</h3>
        {state === "own" ? <p>Held by the {OURS.name}.{all ? "" : " Pick an area next to yours."}</p>
          : state === "locked" ? <p>{foe.leader}'s gang. {war.revenge ? `First take ${g.next.map((n) => gangOf(n).area).join(" or ")}.` : "First finish Raka: Malad, then the revenge night."}</p>
          : <><p><b>{foe.leader}</b> {state === "attacked" ? "is coming for it" : "is the leader"}. {picked === "goregaon" ? g.note : foe.note}</p>
            <dl><div><dt>Boys</dt><dd>{foe.count}</dd></div><div><dt>On the cart</dt><dd>{foe.cart.name}</dd></div></dl>
            {state === "attacked" && picked !== "goregaon" && <p className="bad">Win another area first and this one is lost.</p>}
            <button type="button" className="follow" onClick={() => onFight(picked)}>{state === "attacked" ? "Defend" : "Fight for"} {g.area}</button></>}
      </section>
      {all && <button type="button" className="follow light" onClick={onReset}>Start a new war</button>}
      <ul className="turfs">{[...GANGS].sort((a, b) => ORDER[standing(war, a.id)] - ORDER[standing(war, b.id)]).map((x) => { const s = standing(war, x.id); return <li key={x.id}><button type="button" aria-pressed={x.id === picked} className={s} onClick={() => onPick(x.id)}><i style={{ background: s === "own" ? OURS.colour : x.colour }} /><b>{x.area}</b><span>{WORDS[s]}</span></button></li>; })}</ul>
    </aside>
  );
}
const ORDER: Record<Standing, number> = { attacked: 0, open: 1, own: 2, locked: 3 };
