'use strict';

// Informational codes. codes.js describes the fields.
const Codes1xx = [
  {
    code: 100,
    name: 'Continue',
    kind: 'official',
    aka: [],
    words: ['send the body', 'go on', 'expect 100-continue', 'large upload'],
    source: { document: 'RFC 9110', section: '15.2.1', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.2.1' },
    short: 'The server has read the headers and is ready to receive the body.',
    explanation: [
      'A client with a large body can first ask whether it is worth sending. It sends only the headers, with “Expect: 100-continue”, and waits. If the server answers 100, the client sends the body.',
      'It is an interim answer. A final one, such as 201 or 413, always follows on the same connection.',
      'If the headers alone are enough to refuse the request, the server skips the 100 and sends the error at once, for example 401. The body then never has to travel.',
    ],
    useWhen: ['The request has “Expect: 100-continue” and nothing in its headers is a reason to refuse it.'],
    avoidWhen: ['The headers already show that the request will fail. Send the final error instead.', 'The client speaks HTTP/1.0, which has no interim answers.'],
    causes: ['The client library added “Expect: 100-continue” because the body is large.'],
    tips: {
      client: ['Your HTTP library normally handles 100 itself. If you see it as the final status, the library reads interim answers wrongly.', 'Do not wait forever for a 100. Send the body after a short time, because some servers and proxies never answer.'],
      server: ['Web servers and frameworks usually send 100 for you. Check the credentials and the size before you start to read the body, so that refused uploads end early.'],
    },
    example: {
      request: `PUT /videos/42 HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 27
Expect: 100-continue

{"title":"Harbor at night"}`,
      response: `HTTP/1.1 100 Continue

HTTP/1.1 204 No Content`,
      note: 'The client sends the body only after the 100 arrives. The 204 is the final answer.',
    },
    headers: [{ name: 'Expect', why: 'In the request, “100-continue” tells the server that the client waits before it sends the body.' }],
    cacheable: false,
    caching: 'No. It is only a signal on the way to the final answer.',
    retry: 'There is nothing to retry. Send the body and wait for the final answer.',
    confused: [],
  },
  {
    code: 101,
    name: 'Switching Protocols',
    kind: 'official',
    aka: [],
    words: ['websocket', 'upgrade connection', 'change protocol', 'websocket handshake'],
    source: { document: 'RFC 9110', section: '15.2.2', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.2.2' },
    short: 'The server agrees to change the protocol of this connection, for example to WebSocket.',
    explanation: [
      'The client asks for another protocol with the Upgrade header. With 101 the server says yes, and names the protocol. Right after the headers, both sides speak that protocol on the same connection.',
      'Today you meet it almost only when a WebSocket connection opens. There it means success.',
      'It belongs to HTTP/1.1. HTTP/2 does not have this code; WebSockets over HTTP/2 start in another way and answer 200.',
    ],
    useWhen: ['The client offered a protocol in Upgrade, and you will speak that protocol from now on.'],
    avoidWhen: ['The client did not ask for the protocol. You may only pick one from its list.', 'You insist on another protocol. That is 426.'],
    causes: ['A browser or an app opened a WebSocket connection.'],
    tips: {
      client: ['If you expected 101 but got 200, 400 or 426, look at the proxies between you and the server. They often remove the Upgrade and Connection headers.'],
      server: ['Behind a reverse proxy, configure it to pass on Upgrade and Connection. Most proxies do not do that on their own.'],
    },
    example: {
      request: `GET /chat HTTP/1.1
Host: chat.example.com
Connection: Upgrade
Upgrade: websocket
Sec-WebSocket-Version: 13
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==`,
      response: `HTTP/1.1 101 Switching Protocols
Connection: Upgrade
Upgrade: websocket
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`,
      note: 'After the empty line the connection carries WebSocket messages, not HTTP.',
    },
    headers: [
      { name: 'Upgrade', required: true, why: 'Required. It names the protocol that both sides use from now on.' },
      { name: 'Connection', required: true, why: 'It has the value “Upgrade”, so that proxies treat Upgrade as meant for this connection only.' },
    ],
    cacheable: false,
    caching: 'No. It is about one connection, not about a resource.',
    retry: 'Not needed, because it is a success. If the connection closes later, open a new one and wait longer after each failure.',
    confused: [],
  },
  {
    code: 102,
    name: 'Processing',
    kind: 'official',
    aka: [],
    words: ['still working', 'webdav', 'long request', 'keep waiting'],
    source: { document: 'RFC 2518', section: '10.1', url: 'https://www.rfc-editor.org/rfc/rfc2518.html#section-10.1' },
    short: 'The server has the whole request and is still working on it.',
    explanation: [
      'It was made for WebDAV, where copying a big folder can take minutes. An interim 102 tells the client that the work goes on, so that it does not give up. The final answer comes later.',
      'The code is still registered, but its origin dropped it: the current WebDAV standard, RFC 4918, removed 102 because it was hardly implemented. Many clients ignore it, and it does not stop every timeout.',
    ],
    useWhen: ['You run a WebDAV server for clients that are known to understand 102.'],
    avoidWhen: ['You build a new API with slow work. Answer 202 at once and give the client an address to ask for the state.'],
    causes: ['A WebDAV request, such as COPY of a large folder, takes a long time.'],
    tips: {
      client: ['Keep waiting: a final status follows. If your library shows 102 as the result, it reads interim answers wrongly.'],
      server: ['Do not rely on 102 to keep a connection open. Test it through every proxy on the way, or move the work to the background.'],
    },
    example: {
      request: `COPY /archive/2025/ HTTP/1.1
Host: files.example.com
Destination: https://files.example.com/backup/2025/
Depth: infinity`,
      response: `HTTP/1.1 102 Processing

HTTP/1.1 201 Created
Location: https://files.example.com/backup/2025/
Content-Length: 0`,
      note: 'The 102 can come several times before the final 201.',
    },
    headers: [],
    cacheable: false,
    caching: 'No. It only says that the final answer is not ready yet.',
    retry: 'Do not repeat the request. The first one is still running.',
    confused: [[100, '100 comes before the body and asks for it; 102 comes after the whole request and says that the work takes time.']],
  },
  {
    code: 103,
    name: 'Early Hints',
    kind: 'official',
    aka: [],
    words: ['preload', 'faster page load', 'link header', 'preconnect'],
    source: { document: 'RFC 8297', section: '2', url: 'https://www.rfc-editor.org/rfc/rfc8297.html#section-2' },
    short: 'Headers sent ahead of the final answer, so that the browser can start loading files early.',
    explanation: [
      'A server often needs time to build a page but already knows which styles and scripts the page needs. It sends them as Link headers in a 103, and the browser can load them while it waits.',
      'These headers are only hints. The final answer brings its own headers, and only those count.',
      'Some old HTTP/1.1 clients take the 103 for the final answer and then mix up everything that follows. That is why servers often send it only over HTTP/2 or later.',
    ],
    useWhen: ['You serve web pages that take a while to build and always need the same styles, scripts or fonts.'],
    avoidWhen: ['You build an API that answers with data. There is nothing to load ahead.', 'You cannot be sure that the client reads interim answers correctly.'],
    causes: ['A web server or a content delivery network sends hints before the page is ready.'],
    tips: {
      client: ['Ignore it safely if you do not need it. Always wait for the final status.'],
      server: ['Measure the effect. Hints for files that the page does not use waste the visitor’s bandwidth.', 'Repeat the Link headers in the final answer.'],
    },
    example: {
      request: `GET /shop HTTP/1.1
Host: www.example.com
Accept: text/html`,
      response: `HTTP/1.1 103 Early Hints
Link: </css/shop.css>; rel=preload; as=style
Link: </js/shop.js>; rel=preload; as=script

HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Length: 113
Link: </css/shop.css>; rel=preload; as=style
Link: </js/shop.js>; rel=preload; as=script

<!doctype html><title>Shop</title><link rel="stylesheet" href="/css/shop.css"><script src="/js/shop.js"></script>`,
    },
    headers: [{ name: 'Link', why: 'It lists the files to load early, with “rel=preload”, or the servers to connect to, with “rel=preconnect”.' }],
    cacheable: false,
    caching: 'No. Only the final answer can be cached.',
    retry: 'There is nothing to retry. The final answer follows.',
    confused: [
      [100, '100 answers a client that waits before it sends a body; 103 comes unasked and carries hints about the answer.'],
      [102, '102 only says that the work goes on; 103 carries headers that the client can already use.'],
    ],
  },
  {
    code: 104,
    name: 'Upload Resumption Supported',
    kind: 'temporary',
    aka: [],
    words: ['resume upload', 'resumable upload', 'interrupted upload', 'continue upload'],
    source: { document: 'draft-ietf-httpbis-resumable-upload-05', section: '4.1', url: 'https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-resumable-upload-05#section-4.1' },
    short: 'The server can continue this upload later if the connection breaks.',
    explanation: [
      'During an upload, the server sends 104 with a Location. If the connection breaks, the client asks that address how much has arrived, and sends only the rest.',
      'The code is registered for a limited time, because its standard is still being written. The registration was extended in December 2026 and ends on 13 November 2027, unless the standard is finished or it is extended again.',
      'Details still change between drafts. The registry points to draft 05, while draft 16 was the newest in December 2026.',
    ],
    useWhen: ['You test resumable uploads, and both sides follow the same draft.'],
    avoidWhen: ['You need something stable today. Offer your own way to upload in parts, and describe it.'],
    causes: ['The client offered a resumable upload, for example with the Upload-Complete header.'],
    tips: {
      client: ['Store the address from Location as soon as the 104 arrives. Without it you cannot continue the upload.'],
      server: ['Say in your documentation which draft you follow. Not every proxy passes on interim answers, so support clients that never see the 104.'],
    },
    example: {
      request: `POST /files HTTP/1.1
Host: uploads.example.com
Upload-Complete: ?1
Content-Type: text/csv
Content-Length: 22

id,name
1,Lamp
2,Chair`,
      response: `HTTP/1.1 104 Upload Resumption Supported
Location: https://uploads.example.com/resume/7f3a

HTTP/1.1 201 Created
Location: https://uploads.example.com/files/981
Content-Length: 0`,
      note: 'If the connection broke after the 104, the client would continue at /resume/7f3a.',
    },
    headers: [
      { name: 'Location', why: 'The address at which the client can continue the upload.' },
      { name: 'Upload-Offset', why: 'It tells how many bytes the server already has.' },
    ],
    cacheable: false,
    caching: 'No. It is about one running upload.',
    retry: 'Do not start again after a break. Ask the address from Location how much has arrived, and send the rest.',
    confused: [[100, '100 tells the client to start sending the body; 104 tells it that a broken upload can be continued.']],
  },
];
