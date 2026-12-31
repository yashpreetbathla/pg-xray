import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { marked, WORDS, type Heard, type Word } from "./words";

/** Under the film: the word that was just used for the first time, and what it means. */
export function WordStrip({ heard, t, quiet, onWord }: { heard: Heard[]; t: number; quiet: boolean; onWord: (w: Word | true) => void }) {
  const now = quiet ? [] : heard.filter((h) => h.at <= t && t < h.at + 9).slice(-2);
  const met = heard.filter((h) => h.at <= t).length;
  return (
    <div className="ink-strip">
      <div className="ink-strip-now">
        {now.length ? (
          now.map(({ word }) => (
            <button key={word.word} type="button" className="ink-strip-word" onClick={() => onWord(word)}>
              <b>{word.word}</b>
              <span>{word.means}</span>
            </button>
          ))
        ) : (
          <span className="ink-strip-hint">{quiet ? "Tap an underlined word to see what it means." : ""}</span>
        )}
      </div>
      <button type="button" className="ink-strip-all" onClick={() => onWord(true)}>{`Words so far: ${met}`}</button>
    </div>
  );
}

function Entry({ word, big }: { word: Word; big?: boolean }) {
  return (
    <div className={big ? "ink-entry ink-entry-big" : "ink-entry"}>
      <dt>{word.word}</dt>
      <dd>
        {word.means}
        {word.more ? <p>{word.more}</p> : null}
        {word.film ? <a className="ink-link" href={`#learn/${word.film}`}>Watch the part that explains it</a> : null}
      </dd>
    </div>
  );
}

/** Every word of this lesson. It covers the film, which waits. */
export function WordList({ heard, focus, title, size, onClose }: { heard: Heard[]; focus: Word | null; title: string; size: number; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    close.current?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  const rest = heard.map((h) => h.word).filter((w) => w !== focus);
  return (
    <div className="ink-list" role="dialog" aria-modal="true" aria-label={focus ? focus.word : `Words in “${title}”`} style={{ fontSize: size }}>
      <button ref={close} type="button" className="ink-icon ink-list-close" aria-label="Close" onClick={onClose}><X size={26} /></button>
      {focus ? <dl><Entry word={focus} big /></dl> : null}
      <h2>{focus ? "More words in this lesson" : "Words in this lesson"}</h2>
      <dl className="ink-entries">{rest.map((w) => <Entry key={w.word} word={w} />)}</dl>
      <a className="ink-link" href="#learn/words">All words of the course</a>
    </div>
  );
}

/** A sentence in which every word with an entry can be tapped. */
export function Terms({ children, onWord }: { children: string; onWord: (w: Word) => void }) {
  return <>{marked(children).map((p, i) => (typeof p === "string" ? p : <button key={i} type="button" className="ink-word" onClick={() => onWord(p.word)}>{p.text}</button>))}</>;
}

/** #learn/words: the whole dictionary. */
export function WordsPage() {
  const groups = [...new Set(WORDS.map((w) => w.group))];
  return (
    <div className="ink h-full overflow-y-auto">
      <header className="flex h-14 items-center gap-6 px-5 text-[16px] sm:px-8">
        <a href="#learn" className="ink-link">All lessons</a>
      </header>
      <main className="mx-auto max-w-[860px] px-5 pb-24 pt-8 sm:pt-14">
        <h1 className="text-balance text-[40px] leading-[1.08] sm:text-[60px]">Every word, in plain English</h1>
        <p className="mt-4 max-w-[56ch] text-[18px] leading-[1.5] text-[#A9A79C]">{`${WORDS.length} words that people who know Postgres use without explaining them. Most of them link to the part of the film where you can see it.`}</p>
        {groups.map((g) => (
          <section key={g} className="mt-12">
            <h2 className="mb-3 text-[22px] !text-[#F2F29A]">{g}</h2>
            <dl className="ink-entries text-[18px]">{WORDS.filter((w) => w.group === g).map((w) => <Entry key={w.word} word={w} />)}</dl>
          </section>
        ))}
      </main>
    </div>
  );
}
