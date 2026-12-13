import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { answerTier, answerTiers, findAnswer, prompts } from "./diveData.js";
import { formatPercentile, submitFlight } from "./flightRanking.js";
import NightFlightScene from "./NightFlightScene.jsx";
import {
  earthAltitudeCutoff,
  flightDestination,
  flightStart,
  flightTitle,
} from "./nightFlightRoutes.js";
import "./PortfolioDive.css";

const possibleAltitudes = prompts.reduce((rounds, { answers }) => {
  rounds.push(
    (rounds.at(-1) ?? 0) + Math.max(...answers.map(({ points }) => points)),
  );
  return rounds;
}, []);
const maxAltitude = possibleAltitudes.at(-1);
const initialFlight = { altitude: 0, destination: flightStart };
const tierRevealTime = 1250;
const questionExitTime = 155;
const formatAltitude = (altitude) => altitude.toLocaleString() + " m";
const newRankedFlight = () => ({
  answers: Array(prompts.length).fill(null),
  pending: false,
});

export default function PortfolioDive({ open, onClose, onOpenSection }) {
  const dialog = useRef(null);
  const tierGuide = useRef(null);
  const input = useRef(null);
  const questionHeading = useRef(null);
  const feedback = useRef(null);
  const resumeQuestions = useRef(null);
  const exitTimer = useRef(null);
  const questionTimer = useRef(null);
  const rankedFlight = useRef(null);
  rankedFlight.current ??= newRankedFlight();
  const [leaving, setLeaving] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [{ altitude, destination }, setFlight] = useState(initialFlight);
  const [found, setFound] = useState(0);
  const [movingAnswer, setMovingAnswer] = useState(null);
  const [lookingDown, setLookingDown] = useState(false);
  const [ranking, setRanking] = useState(null);

  const prompt = prompts[index];
  const finished = !prompt;
  const revealing = Boolean(
    movingAnswer && movingAnswer.flight.destination !== destination,
  );
  const climbing = Boolean(movingAnswer && !revealing);
  const cardVisible = !lookingDown && !revealing && !climbing;
  const scoredAnswer = movingAnswer ?? result;
  const tier =
    scoredAnswer && !scoredAnswer.skipped
      ? answerTier(scoredAnswer.answer.points)
      : null;
  const viewButton = destination.position >= 3.95 && (
    <button
      type="button"
      className="portfolio-dive__text-button"
      onClick={() => setLookingDown(true)}
    >
      Look down
    </button>
  );

  useLayoutEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    if (lookingDown) resumeQuestions.current?.focus({ preventScroll: true });
    else if (result || finished)
      feedback.current?.focus({ preventScroll: true });
    else if (!movingAnswer)
      questionHeading.current?.focus({ preventScroll: true });
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [open, index, result, finished, movingAnswer, lookingDown]);

  useEffect(
    () => () => {
      window.clearTimeout(exitTimer.current);
      window.clearTimeout(questionTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open || leaving || !revealing) return;
    const timer = window.setTimeout(
      () => setFlight(movingAnswer.flight),
      tierRevealTime,
    );
    return () => window.clearTimeout(timer);
  }, [open, leaving, revealing, movingAnswer]);

  function close(section) {
    if (exitTimer.current !== null) return;
    window.clearTimeout(questionTimer.current);
    questionTimer.current = null;
    setAdvancing(false);
    if (revealing) setFlight(movingAnswer.flight);
    finishClimb();
    const revealPortfolio = () => {
      exitTimer.current = null;
      dialog.current.close();
      setLeaving(false);
      setLookingDown(false);
      onClose();
      if (section) onOpenSection(section);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealPortfolio();
    } else {
      setLeaving(true);
      exitTimer.current = window.setTimeout(revealPortfolio, 540);
    }
  }

  function resetInput() {
    setGuess("");
    setError("");
    setResult(null);
  }

  function advance() {
    if (leaving || questionTimer.current !== null) return;
    function showNext() {
      questionTimer.current = null;
      resetInput();
      setIndex((question) => question + 1);
      setAdvancing(false);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      showNext();
    } else {
      setAdvancing(true);
      questionTimer.current = window.setTimeout(showNext, questionExitTime);
    }
  }

  function replay() {
    resetInput();
    setIndex(0);
    setFlight(initialFlight);
    setFound(0);
    setMovingAnswer(null);
    rankedFlight.current = newRankedFlight();
    setRanking(null);
  }

  function planFlight(points) {
    const nextAltitude = altitude + points;
    return {
      altitude: nextAltitude,
      destination: flightDestination(
        index,
        points,
        nextAltitude,
        possibleAltitudes[index],
      ),
    };
  }

  function submit(event) {
    event.preventDefault();
    if (!guess.trim() || result || movingAnswer || leaving) return;
    const match = findAnswer(prompt, guess);
    if (!match) {
      setError("That guess didn’t match. Try another.");
      input.current?.focus({ preventScroll: true });
      return;
    }
    setFound((count) => count + 1);
    rankedFlight.current.answers[index] = match.name;
    setMovingAnswer({
      answer: match,
      skipped: false,
      flight: planFlight(match.points),
    });
  }

  function finishClimb() {
    if (!movingAnswer) return;
    setResult(movingAnswer);
    setMovingAnswer(null);
    if (index === prompts.length - 1 && found) saveRanking();
  }

  async function saveRanking() {
    const flight = rankedFlight.current;
    if (flight.pending || flight.saved) return;
    flight.pending = true;
    setRanking({ status: "loading" });
    try {
      const comparison = await submitFlight(flight);
      flight.saved = true;
      if (rankedFlight.current === flight) {
        setRanking({ status: "ready", ...comparison });
      }
    } catch {
      if (rankedFlight.current === flight) setRanking({ status: "error" });
    } finally {
      flight.pending = false;
    }
  }

  function skip() {
    if (result || movingAnswer || leaving) return;
    const deepCut = prompt.answers.reduce((best, answer) =>
      answer.points > best.points ? answer : best,
    );
    const flight = planFlight(0);
    setFlight(flight);
    setMovingAnswer({ answer: deepCut, skipped: true, flight });
  }

  return (
    <dialog
      ref={dialog}
      id="portfolio-dive"
      className="portfolio-dive"
      data-leaving={leaving}
      aria-labelledby="portfolio-dive-title"
      onCancel={(event) => {
        event.preventDefault();
        if (tierGuide.current?.open) {
          tierGuide.current.open = false;
          tierGuide.current.querySelector("summary")?.focus();
          return;
        }
        if (lookingDown) {
          setLookingDown(false);
          return;
        }
        close();
      }}
    >
      {open && (
        <div
          className="portfolio-dive__shell"
          data-looking-down={lookingDown}
          style={{ "--question-exit-time": `${questionExitTime}ms` }}
        >
          <NightFlightScene
            altitude={altitude}
            maxAltitude={maxAltitude}
            destination={destination}
            lookingDown={lookingDown}
            onArrival={finishClimb}
          />
          <header className="portfolio-dive__header">
            <h2 id="portfolio-dive-title">{flightTitle}</h2>
            <div className="portfolio-dive__header-actions">
              <details ref={tierGuide} className="portfolio-dive__guide">
                <summary>Answer tiers</summary>
                <div className="portfolio-dive__tier-guide">
                  <p id="portfolio-dive-help">Rarer answers take you higher.</p>
                  <ol>
                    {answerTiers.map((item) => (
                      <li key={item.id} data-tier={item.id}>
                        <span
                          className="portfolio-dive__tier-dot"
                          aria-hidden="true"
                        />
                        <span>{item.name}</span>
                        <span>+{formatAltitude(item.minimum)}</span>
                      </li>
                    ))}
                  </ol>
                  <p>
                    Rankings save recognized answers and an anonymous browser
                    ID.
                  </p>
                </div>
              </details>
              <button
                type="button"
                className="portfolio-dive__text-button"
                onClick={() => close()}
              >
                Back to portfolio
              </button>
            </div>
          </header>
          {lookingDown && (
            <button
              ref={resumeQuestions}
              type="button"
              className="portfolio-dive__primary portfolio-dive__resume"
              onClick={() => setLookingDown(false)}
            >
              Back to questions
            </button>
          )}
          {revealing && (
            <div
              className="portfolio-dive__tier-reveal"
              data-tier={tier.id}
              style={{ "--reveal-time": `${tierRevealTime}ms` }}
              role="status"
            >
              <div className="portfolio-dive__tier-card">
                <div className="portfolio-dive__tier-meter" aria-hidden="true">
                  {answerTiers.map(({ id, minimum }) => (
                    <i key={id} data-lit={minimum <= tier.minimum} />
                  ))}
                </div>
                <p className="portfolio-dive__tier-title">{tier.name}</p>
                <p className="portfolio-dive__tier-answer">
                  {movingAnswer.answer.name}
                </p>
                <p className="portfolio-dive__tier-points">
                  +{formatAltitude(tier.minimum)}
                </p>
              </div>
            </div>
          )}
          <div
            className="portfolio-dive__climbing"
            data-visible={climbing}
            data-tier={tier?.id}
            aria-hidden={!climbing}
            role="status"
          >
            <span className="portfolio-dive__pulse" aria-hidden="true" />
            <span>
              {destination.action}
              {scoredAnswer &&
                !scoredAnswer.skipped &&
                ` · +${formatAltitude(scoredAnswer.answer.points)}`}
            </span>
          </div>
          <div
            className="portfolio-dive__game"
            data-tier={result ? tier?.id : undefined}
            data-visible={cardVisible}
            data-advancing={advancing}
            inert={!cardVisible || advancing}
          >
            <div className="portfolio-dive__progress">
              <span>
                {finished
                  ? "Flight complete"
                  : `Question ${index + 1} of ${prompts.length}`}
              </span>
              <span aria-label={`Altitude ${formatAltitude(altitude)}`}>
                {formatAltitude(altitude)}
              </span>
            </div>
            <progress
              aria-label="Questions completed"
              style={{ "--question-count": prompts.length }}
              value={
                finished ? prompts.length : index + Number(Boolean(result))
              }
              max={prompts.length}
            />

            {finished ? (
              <div className="portfolio-dive__question" key="results">
                <h3 ref={feedback} tabIndex={-1}>
                  {formatAltitude(altitude)} altitude
                </h3>
                <p>
                  You found {found} of {prompts.length} answers. The highest
                  possible altitude is {formatAltitude(maxAltitude)}.
                </p>
                {altitude <= earthAltitudeCutoff && (
                  <p>
                    Score over {formatAltitude(earthAltitudeCutoff)} to see
                    Earth.
                  </p>
                )}
                <div className="portfolio-dive__ranking">
                  <p className="portfolio-dive__ranking-label">
                    All-time ranking
                  </p>
                  <div role="status">
                    {!found ? (
                      <p>Get an answer right to join the ranking.</p>
                    ) : ranking?.status === "ready" ? (
                      ranking.otherPlayers ? (
                        <>
                          <strong>
                            {formatPercentile(ranking.percentile)}
                          </strong>
                          <p>
                            Compared with{" "}
                            {ranking.otherPlayers.toLocaleString()} other{" "}
                            {ranking.otherPlayers === 1 ? "player" : "players"},
                            using one best score per browser.
                          </p>
                        </>
                      ) : (
                        <p>
                          Your score is saved. There are no other players to
                          compare yet.
                        </p>
                      )
                    ) : ranking?.status === "error" ? (
                      <p>All-time ranking is unavailable right now.</p>
                    ) : (
                      <p>Comparing your score…</p>
                    )}
                  </div>
                  {ranking?.status === "error" && (
                    <button
                      type="button"
                      className="portfolio-dive__text-button"
                      onClick={saveRanking}
                    >
                      Retry ranking
                    </button>
                  )}
                </div>
                <div className="portfolio-dive__actions">
                  <button
                    type="button"
                    className="portfolio-dive__primary"
                    onClick={replay}
                  >
                    Play again
                  </button>
                  {viewButton}
                </div>
              </div>
            ) : (
              <div className="portfolio-dive__question" key={prompt.id}>
                <h3
                  id="portfolio-dive-question"
                  ref={questionHeading}
                  tabIndex={-1}
                >
                  {prompt.question}
                </h3>
                {result ? (
                  <div className="portfolio-dive__feedback">
                    <div className="portfolio-dive__tier">
                      <span className="portfolio-dive__badge">
                        {tier && (
                          <span
                            className="portfolio-dive__tier-dot"
                            aria-hidden="true"
                          />
                        )}
                        {tier?.name ?? "One answer"}
                      </span>
                      {!result.skipped && (
                        <span className="portfolio-dive__gain">
                          +{formatAltitude(result.answer.points)}
                        </span>
                      )}
                    </div>
                    <h4 ref={feedback} tabIndex={-1}>
                      {result.answer.name}
                    </h4>
                    <div className="portfolio-dive__actions">
                      <button
                        type="button"
                        className="portfolio-dive__primary"
                        onClick={advance}
                      >
                        {index === prompts.length - 1
                          ? "See results"
                          : "Next question"}
                      </button>
                      {(result.answer.section || prompt.section) && (
                        <button
                          type="button"
                          className="portfolio-dive__text-button"
                          onClick={() =>
                            close(result.answer.section ?? prompt.section)
                          }
                        >
                          Read this section
                        </button>
                      )}
                      {viewButton}
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={submit}
                    aria-labelledby="portfolio-dive-question"
                  >
                    <div className="portfolio-dive__entry">
                      <div className="portfolio-dive__field">
                        <input
                          ref={input}
                          aria-label="Your guess"
                          aria-describedby="portfolio-dive-help"
                          aria-invalid={Boolean(error)}
                          aria-errormessage={
                            error ? "portfolio-dive-error" : undefined
                          }
                          value={guess}
                          placeholder="Your guess"
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                          maxLength={140}
                          onChange={(event) => {
                            setGuess(event.target.value);
                            setError("");
                          }}
                        />
                      </div>
                      <button
                        type="submit"
                        className="portfolio-dive__primary"
                        disabled={!guess.trim()}
                      >
                        Guess
                      </button>
                    </div>
                    {error && (
                      <p
                        id="portfolio-dive-error"
                        className="portfolio-dive__error"
                        role="status"
                      >
                        {error}
                      </p>
                    )}
                    <button
                      type="button"
                      className="portfolio-dive__text-button portfolio-dive__skip"
                      onClick={skip}
                    >
                      Skip question
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
