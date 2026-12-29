'use strict';

// Codes for success. codes.js describes the fields.
const Codes2xx = [
  {
    code: 200,
    name: 'OK',
    kind: 'official',
    common: true,
    aka: [],
    words: ['success', 'it worked', 'everything fine', 'successful request'],
    source: { document: 'RFC 9110', section: '15.3.1', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.1' },
    short: 'The request worked, and the answer has the result.',
    explanation: [
      '200 is the normal answer when all went well. What the body holds depends on the method: for GET it is the thing you asked for, for POST the result of the action, for PUT and DELETE a report about it.',
      'A 200 normally has a body, which may be empty. If there is never anything to send back, 204 says so more clearly.',
      'In practice, some APIs answer 200 even when something failed, and put the error into the body. GraphQL APIs often work this way. Read the documentation, and check the body as well as the code.',
    ],
    useWhen: ['A GET request returns data, including an empty list.', 'A POST, PUT, PATCH or DELETE request finished, and you return a result.'],
    avoidWhen: ['You created something new. 201 says that better.', 'The work is not finished yet. That is 202.', 'Something failed. Monitoring, caches and clients look at the code and would count the error as a success.'],
    causes: ['The request was correct and the server finished it.', 'A search found nothing, and the API returned an empty list.', 'An API or a proxy hides an error behind a 200, for example with a login page.'],
    tips: {
      client: ['If you get 200 but not the data you expect, look at Content-Type first. HTML instead of JSON often means a login or error page.', 'If the data is old, look at the Age and Cache-Control headers. The answer may come from a cache.'],
      server: ['Send ETag or Last-Modified with GET answers, so that clients can ask later whether something changed.', 'Set Cache-Control on purpose. Without it, a cache may keep a 200 for a time that it chooses itself.'],
    },
    example: {
      request: `GET /v1/products/42 HTTP/1.1
Host: api.example.com
Accept: application/json`,
      response: `HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 77
Cache-Control: max-age=60
ETag: "p42-v7"

{"id":42,"name":"Desk lamp","price":"24.90","currency":"EUR","in_stock":true}`,
    },
    headers: [
      { name: 'Content-Type', why: 'It tells the client how to read the body, for example as JSON.' },
      { name: 'Cache-Control', why: 'It says who may keep the answer, and for how long.' },
      { name: 'ETag', why: 'A label for this version of the data. The client can send it back to ask whether the data changed.' },
    ],
    cacheable: true,
    caching: 'Yes, for GET and HEAD. Without Cache-Control or Expires, a cache may guess how long to keep it. Answers to POST need explicit rules.',
    retry: 'Not needed. The request worked.',
    confused: [],
  },
  {
    code: 201,
    name: 'Created',
    kind: 'official',
    common: true,
    aka: [],
    words: ['new record', 'created resource', 'insert', 'post success', 'signed up'],
    source: { document: 'RFC 9110', section: '15.3.2', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.2' },
    short: 'The request worked and created something new.',
    explanation: [
      'A new thing exists now, such as an order or a user. The Location header says where to find it. Without Location, the new thing is at the address of the request, which is usual for PUT.',
      'The thing must exist when you answer. If it will be created later, 202 is the honest code.',
      'The body often holds the new object, so that the client learns its ID and the values that the server filled in. This is a common habit, not a duty.',
    ],
    useWhen: ['A POST to a collection, such as /orders, added an item.', 'A PUT created something at an address that was empty before.'],
    avoidWhen: ['A PUT only changed something that was already there. Use 200 or 204.', 'The creation still waits in a queue. Use 202.'],
    causes: ['A form or an API call added a new record.', 'A file was uploaded to a new address.', 'A client repeated a POST, and the server created a second copy.'],
    tips: {
      client: ['Read Location instead of building the address yourself.', 'If you got no answer to a POST, do not simply send it again: the thing may already exist. Use an idempotency key if the API offers one.'],
      server: ['Always send Location with the address of the new thing.', 'Let clients send a unique key with a POST, so that a repeated request does not create a second item.'],
    },
    example: {
      request: `POST /v1/orders HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 30

{"product_id":42,"quantity":2}`,
      response: `HTTP/1.1 201 Created
Location: https://api.example.com/v1/orders/9001
Content-Type: application/json
Content-Length: 55

{"id":9001,"product_id":42,"quantity":2,"status":"new"}`,
    },
    headers: [
      { name: 'Location', why: 'The address of the new thing.' },
      { name: 'ETag', why: 'The version of the new thing. The client can use it for a safe update later.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers. In practice nobody caches it.',
    retry: 'Not needed. If you repeat a POST, you may create a second item.',
    confused: [[200, '201 says that something new exists now; 200 says only that the request worked.']],
  },
  {
    code: 202,
    name: 'Accepted',
    kind: 'official',
    common: true,
    aka: [],
    words: ['background job', 'queued', 'async', 'asynchronous', 'in progress', 'not finished yet'],
    source: { document: 'RFC 9110', section: '15.3.3', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.3' },
    short: 'The server took the request but has not finished the work.',
    explanation: [
      'Some work takes too long for one request, for example a report or a video conversion. The server puts it into a queue and answers 202 at once.',
      'It is not a promise. The work can still fail, and HTTP has no way to send a second answer later. The client has to ask, or the server has to call back.',
      'A good 202 therefore says where to look for the state of the job. The standard asks for such a hint but gives no fixed format. Many APIs use a status address in the body or in Location.',
    ],
    useWhen: ['The work goes to a queue or a background job.', 'Another system finishes the work, and you do not know when.'],
    avoidWhen: ['The work is already done. Use 200, 201 or 204.', 'You can see now that the request is wrong. Check it first and answer 400 or 422.'],
    causes: ['A report, an export or an import was started.', 'A message was put into a queue.', 'An order was taken but needs a check by a person.'],
    tips: {
      client: ['Do not treat 202 as done. Ask the status address until the job has succeeded or failed.', 'Wait between two questions. Follow Retry-After if the server sends it.'],
      server: ['Give every job an ID and an address that shows its state, its result and its error.', 'Check the input before you answer, so that obvious mistakes do not fail in the background where nobody sees them.'],
    },
    example: {
      request: `POST /v1/exports HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 29

{"type":"orders","year":2026}`,
      response: `HTTP/1.1 202 Accepted
Location: https://api.example.com/v1/jobs/5f1c
Retry-After: 10
Content-Type: application/json
Content-Length: 84

{"job":"5f1c","state":"waiting","status_url":"https://api.example.com/v1/jobs/5f1c"}`,
    },
    headers: [
      { name: 'Location', why: 'Many APIs put the address of the job here. The standard does not fix a meaning for it in a 202, so describe it in your documentation.' },
      { name: 'Retry-After', why: 'A hint how long to wait before asking for the state. It is a common habit here, not a rule.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers. The state of the job changes anyway.',
    retry: 'Do not send the request again, or the work may run twice. Ask for the state of the job instead.',
    confused: [
      [200, '200 means that the work is done; 202 means that it was only taken on.'],
      [201, '201 means that the new thing exists now; 202 means that it may exist later.'],
      [102, '102 keeps one long request alive; 202 ends the request and lets the work go on in the background.'],
    ],
  },
  {
    code: 203,
    name: 'Non-Authoritative Information',
    kind: 'official',
    aka: [],
    words: ['modified by proxy', 'changed on the way', 'transforming proxy'],
    source: { document: 'RFC 9110', section: '15.3.4', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.4' },
    short: 'The request worked, but a proxy changed the answer on the way.',
    explanation: [
      'A proxy between client and server can change an answer, for example make images smaller. With 203 it admits that the content is not exactly what the server sent.',
      'You rarely see it. Most proxies that change content keep the 200 and say nothing.',
    ],
    useWhen: ['You run a proxy that changes the content of answers, and you want clients to know.'],
    avoidWhen: ['You are the server itself. Its own answer is a 200, whatever the data is based on.'],
    causes: ['A company proxy or a mobile network changed the answer.', 'An API uses it, against its meaning, for data from a third party.'],
    tips: {
      client: ['Compare with an answer that does not pass the proxy. HTTPS prevents changes by proxies that you did not set up.'],
      server: ['If your content must arrive unchanged, send “Cache-Control: no-transform” and use HTTPS.'],
    },
    example: {
      request: `GET /news/today HTTP/1.1
Host: www.example.com
Accept: text/plain`,
      response: `HTTP/1.1 203 Non-Authoritative Information
Via: 1.1 proxy.example.net
Content-Type: text/plain
Content-Length: 33

Short version, made by the proxy.`,
    },
    headers: [
      { name: 'Via', why: 'It names the proxies that the answer passed.' },
      { name: 'Cache-Control', why: 'With “no-transform”, the server asks proxies not to change the content.' },
    ],
    cacheable: true,
    caching: 'Yes, for GET and HEAD. A cache may choose the time itself if there are no explicit headers.',
    retry: 'Not needed. A second request through the same proxy will be changed again.',
    confused: [[200, '200 is the answer as the server made it; 203 is the answer after a proxy changed it.']],
  },
  {
    code: 204,
    name: 'No Content',
    kind: 'official',
    common: true,
    aka: [],
    words: ['empty response', 'nothing to return', 'delete success', 'no body', 'saved'],
    source: { document: 'RFC 9110', section: '15.3.5', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.5' },
    short: 'The request worked, and there is no body to send back.',
    explanation: [
      'The action is done and the server has nothing more to say. The answer ends after its headers. It must not have a body, and also no Content-Length.',
      'In a browser, the page stays as it is. That fits a “Save” button that should not load a new page.',
      'The headers can still carry news. After a PUT, an ETag tells the client which version is now stored.',
    ],
    useWhen: ['A DELETE worked and there is nothing to report.', 'A PUT or PATCH saved the data exactly as sent.', 'A click counter or a similar call needs no answer.'],
    avoidWhen: ['A search found nothing. Return 200 with an empty list, so that clients can read the body as always.', 'The thing does not exist. That is 404.'],
    causes: ['A record was deleted.', 'A setting was saved.', 'A browser asked for permission before a cross-origin request, and the server said yes.'],
    tips: {
      client: ['Do not try to read JSON from a 204. An empty text is not valid JSON, and the parser fails. Check the code first.', 'If you need the new state, send a GET afterwards.'],
      server: ['Send no body at all. Some clients read leftover bytes as the start of the next answer.', 'If clients always ask again after the change, return 200 with the new state and save them a request.'],
    },
    example: {
      request: `DELETE /v1/orders/9001 HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 204 No Content
Date: Mon, 14 Dec 2026 09:30:00 GMT`,
    },
    headers: [
      { name: 'ETag', why: 'After a PUT, it names the version that is now stored.' },
      { name: 'Content-Length', why: 'It must not be there, because a 204 never has a body.' },
    ],
    cacheable: true,
    caching: 'Yes by the standard, but it matters only for GET and HEAD. Answers to DELETE and PUT are not stored.',
    retry: 'Not needed. A second DELETE does no harm but often answers 404.',
    confused: [
      [200, '200 normally brings a body; 204 never has one.'],
      [202, '202 has only taken on the work; 204 has finished it.'],
    ],
  },
  {
    code: 205,
    name: 'Reset Content',
    kind: 'official',
    aka: [],
    words: ['clear the form', 'reset form', 'next entry'],
    source: { document: 'RFC 9110', section: '15.3.6', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.6' },
    short: 'The request worked, and the client should clear the form that sent it.',
    explanation: [
      'It was made for people who enter many records one after another. After each one is saved, the form becomes empty again and is ready for the next.',
      'In practice, do not count on browsers to clear a form because of it. Pages use a script for that. The code is therefore rare, and an API hardly ever needs it.',
    ],
    useWhen: ['You control both sides, and your client knows that 205 means “clear the form”.'],
    avoidWhen: ['You only want to say that there is no body. Use 204.'],
    causes: ['An application for data entry uses the code on purpose.'],
    tips: {
      client: ['Treat it like a 204, and clear the form with your own code.'],
      server: ['Send no content. Unlike a 204, the message should say that its length is 0, so that the client does not wait for a body.'],
    },
    example: {
      request: `POST /entries HTTP/1.1
Host: intranet.example.com
Content-Type: application/x-www-form-urlencoded
Content-Length: 17

item=Lamp&count=3`,
      response: `HTTP/1.1 205 Reset Content
Content-Length: 0`,
    },
    headers: [{ name: 'Content-Length', why: 'The value 0 tells the client that no body follows.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not needed. If you repeat the request, you may save the record twice.',
    confused: [[204, 'Both have no body: with 204 the page stays as it is, with 205 the client should clear the form.']],
  },
  {
    code: 206,
    name: 'Partial Content',
    kind: 'official',
    aka: [],
    words: ['range request', 'resume download', 'video streaming', 'download part of a file', 'seek'],
    source: { document: 'RFC 9110', section: '15.3.7', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.7' },
    short: 'The answer has only the part of the file that the client asked for.',
    explanation: [
      'A client can ask for a part of a file with the Range header. Players do it to jump inside a video, and download tools to continue after a break. The server answers 206 with that part.',
      'Content-Range says which bytes these are and how long the whole file is. Content-Length is only the length of the part.',
      'Ranges are optional. A server may ignore the header and send the whole file with 200, so a client must be ready for both.',
      'If the client asks for several parts at once, the body has the type multipart/byteranges, and each part carries its own Content-Range.',
    ],
    useWhen: ['The request has a Range that fits the file, and you send only that part.'],
    avoidWhen: ['The request has no Range. Then the answer is 200 with everything.', 'You split a list of records into pages. That is a normal 200 with links to the next page.'],
    causes: ['A browser plays a video or audio file.', 'A download continues after a break.', 'A tool loads a big file in several parts at the same time.'],
    tips: {
      client: ['Check the code before you add the bytes to your file. After a 200 you have the whole file, not the rest.', 'Send If-Range with the ETag of the first part. If the file has changed, you get the new file instead of a part that does not fit.'],
      server: ['Send “Accept-Ranges: bytes” to show that ranges work.', 'If videos do not start in Safari, check that your server answers range requests with 206.'],
    },
    example: {
      request: `GET /logs/app.txt HTTP/1.1
Host: files.example.com
Range: bytes=20-39
If-Range: "log-77"`,
      response: `HTTP/1.1 206 Partial Content
Content-Range: bytes 20-39/58
Content-Length: 20
Content-Type: text/plain
ETag: "log-77"
Accept-Ranges: bytes

10:01 Request 1 done`,
    },
    headers: [
      { name: 'Range', why: 'In the request, it names the part that the client wants.' },
      { name: 'Content-Range', required: true, why: 'Required for a single part. It says which bytes follow and how long the whole file is.' },
      { name: 'ETag', why: 'Parts may be joined only if they come from the same version of the file.' },
      { name: 'If-Range', why: 'In the request, it prevents parts of two versions from being mixed.' },
    ],
    cacheable: true,
    caching: 'Yes. A cache may store parts and join them later, but only if they come from the same version of the file.',
    retry: 'Not needed. To get the rest, ask for the next range.',
    confused: [[200, '200 brings the whole file; 206 brings only the part that the Range header asked for.']],
  },
  {
    code: 207,
    name: 'Multi-Status',
    kind: 'official',
    aka: [],
    words: ['batch', 'bulk', 'partial success', 'some failed', 'several results', 'webdav'],
    source: { document: 'RFC 4918', section: '11.1', url: 'https://www.rfc-editor.org/rfc/rfc4918.html#section-11.1' },
    short: 'The body has a separate status for each part of the request.',
    explanation: [
      'WebDAV requests can touch many files at once. Some may work and others fail, so one code is not enough. The 207 says “look inside”, and the XML body lists a status for each file.',
      'Although it is a 2xx code, everything inside may have failed. Never read a 207 as “all good”.',
      'Many JSON APIs borrow the code for bulk requests. That goes beyond the standard, which describes an XML body. It works well if you document the format.',
    ],
    useWhen: ['You run a WebDAV server.', 'A bulk request can partly fail, and your documentation explains how to read the body.'],
    avoidWhen: ['The request does one thing. Use the normal code for it.', 'The whole request is wrong. Answer 400 before you start.'],
    causes: ['A WebDAV client listed, moved or deleted a folder.', 'A bulk call to an API had mixed results.'],
    tips: {
      client: ['Go through every entry in the body, and handle the failed ones.', 'Repeat only the entries that failed.'],
      server: ['Give each entry its own code, as if it had been a single request.', 'Watch failed entries in your monitoring. It sees only a 2xx code.'],
    },
    example: {
      request: `DELETE /projects/old/ HTTP/1.1
Host: files.example.com`,
      response: `HTTP/1.1 207 Multi-Status
Content-Type: application/xml; charset=utf-8
Content-Length: 280

<?xml version="1.0" encoding="utf-8"?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>https://files.example.com/projects/old/plan.txt</d:href>
    <d:status>HTTP/1.1 423 Locked</d:status>
    <d:error><d:lock-token-submitted/></d:error>
  </d:response>
</d:multistatus>`,
      note: 'One locked file stops the DELETE, so its folder stays too.',
    },
    headers: [{ name: 'Content-Type', why: 'WebDAV answers are XML. A JSON API that borrows the code sends JSON instead.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Depends on the entries inside. Repeat only those that failed, and only if their own code allows it.',
    confused: [[200, '200 speaks for the whole request; 207 leaves the verdict to the entries in its body.']],
  },
  {
    code: 208,
    sends: 207,
    name: 'Already Reported',
    kind: 'official',
    aka: [],
    words: ['webdav bindings', 'listed before', 'duplicate folder'],
    source: { document: 'RFC 5842', section: '7.1', url: 'https://www.rfc-editor.org/rfc/rfc5842.html#section-7.1' },
    short: 'Inside a WebDAV list: this folder was already described above.',
    explanation: [
      'In some WebDAV systems, the same folder can appear in several places. When a client lists everything, the server describes the folder once with 200. At every other place it writes 208 and does not repeat the content.',
      'It stands inside the body of a 207, not in the status line of a normal answer. If you see it as the status of a JSON API, somebody has given it a meaning of their own, often “this item already exists”.',
    ],
    useWhen: ['You run a WebDAV server with bindings, and the client has said that it knows them with “DAV: bind”.'],
    avoidWhen: ['You want to say that a record already exists. Use 409, or 200 with the existing record.'],
    causes: ['A folder is reachable in more than one way, and the client asked for the whole tree.'],
    tips: {
      client: ['Take the content from the entry with the same resource ID that has the status 200.'],
      server: ['Send 208 only to clients that know it. For all others, a loop of folders is an error, 508.'],
    },
    example: {
      request: `PROPFIND /team/ HTTP/1.1
Host: files.example.com
Depth: infinity
DAV: bind
Content-Type: application/xml; charset=utf-8
Content-Length: 73

<d:propfind xmlns:d="DAV:"><d:prop><d:resource-id/></d:prop></d:propfind>`,
      response: `HTTP/1.1 207 Multi-Status
Content-Type: application/xml; charset=utf-8
Content-Length: 620

<?xml version="1.0" encoding="utf-8"?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/team/docs/</d:href>
    <d:propstat>
      <d:prop><d:resource-id><d:href>urn:uuid:3f0c2a10-0000-4000-8000-000000000001</d:href></d:resource-id></d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/team/shared/</d:href>
    <d:propstat>
      <d:prop><d:resource-id><d:href>urn:uuid:3f0c2a10-0000-4000-8000-000000000001</d:href></d:resource-id></d:prop>
      <d:status>HTTP/1.1 208 Already Reported</d:status>
    </d:propstat>
  </d:response>
</d:multistatus>`,
      note: 'The status line says 207. The 208 stands inside, because /team/shared/ is the same folder as /team/docs/.',
    },
    headers: [
      { name: 'DAV', why: 'In the request, “bind” says that the client understands 208.' },
      { name: 'Depth', why: 'In the request, “infinity” asks for all levels. Only then can 208 occur.' },
    ],
    cacheable: false,
    caching: 'No. It is a note inside another answer.',
    retry: 'Not needed. It is not an error.',
    confused: [[207, '207 is the status of the whole answer; 208 marks a single entry inside it.']],
  },
  {
    code: 226,
    name: 'IM Used',
    kind: 'official',
    aka: ['Instance Manipulation Used'],
    words: ['delta encoding', 'only the changes', 'diff', 'instance manipulation'],
    source: { document: 'RFC 3229', section: '10.4.1', url: 'https://www.rfc-editor.org/rfc/rfc3229.html#section-10.4.1' },
    short: 'The answer has only the changes since the version that the client already has.',
    explanation: [
      'The client says which version it has, and which kinds of difference it can apply. The server then sends just the difference instead of the whole document. “IM” stands for instance manipulation.',
      'The idea was meant to save bandwidth, but browsers never took it up widely, so you will hardly meet it.',
    ],
    useWhen: ['The client sent A-IM with a method that you support, and you know the version that it has.'],
    avoidWhen: ['The client did not send A-IM. Then send the full document with 200.'],
    causes: ['A feed reader asked for only the new entries.'],
    tips: {
      client: ['Send A-IM only if you can join the changes with your stored copy.'],
      server: ['If you no longer have the client’s version, send the full document with 200.'],
    },
    example: {
      request: `GET /news.txt HTTP/1.1
Host: news.example.com
If-None-Match: "news-10"
A-IM: diffe`,
      response: `HTTP/1.1 226 IM Used
ETag: "news-11"
IM: diffe
Cache-Control: no-store
Content-Type: text/plain
Content-Length: 38

1a
The harbor bridge is open again.
.
`,
      note: 'The body is a script in the format of “diff -e”. It adds one line after line 1.',
    },
    headers: [
      { name: 'A-IM', why: 'In the request, it lists the methods that the client can apply.' },
      { name: 'IM', required: true, why: 'It names the method that the server used.' },
      { name: 'ETag', required: true, why: 'Required. It names the new version that the client has after it applied the changes.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers. A cache that does not know the code must not use it for other requests.',
    retry: 'Not needed. If the changes do not fit, ask again without A-IM and get the full document.',
    confused: [[206, '206 sends a range of bytes of one version; 226 sends the difference between two versions.']],
  },
];
