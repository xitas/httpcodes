'use strict';

// "Which code should I return?": the way through the questions, without markup.
// A path is the list of the ids of the answers.
const Chooser = (() => {
  const PAGE = 'choose';

  const hash = (path) => `#${[PAGE, ...path].join('/')}`;

  // Follows a path. Returns { answered: [{ question, text, path }], step }: the
  // answers so far, each with the path to its question, and where they lead: to
  // a question or to a code. Returns null for a path that is not there.
  function follow(path) {
    const answered = [];
    let step = Questions;
    for (const [index, id] of path.entries()) {
      const answer = step.answers?.find((each) => each.id === id);
      if (!answer) return null;
      answered.push({ question: step.question, text: answer.text, path: path.slice(0, index) });
      step = answer;
    }
    return { answered, step };
  }

  // The path of every answer: [{ path, step }].
  function all(step = Questions, path = []) {
    return (step.answers ?? []).flatMap((answer) => {
      const here = [...path, answer.id];
      return [{ path: here, step: answer }, ...all(answer, here)];
    });
  }

  // The codes that are easily taken instead, without those that an API would
  // not choose: [{ entry, difference }].
  const instead = (code) => Codes.related(code).filter(({ entry }) => entry.kind === 'official' && !entry.neverSend);

  return { PAGE, hash, follow, all, instead };
})();
