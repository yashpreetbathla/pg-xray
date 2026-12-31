import { useEffect, useState } from "react";
import "@fontsource-variable/shantell-sans";
import { COURSE, EPISODES } from "./course";
import { isDone, Player } from "./Player";
import { WordsPage } from "./WordCards";
import { WORDS } from "./words";
import "./watch.css";

/** #learn, #learn/words, #learn/<lesson> or #learn/<lesson>/<scene> */
const current = () => {
  const [, id = "", scene] = window.location.hash.replace(/^#/, "").split("/");
  return { id, scene, episode: EPISODES.find((e) => e.id === id) };
};

export default function WatchPage() {
  const [at, setAt] = useState(current);
  useEffect(() => {
    const sync = () => setAt(current());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (at.id === "words") return <WordsPage />;
  return at.episode ? <Player key={`${at.id}/${at.scene ?? ""}`} episode={at.episode} startAt={at.scene} next={EPISODES[EPISODES.indexOf(at.episode) + 1]} /> : <Path />;
}

function Path() {
  let n = 0;
  return (
    <div className="ink h-full overflow-y-auto">
      <header className="flex h-14 items-center gap-6 px-5 text-[16px] sm:px-8">
        <span className="flex-1 text-[18px] font-bold">pg x-ray</span>
        <a className="ink-link" href="#insert">Journeys</a>
        <a className="ink-link" href="#lab">Lab</a>
      </header>
      <main className="mx-auto max-w-[860px] px-5 pb-24 pt-8 sm:pt-14">
        <h1 className="text-balance text-[40px] leading-[1.08] sm:text-[60px]">Learn how Postgres really works</h1>
        <p className="mt-4 max-w-[56ch] text-[18px] leading-[1.5] text-[#A9A79C]">Short drawn films that stop and hand you a real Postgres. Guess, run it, and see the actual page. You don't need to know anything to start.</p>
        <p className="mt-4 text-[18px]"><a className="ink-link" href="#learn/words">{`Every word, in plain English (${WORDS.length})`}</a></p>
        {COURSE.map((level) => (
          <section key={level.level} className="mt-12">
            <h2 className="mb-2 text-[22px] !text-[#F2F29A]">{level.level}</h2>
            <div className="ink-path">
              {level.steps.map((s) => {
                n += 1;
                const e = s.episode;
                const body = (
                  <>
                    <span className="ink-dot">{n}</span>
                    <span>
                      <h3>{e.title}</h3>
                      <p>{s.about}</p>
                    </span>
                    <small>{`${Math.round(e.timings.duration / 60)} min, ${Object.keys(e.stops).length} hands-on stops`}</small>
                  </>
                );
                return <a key={e.id} className="ink-step" href={`#learn/${e.id}`} data-done={isDone(e.id)}>{body}</a>;
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
