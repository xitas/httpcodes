'use strict';

// The page "Which code should I return?": one question at a time, then a code.
const ChoosePage = (() => {
  const { $, make } = Dom;
  const TITLE = 'Which code should I return?';

  const link = (path, place, attributes, ...content) => make('a', { href: Chooser.hash(path), 'data-place': place, ...attributes }, ...content);

  // The answers so far. Each leads back to its question.
  function trail(answered) {
    const items = answered.map(({ question, text, path }) => make('li', {}, link(path, 'answered', { class: 'answered' }, make('span', { class: 'answered-question' }, question), ' ', make('span', { class: 'answered-text' }, text))));
    return make('nav', { class: 'trail', 'aria-label': 'Your answers' }, make('ol', { role: 'list' }, ...items), link([], 'restart', { class: 'button small' }, 'Start again'));
  }

  const heading = (...content) => make('h2', { id: 'choose-step', tabindex: '-1' }, ...content);

  function question({ question: text, answers }, path) {
    const items = answers.map(({ id, text: answer, hint }) => make('li', {}, link([...path, id], 'answer', { class: 'answer' }, make('span', {}, answer), ...(hint ? [' ', make('span', { class: 'answer-hint' }, hint)] : []))));
    return [heading(text), make('ul', { class: 'answers', role: 'list' }, ...items)];
  }

  function result({ code, why }, path) {
    const { name } = Codes.byCode(code);
    return [
      heading(make('span', { class: 'title-number' }, String(code)), ' ', name),
      make('p', { class: 'lead' }, why),
      make(
        'div',
        { class: 'choose-actions' },
        make('a', { class: 'button', href: `#${code}`, 'data-place': 'chosen' }, `Open ${code}`),
        Dom.copyButton('Copy link', () => Route.shareUrl(Chooser.hash(path), window.location), { title: 'Copy the link to this answer' }),
      ),
      make('section', { class: 'part', 'aria-labelledby': 'choose-instead' }, make('h3', { id: 'choose-instead' }, 'Easily taken instead'), Lists.related(code, Chooser.instead(code))),
    ];
  }

  function show({ path, note }, { onBack }) {
    const { answered, step } = Chooser.follow(path);
    $('code').replaceChildren(
      make('header', { class: 'code-head' }, make('h1', { id: 'code-title', tabindex: '-1' }, TITLE), ...(path.length ? [] : [make('p', { class: 'lead' }, 'Answer a few questions about your API, and get one code.')])),
      make('div', { class: 'code-actions only-back' }, Lists.backButton(onBack)),
      ...(note ? [make('p', { class: 'notice' }, note)] : []),
      ...(answered.length ? [trail(answered)] : []),
      make('div', { class: 'step' }, ...(step.answers ? question(step, path) : result(step, path))),
    );
  }

  return { TITLE, show };
})();
