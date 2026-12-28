'use strict';

// The questions of "Which code should I return?", as a tree. An answer leads to
// the next question, or to a code:
//   id                  its part of the address; a shared link needs it, so it
//                       must not change
//   text                what the button says
//   hint                more about the answer, or left out
//   question, answers   what is asked next
//   code, why           the code, and one sentence that says why
const Questions = {
  question: 'What happened?',
  answers: [
    {
      id: 'worked',
      text: 'It worked',
      question: 'What do you send back?',
      answers: [
        { id: 'data', text: 'The data or the result', code: 200, why: 'The request worked, and the client gets what it asked for.' },
        { id: 'created', text: 'Something new was created', code: 201, why: 'The request made something new, and a Location header can say where it is.' },
        { id: 'later', text: 'The work will finish later', code: 202, why: 'You took the request, but nobody knows yet how the work will end.' },
        { id: 'nothing', text: 'Nothing', code: 204, why: 'The work is done, and the answer has no body.' },
        { id: 'part', text: 'Only the part that the client asked for with Range', code: 206, why: 'The body is not the whole file, and Content-Range says which part it is.' },
        { id: 'many', text: 'Many results, and some of them failed', code: 207, why: 'One code can’t speak for all of them, so the body has a status for each.' },
      ],
    },
    {
      id: 'moved',
      text: 'The client should go to another address',
      question: 'Why should it go there?',
      answers: [
        { id: 'result', text: 'A form was sent, and a result page should show', code: 303, why: 'The browser fetches the result page with GET, so a reload does not send the form again.' },
        {
          id: 'for-good',
          text: 'It moved for good',
          question: 'Must a POST stay a POST?',
          answers: [
            { id: 'yes', text: 'Yes, with the same method and body', code: 308, why: 'The move is for good, and the client must repeat the same request at the new address.' },
            { id: 'no', text: 'No, or there are only GET requests', code: 301, why: 'The move is for good, and it does no harm if a client turns a POST into a GET.' },
          ],
        },
        {
          id: 'for-now',
          text: 'It is there only for now',
          question: 'Must a POST stay a POST?',
          answers: [
            { id: 'yes', text: 'Yes, with the same method and body', code: 307, why: 'The old address stays the right one, and the client must repeat the same request at the other.' },
            { id: 'no', text: 'No, or there are only GET requests', code: 302, why: 'The old address stays the right one, and it does no harm if a client turns a POST into a GET.' },
          ],
        },
      ],
    },
    { id: 'current', text: 'The client’s stored copy is still current', code: 304, why: 'The client can go on using its copy, so you don’t send the content again.' },
    {
      id: 'request',
      text: 'Something in the request is wrong',
      question: 'What is wrong with it?',
      answers: [
        { id: 'unreadable', text: 'It can’t be read, or something is missing', hint: 'Many APIs use 400 for this and for values that break a rule.', code: 400, why: 'The server can’t use the request as it is, and the client has to correct it.' },
        { id: 'format', text: 'The format of the body is not supported', code: 415, why: 'You don’t accept this Content-Type, whatever the body says.' },
        { id: 'value', text: 'The format is right, but a value breaks a rule', hint: 'Many APIs use 400 for this too.', code: 422, why: 'You can read the body, but you can’t do what it says.' },
        {
          id: 'too-large',
          text: 'Something is too large',
          question: 'What is too large?',
          answers: [
            { id: 'body', text: 'The body', code: 413, why: 'The body is larger than you allow.' },
            { id: 'address', text: 'The address', code: 414, why: 'The address is longer than you are willing to read.' },
            { id: 'headers', text: 'The headers or cookies', code: 431, why: 'One header, or all of them together, is larger than you allow.' },
          ],
        },
        { id: 'accept', text: 'You can’t answer in a format that the client accepts', code: 406, why: 'The Accept headers of the request leave out every format that you have.' },
      ],
    },
    {
      id: 'refused',
      text: 'The client may not do this',
      question: 'Why not?',
      answers: [
        { id: 'unknown', text: 'You don’t know who it is', code: 401, why: 'The client has to sign in first, and the answer must say how in WWW-Authenticate.' },
        {
          id: 'rights',
          text: 'You know who it is, but the rights are missing',
          question: 'May the client know that the thing exists?',
          answers: [
            { id: 'yes', text: 'Yes', code: 403, why: 'You understood the request and know the client, but the answer is no.' },
            { id: 'no', text: 'No', code: 404, why: 'A 403 would show that there is something to hide, and a 404 does not.' },
          ],
        },
        { id: 'too-many', text: 'It sent too many requests', code: 429, why: 'The client has reached its limit and can go on after a while.' },
        { id: 'payment', text: 'Something has to be paid first', code: 402, why: 'Money is all that is missing, but the standard only reserves this code, so explain it in the body.' },
        { id: 'law', text: 'The law forbids it', code: 451, why: 'A legal demand makes you block it, not a rule of your own.' },
      ],
    },
    {
      id: 'missing',
      text: 'The thing is not there, or not for this method',
      question: 'Which of these is it?',
      answers: [
        { id: 'nothing', text: 'Nothing is there, or you are not sure', code: 404, why: 'It says only that there is nothing now, and leaves everything else open.' },
        { id: 'removed', text: 'It was removed for good', code: 410, why: 'Clients and search engines learn that they can forget the address.' },
        { id: 'method', text: 'It is there, but not for this method', code: 405, why: 'The address is right, and the answer must list the methods that work in Allow.' },
      ],
    },
    {
      id: 'conflict',
      text: 'It clashes with what is stored now',
      question: 'How does it clash?',
      answers: [
        { id: 'condition', text: 'The client sent a condition such as If-Match, and it is false', code: 412, why: 'The client itself asked you to stop in this case.' },
        { id: 'no-condition', text: 'You require a condition, and it is missing', code: 428, why: 'Without a condition, the client could overwrite a change that it has not seen.' },
        { id: 'other', text: 'In any other way, such as a name that is taken', code: 409, why: 'The request is fine by itself, but it does not fit what is stored right now.' },
      ],
    },
    {
      id: 'server',
      text: 'The problem is on the server',
      question: 'What is the problem?',
      answers: [
        { id: 'failed', text: 'Your own code failed', code: 500, why: 'The request may be fine, and the client can’t do anything about the failure.' },
        { id: 'busy', text: 'It is overloaded or under maintenance', code: 503, why: 'The state should pass, and Retry-After can say when to try again.' },
        { id: 'bad-answer', text: 'The server behind you gave a bad answer', code: 502, why: 'You only pass requests on, and what came back was of no use.' },
        { id: 'no-answer', text: 'The server behind you did not answer in time', code: 504, why: 'You only pass requests on, and you waited in vain.' },
        { id: 'method', text: 'The server doesn’t know this method at all', code: 501, why: 'The method works nowhere on this server, not only at this address.' },
      ],
    },
  ],
};
