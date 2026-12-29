'use strict';

// Codes for redirection. codes.js describes the fields.
const Codes3xx = [
  {
    code: 300,
    name: 'Multiple Choices',
    kind: 'official',
    aka: ['Multiple Options'],
    words: ['several versions', 'choose a format', 'pick one'],
    source: { document: 'RFC 9110', section: '15.4.1', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.1' },
    short: 'There are several versions of this, and the client should pick one.',
    explanation: [
      'The server has more than one form of the same thing, for example as PDF and as HTML, each with its own address. It lists them and leaves the choice to the client.',
      'There is no standard format for the list, so programs cannot choose on their own. That is why the code is rare. Most servers pick a version themselves, from the Accept headers.',
    ],
    useWhen: ['People should choose between versions, and you can show them a list of links.'],
    avoidWhen: ['You can choose from the Accept headers. Send the fitting version with 200.', 'There is only one new address. Use 301, 302, 307 or 308.'],
    causes: ['A web server found several files with a similar name.', 'A service offers one document in several formats or languages.'],
    tips: {
      client: ['Read the list in the body, and ask for the address that you want.', 'Send a precise Accept or Accept-Language header, so that the server can choose.'],
      server: ['If you prefer one version, put its address into Location. Many clients then go there on their own.'],
    },
    example: {
      request: `GET /manual HTTP/1.1
Host: docs.example.com`,
      response: `HTTP/1.1 300 Multiple Choices
Location: https://docs.example.com/manual.html
Content-Type: application/json
Content-Length: 150

{"choices":[{"type":"text/html","url":"https://docs.example.com/manual.html"},{"type":"application/pdf","url":"https://docs.example.com/manual.pdf"}]}`,
    },
    headers: [{ name: 'Location', why: 'Optional. It names the version that the server prefers.' }],
    cacheable: true,
    caching: 'Yes, for GET and HEAD. A cache may choose the time itself if there are no explicit headers.',
    retry: 'Do not repeat the same request. Ask for one of the listed addresses.',
    confused: [],
  },
  {
    code: 301,
    name: 'Moved Permanently',
    kind: 'official',
    common: true,
    aka: [],
    words: ['page moved', 'redirect', 'permanent redirect', 'new address', 'http to https', 'url changed', 'domain moved'],
    source: { document: 'RFC 9110', section: '15.4.2', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.2' },
    short: 'This address has moved for good. Use the new one from now on.',
    explanation: [
      'The Location header has the new address. Clients should go there, and also replace the old address wherever they stored it. Search engines do the same.',
      'After a 301, clients may turn a POST into a GET, and browsers do so. The body is lost on the way. If the method must stay, use 308.',
      'Browsers remember a 301, sometimes for a long time. If you send a wrong one, visitors may keep going to the wrong place even after you fix the server.',
    ],
    useWhen: ['A web page has a new address for good.', 'Visitors should move from http to https, or from one domain to another.'],
    avoidWhen: ['The move is only for some time. Use 302 or 307.', 'API clients send POST or PUT to the old address. Use 308, which keeps the method.'],
    causes: ['A site moved to HTTPS or to another domain.', 'The address lacks a slash at the end, or has one too many.', 'The structure of a site or an API changed.'],
    tips: {
      client: ['Change the address in your code or settings to the one from Location.', 'If a POST arrives as a GET without a body, a 301 or 302 on the way is the likely reason. Call the final address directly.', 'Some clients do not follow redirects unless you tell them. With curl it is the option -L.'],
      server: ['Start with a short Cache-Control time, and make it longer when you know that the redirect is right.', 'Point straight to the final address. Chains of redirects cost time, and a loop stops the visitor completely.'],
    },
    example: {
      request: `GET /old-pricing HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 301 Moved Permanently
Location: https://www.example.com/pricing
Cache-Control: max-age=3600
Content-Type: text/html; charset=utf-8
Content-Length: 82

<p>This page is now at <a href="https://www.example.com/pricing">/pricing</a>.</p>`,
    },
    headers: [
      { name: 'Location', why: 'The new address. Without it, clients do not know where to go.' },
      { name: 'Cache-Control', why: 'It limits how long clients remember the redirect.' },
    ],
    cacheable: true,
    caching: 'Yes, even without explicit headers. Set Cache-Control, so that you can correct a mistake.',
    retry: 'Do not repeat the old address. Go to the one from Location.',
    confused: [[300, '300 offers several addresses to choose from; 301 names the one new address.']],
  },
  {
    code: 302,
    name: 'Found',
    kind: 'official',
    common: true,
    aka: ['Moved Temporarily'],
    words: ['redirect', 'temporary redirect', 'redirect to login', 'sent to another page'],
    source: { document: 'RFC 9110', section: '15.4.3', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.3' },
    short: 'For now, the content is at another address. Keep using the old one.',
    explanation: [
      'The client goes to the address in Location this time, but asks the old address again next time. The code is the default redirect in many web frameworks.',
      'As with 301, browsers turn a POST into a GET when they follow it. The first standards meant something else, but browsers did it this way, and the standard now allows it.',
      'Two newer codes say exactly what should happen: 303 always leads to a GET, and 307 always keeps the method. For new code they are clearer.',
    ],
    useWhen: ['A web page is at another address for a short time.', 'Visitors who are not signed in should first see the login page.'],
    avoidWhen: ['The move is for good. Use 301 or 308.', 'The method and the body must survive. Use 307.', 'An API client is not signed in. It needs a 401, not a login page.'],
    causes: ['A website sends visitors to its login page.', 'A shop sends visitors to the page of their country.', 'A framework uses 302 for every redirect.'],
    tips: {
      client: ['If you get a login page with 200 instead of your data, look for a 302 before it. Your session or token is probably missing.', 'Keep the old address in your settings. The target can change at any time.'],
      server: ['Do not take the target from the address without checking it. Otherwise strangers can use your site to send people elsewhere.', 'If two rules send visitors back and forth, the browser stops with “too many redirects”. Check the rules for HTTPS and login first.'],
    },
    example: {
      request: `GET /account HTTP/1.1
Host: www.example.com
Accept: text/html`,
      response: `HTTP/1.1 302 Found
Location: https://www.example.com/login?next=%2Faccount
Cache-Control: no-store
Content-Type: text/html; charset=utf-8
Content-Length: 82

<p>Please <a href="https://www.example.com/login?next=%2Faccount">sign in</a>.</p>`,
    },
    headers: [
      { name: 'Location', why: 'The address to go to this time.' },
      { name: 'Cache-Control', why: 'A redirect that depends on the visitor should have “no-store”, so that nobody else gets it.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers. With Cache-Control or Expires it can be stored.',
    retry: 'Go to the address from Location. Next time, start with the old address again.',
    confused: [[301, '301 is a move for good, and clients remember it; 302 holds only for this request.']],
  },
  {
    code: 303,
    name: 'See Other',
    kind: 'official',
    common: true,
    aka: [],
    words: ['redirect after post', 'post redirect get', 'form submitted', 'double submit'],
    source: { document: 'RFC 9110', section: '15.4.4', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.4' },
    short: 'The answer to your request is at another address. Fetch it with GET.',
    explanation: [
      'After a form is sent with POST, the server can answer 303 and point to a result page. The browser loads that page with GET. If the visitor then reloads, only the page loads again, and the form is not sent twice.',
      'The new address is not a new home for the old one. It is another thing that shows the result or describes what you asked for.',
      'Many frameworks use 302 for this, and it works because browsers also switch to GET there. 303 is the code that really means it.',
    ],
    useWhen: ['A POST worked, and the browser should show a result page.', 'A background job is done, and its result has its own address.'],
    avoidWhen: ['The client should send the same POST to another server. Use 307 or 308.', 'You created something and the client is a program. A 201 with Location is more direct.'],
    causes: ['A visitor sent a form.', 'A payment page sends the visitor back to the shop.', 'A client asked for the state of a job that is now finished.'],
    tips: {
      client: ['Follow Location with GET, whatever method you used first. Do not send the body again.', 'If your library repeats the POST instead, look for a setting for redirects, or load the address yourself.'],
      server: ['Send it only after the work is done, or the result page may show old data.', 'Point to a page that can be loaded again without doing anything.'],
    },
    example: {
      request: `POST /contact HTTP/1.1
Host: www.example.com
Content-Type: application/x-www-form-urlencoded
Content-Length: 53

topic=opening+hours&message=Are+you+open+on+Sunday%3F`,
      response: `HTTP/1.1 303 See Other
Location: https://www.example.com/contact/thanks
Content-Length: 0`,
      note: 'The browser now loads /contact/thanks with GET.',
    },
    headers: [
      { name: 'Location', why: 'The address of the result. The client loads it with GET.' },
      { name: 'Cache-Control', why: 'Only with explicit rules may a cache keep the redirect itself. The result page has its own rules.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers. The page that it leads to can be cached as usual.',
    retry: 'Do not repeat the first request, because it already worked. Load the address from Location.',
    confused: [
      [302, 'Browsers treat both the same after a POST, but 302 only allows the change to GET, and 303 demands it.'],
      [201, '201 tells a program what was created; 303 sends a browser on to a page that shows the result.'],
    ],
  },
  {
    code: 304,
    name: 'Not Modified',
    kind: 'official',
    common: true,
    aka: [],
    words: ['cache', 'cached', 'nothing changed', 'use your copy', 'etag', 'unchanged'],
    source: { document: 'RFC 9110', section: '15.4.5', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.5' },
    short: 'Nothing has changed. Use the copy that you already have.',
    explanation: [
      'The client has a stored copy and asks whether it is still good. It sends back the ETag in If-None-Match, or the date in If-Modified-Since. If nothing changed, the server answers 304 without a body.',
      'It is not an error and not a real redirect. It saves time and bandwidth, because the content does not travel again.',
      'Browsers do all of this on their own. Your script usually sees a normal 200, while the network view shows the 304.',
    ],
    useWhen: ['The request is a GET or HEAD, has If-None-Match or If-Modified-Since, and the client’s version is still the current one.'],
    avoidWhen: ['The request has no condition. A client without a copy could do nothing with a 304.', 'The method changes data. If its condition fails, the answer is 412.'],
    causes: ['The browser loaded a page again that it had stored.', 'A client checks an API for changes from time to time.', 'A content delivery network asks the server whether its copy is still good.'],
    tips: {
      client: ['Keep the body together with its ETag. A 304 without a stored copy is useless.', 'If you see old data although it changed, load it once without the condition. Then check how the server makes its ETag.'],
      server: ['Change the ETag whenever the content changes. If it depends on the machine, clients behind a load balancer never get a 304.', 'Send no body, and repeat ETag, Cache-Control and Vary as in the 200.'],
    },
    example: {
      request: `GET /v1/products/42 HTTP/1.1
Host: api.example.com
If-None-Match: "p42-v7"`,
      response: `HTTP/1.1 304 Not Modified
ETag: "p42-v7"
Cache-Control: max-age=60
Date: Mon, 14 Dec 2026 09:30:00 GMT`,
    },
    headers: [
      { name: 'ETag', why: 'It names the version that is still current. It must be there if the 200 would have had it.' },
      { name: 'If-None-Match', why: 'In the request, it carries the ETag of the stored copy. It wins over If-Modified-Since.' },
      { name: 'If-Modified-Since', why: 'In the request, it carries the date of the stored copy. It is less exact, because it counts in whole seconds.' },
      { name: 'Cache-Control', why: 'It says how long the stored copy is good from now on.' },
    ],
    cacheable: false,
    caching: 'No, the 304 itself is not stored. It renews the copy that the client already has.',
    retry: 'Not needed. Use the stored copy.',
    confused: [[200, '200 sends the content; 304 says that the content you have is still right.']],
  },
  {
    code: 305,
    name: 'Use Proxy',
    kind: 'deprecated',
    aka: [],
    words: ['proxy required', 'old redirect'],
    source: { document: 'RFC 9110', section: '15.4.6', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.6' },
    short: 'Out of use. It once told the client to repeat the request through a proxy.',
    explanation: [
      'In the HTTP/1.1 of 1999, a server could answer 305 to say “ask again, but through this proxy”. The address of the proxy was in Location.',
      'That was dangerous, because a server could lead clients through a proxy of its choice, and that proxy could read along. The code has been deprecated since 2014. Do not expect today’s clients to follow it.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is out of use, because it let any server lead clients through a proxy of its choice.', instead: 'Set up the proxy in the client or in the network.' },
    causes: ['A very old server still sends it.', 'Somebody uses the number by mistake.'],
    tips: {
      client: ['Do not follow it on your own. Ask the operator of the server what is meant.'],
      server: ['Remove it. If a client must use a proxy, tell its administrator.'],
    },
    example: {
      request: `GET /report HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 305 Use Proxy
Location: http://proxy.example.net:8080/
Content-Length: 0`,
      note: 'Only to show the old meaning. Do not send this.',
    },
    headers: [{ name: 'Location', why: 'In the old standard, it had the address of the proxy.' }],
    cacheable: false,
    caching: 'No.',
    retry: 'No. Do not send the request to a proxy that a stranger names.',
    confused: [],
  },
  {
    code: 306,
    name: '(Unused)',
    kind: 'unused',
    aka: ['Switch Proxy'],
    words: ['reserved', 'unused code', 'proxy'],
    source: { document: 'RFC 9110', section: '15.4.7', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.7' },
    short: 'Not used any more. The number is reserved.',
    explanation: [
      'A draft from the 1990s proposed it as “Switch Proxy”: a proxy could tell its clients to use another proxy. The idea did not last, and the HTTP/1.1 of 1999 already lists the number as unused.',
      'The number stays reserved, so that old and new meanings never mix. No current software should send it.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'The number has no meaning today.', instead: 'Use a redirect that exists: 301, 302, 303, 307 or 308.' },
    causes: ['A mistake in a server or a test.'],
    tips: {
      client: ['Treat it like 300, as with every unknown 3xx code, and tell the operator of the server.'],
      server: ['Find the part of your system that sends it, and correct it there.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 306 Switch Proxy
Content-Length: 0`,
      note: 'Only to show how it looked. Do not send this.',
    },
    headers: [],
    cacheable: false,
    caching: 'No.',
    retry: 'No. The same request will bring the same answer.',
    confused: [[305, 'Both are out of use: 305 came from a server and named a proxy, 306 came from a proxy and named another one.']],
  },
  {
    code: 307,
    name: 'Temporary Redirect',
    kind: 'official',
    common: true,
    aka: [],
    words: ['redirect keep method', 'redirect post', 'temporarily moved', 'hsts'],
    source: { document: 'RFC 9110', section: '15.4.8', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.8' },
    short: 'For now, send the same request, with the same method, to another address.',
    explanation: [
      'It works like 302, with one firm rule: the client must not change the method. A POST stays a POST, and its body is sent again to the new address.',
      'Next time, the client starts at the old address again.',
      'Browsers also show a 307 that no server has sent. If they know that a site wants only HTTPS (HSTS), they change http to https themselves and display it as an “internal redirect”.',
    ],
    useWhen: ['An API must send clients to another server for a while, and their POST or PUT must arrive unchanged.', 'You move uploads to a storage address that is made for each request.'],
    avoidWhen: ['After a form, the browser should show a page. Use 303, or it sends the form again.', 'The move is for good. Use 308.'],
    causes: ['A service sends requests to another region or server.', 'The browser changed http to https itself.', 'A framework corrects a missing slash at the end of the address.'],
    tips: {
      client: ['Your client must be able to send the body a second time. A stream that was already read cannot be repeated.', 'Many libraries drop the Authorization header when the redirect leads to another host. Add it again only if you trust that host.'],
      server: ['Check that the target accepts the same method. Otherwise clients get a 405 there.', 'Do not expect credentials to arrive at another host. Use a signed address instead.'],
    },
    example: {
      request: `POST /v1/uploads HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 20

{"name":"photo.jpg"}`,
      response: `HTTP/1.1 307 Temporary Redirect
Location: https://eu.api.example.com/v1/uploads
Content-Length: 0`,
      note: 'The client sends the same POST with the same body to eu.api.example.com.',
    },
    headers: [
      { name: 'Location', why: 'The address for this one request.' },
      { name: 'Authorization', why: 'In the request. Many clients remove it when the redirect leads to another host.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Send the same request to the address from Location. Next time, start with the old address.',
    confused: [
      [302, 'Both are temporary, but 302 lets clients turn a POST into a GET, and 307 forbids it.'],
      [303, '303 wants a GET for the result; 307 wants the same request again at another place.'],
    ],
  },
  {
    code: 308,
    name: 'Permanent Redirect',
    kind: 'official',
    common: true,
    aka: [],
    words: ['redirect keep method', 'moved for good', 'permanent redirect post', 'resume incomplete'],
    source: { document: 'RFC 9110', section: '15.4.9', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.9' },
    short: 'Moved for good. Send the same request, with the same method, to the new address.',
    explanation: [
      'It is the strict brother of 301. The address has changed for good, and a POST must stay a POST when the client follows.',
      'It is younger than the other redirects: it became part of the standard only in the 2010s. Very old clients do not know it and stop there, but all current browsers follow it.',
      'Some Google upload services use 308 with another meaning, “Resume Incomplete”: the server has only a part of the file, and the client should send the rest. There the answer has no Location.',
    ],
    useWhen: ['An API moved to a new address for good, and clients send POST, PUT or DELETE.', 'All requests should move from http to https, not only those for pages.'],
    avoidWhen: ['The move is temporary. Use 307.', 'You must support very old clients. Then 301 is safer for simple pages.'],
    causes: ['An API got a new domain or a new version in its path.', 'A server sends all http requests to https.', 'A framework corrects a slash at the end of the address.'],
    tips: {
      client: ['Change the stored address to the one from Location.', 'If your library does not follow a 308, update it or handle the code yourself.'],
      server: ['Test with the oldest client that you support.', 'Set Cache-Control while you test. Browsers remember this redirect like a 301.'],
    },
    example: {
      request: `POST /orders HTTP/1.1
Host: old-api.example.com
Content-Type: application/json
Content-Length: 30

{"product_id":42,"quantity":1}`,
      response: `HTTP/1.1 308 Permanent Redirect
Location: https://api.example.com/v2/orders
Cache-Control: max-age=86400
Content-Length: 0`,
    },
    headers: [
      { name: 'Location', why: 'The new address, for this and all later requests.' },
      { name: 'Cache-Control', why: 'It limits how long clients remember the redirect.' },
    ],
    cacheable: true,
    caching: 'Yes, even without explicit headers. Set Cache-Control, so that you can correct a mistake.',
    retry: 'Send the same request to the address from Location, and use only that address from now on.',
    confused: [
      [301, 'Both are for good, but 301 lets clients turn a POST into a GET, and 308 forbids it.'],
      [307, 'Both keep the method: 307 holds for now, 308 holds for good.'],
    ],
  },
];
