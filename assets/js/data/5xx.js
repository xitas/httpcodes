'use strict';

// Codes for errors of the server. codes.js describes the fields.
const Codes5xx = [
  {
    code: 500,
    name: 'Internal Server Error',
    kind: 'official',
    common: true,
    aka: [],
    words: ['server error', 'crash', 'exception', 'unhandled error', 'something went wrong', 'bug on the server'],
    source: { document: 'RFC 9110', section: '15.6.1', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.1' },
    short: 'Something went wrong on the server, and it has no better code for it.',
    explanation: [
      'The server met a problem that it did not expect. Most often its code threw an error that nobody caught. The request may have been perfectly fine.',
      'The code says nothing about the cause, and it should not say it to strangers. The details are in the log of the server. For the client, an ID in the answer is enough to ask for help.',
      'If an unusual input makes the server fail, that is still a 500, and a bug: the server should have checked the input and answered 400 or 422.',
    ],
    useWhen: ['Your code failed in a way that you did not plan for.', 'No other 5xx code describes the problem better.'],
    avoidWhen: ['The client made a mistake. Use a 4xx code.', 'You are overloaded or under maintenance. Use 503.', 'A server behind you gave a bad answer or none. In a gateway, use 502 or 504.'],
    causes: ['An error in the code that nobody caught.', 'The database cannot be reached, or a query fails.', 'A setting or a secret is missing after a release.', 'The disk is full, or the memory is used up.', 'A file for the settings of the web server has a mistake.'],
    tips: {
      client: ['Try once more after a pause. If it fails again, it is not your fault, but look at what is special about your request.', 'Send the time and the ID of the request to the operator of the API.', 'After a POST, check whether the action was done before you repeat it.'],
      server: ['Look into the log for the time or the ID of the request. Start with the last release or change of settings.', 'Catch errors in one place, log all details there, and show clients only a general text and an ID.', 'On IIS, 500.19 means that a file with settings is wrong.'],
    },
    example: {
      request: `GET /v1/reports/2026 HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 500 Internal Server Error
X-Request-Id: req-81c2
Content-Type: application/json
Content-Length: 96

{"error":"internal_error","message":"Something went wrong on our side.","request_id":"req-81c2"}`,
    },
    headers: [
      { name: 'X-Request-Id', why: 'Not a standard, but a common habit. With this ID, the operator finds the entry in the log.' },
      { name: 'Content-Type', why: 'Clients expect the usual error format here too. Many servers send an HTML page by mistake.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Maybe. GET, PUT and DELETE can be repeated a few times, with growing pauses. Repeat a POST only if doing it twice does no harm.',
    confused: [[400, '400 blames the request; 500 blames the server.']],
  },
  {
    code: 501,
    name: 'Not Implemented',
    kind: 'official',
    aka: [],
    words: ['not supported', 'unknown method', 'feature missing', 'not built yet'],
    source: { document: 'RFC 9110', section: '15.6.2', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.2' },
    short: 'The server does not have the function that this request needs.',
    explanation: [
      'The classic case is a method that the server does not know at all, such as PATCH on a very simple server. It cannot do it for any address.',
      'During development, some teams use it for endpoints that are planned but not built yet. That is understandable for everybody, but such an answer should not reach real users.',
    ],
    useWhen: ['Your server does not know the method at all.', 'The request needs a feature of HTTP that you do not support, such as an unknown Transfer-Encoding.'],
    avoidWhen: ['The method works at other addresses. Use 405 here.', 'The feature is only switched off for now. Use 503.'],
    causes: ['A simple web server for files got a POST or PATCH.', 'A proxy does not know a new method such as QUERY.', 'An API has placeholders for functions that come later.'],
    tips: {
      client: ['Check the method for a typo, and look for another way in the documentation.'],
      server: ['Find out which part of your system answers. It is often a proxy that does not know the method.'],
    },
    example: {
      request: `PATCH /notes/3 HTTP/1.1
Host: www.example.com
Content-Type: application/json
Content-Length: 19

{"text":"Buy milk"}`,
      response: `HTTP/1.1 501 Not Implemented
Content-Type: application/json
Content-Length: 83

{"error":"not_implemented","message":"This server does not know the method PATCH."}`,
    },
    headers: [],
    cacheable: true,
    caching: 'Yes by the standard. In practice it matters little, because most caches only store answers to GET and HEAD.',
    retry: 'No. The server must first get the function.',
    confused: [
      [405, '405 means that the server knows the method but not for this address; 501 means that it can’t do it anywhere.'],
      [500, '500 is a failure by accident; 501 is a function that does not exist.'],
    ],
  },
  {
    code: 502,
    name: 'Bad Gateway',
    kind: 'official',
    common: true,
    aka: [],
    words: ['upstream error', 'invalid response from upstream', 'proxy error', 'backend crashed', 'app not running'],
    source: { document: 'RFC 9110', section: '15.6.3', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.3' },
    short: 'A server in the middle got no usable answer from the server behind it.',
    explanation: [
      'Between you and the application there is usually a proxy or load balancer. It is running, and it tells you that the application behind it answered with nonsense or closed the connection.',
      'So look behind the proxy: the application has crashed, is just starting, or listens on another port. The page with the 502 comes from the proxy, not from the application.',
      'The line between 502, 503 and 504 is not sharp in practice. If the application refuses the connection, nginx answers 502, while other products send 503.',
    ],
    useWhen: ['You are a gateway or proxy, and the server behind you sent something that is not valid HTTP.', 'The server behind you closed the connection or refused it.'],
    avoidWhen: ['The server behind you is only too slow. Use 504.', 'You are the application itself, and your own code failed. Use 500.'],
    causes: ['The application crashed or was restarted.', 'The proxy uses the wrong port or the wrong host name.', 'The proxy speaks HTTP and the application HTTPS, or the other way around.', 'The headers of the answer are too large for the proxy.', 'The application closes idle connections earlier than the proxy.'],
    tips: {
      client: ['Wait a moment and try again. During a release it often lasts only seconds.', 'If it stays, tell the operator. You cannot solve it from outside.'],
      server: ['Read the error log of the proxy. It says why the answer was not usable.', 'Call the application directly, from the machine with the proxy. If that fails too, the application is the problem.', 'Let the application keep idle connections open longer than the proxy does.'],
    },
    example: {
      request: `GET /v1/products HTTP/1.1
Host: api.example.com
Accept: application/json`,
      response: `HTTP/1.1 502 Bad Gateway
Content-Type: application/json
Content-Length: 99

{"error":"bad_gateway","message":"The service did not send a valid answer. Please try again soon."}`,
    },
    headers: [
      { name: 'Via', why: 'It can show through which proxies the answer came.' },
      { name: 'Server', why: 'It often gives away which product sent the error page, and so where to look.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a short pause, for GET, PUT and DELETE. The application may have acted on a POST already, so check first.',
    confused: [[500, '500 comes from the application that failed; 502 comes from the server in front of it, which got no usable answer.']],
  },
  {
    code: 503,
    name: 'Service Unavailable',
    kind: 'official',
    common: true,
    aka: ['Service Temporarily Unavailable'],
    words: ['server down', 'maintenance', 'overloaded', 'overload', 'server busy', 'try again later', 'site is down', 'temporarily offline'],
    source: { document: 'RFC 9110', section: '15.6.4', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.4' },
    short: 'The server can’t answer now. It is overloaded or under maintenance.',
    explanation: [
      'The important word is “now”. The server expects to be back, and Retry-After can say when. The request itself is fine.',
      'Load balancers send it too, when no healthy server is left behind them. The application may be running, but it fails the health check.',
      'Search engines understand a 503 as a short break. A maintenance page with 200 is worse, because its text may be taken for the content of the site.',
    ],
    useWhen: ['You are doing maintenance.', 'You have more requests than you can handle, whoever sends them.', 'Something that you cannot work without, such as the database, is down for a moment.'],
    avoidWhen: ['One client sends too much, and the others are fine. Use 429.', 'Your code has a bug that does not go away by waiting. Use 500.'],
    causes: ['Too many visitors at the same time.', 'The maintenance mode is switched on.', 'All servers behind the load balancer fail the health check.', 'The application is still starting after a release.', 'A web server limits requests and uses 503 for it.'],
    tips: {
      client: ['Follow Retry-After. If it is missing, wait longer after each failure.', 'Look at the status page of the service.', 'Do not let all your processes try again at the same moment.'],
      server: ['Check the health check first: its path, its port and its time limit.', 'Send Retry-After during planned maintenance.', 'Refuse a part of the requests early with 503, instead of getting slow for everybody.'],
    },
    example: {
      request: `GET /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 503 Service Unavailable
Retry-After: 600
Cache-Control: no-store
Content-Type: application/json
Content-Length: 96

{"error":"maintenance","message":"We are updating the service. Please try again in 10 minutes."}`,
    },
    headers: [
      { name: 'Retry-After', why: 'It says when the service will probably be back, in seconds or as a date.' },
      { name: 'Cache-Control', why: 'With “no-store”, the error does not stay in a cache after the service is back.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after Retry-After or with growing pauses. For POST, use an idempotency key if there is one.',
    confused: [
      [429, '429 is about you, who sent too much; 503 is about the server, which can’t serve anybody well right now.'],
      [500, '500 is a failure that nobody expected; 503 is a state that should pass by itself.'],
      [502, '502 means that a server behind the proxy gave a bad answer; 503 means that no server is ready to take the request.'],
    ],
  },
  {
    code: 504,
    name: 'Gateway Timeout',
    kind: 'official',
    common: true,
    aka: ['Gateway Time-out'],
    words: ['upstream timeout', 'timed out', 'backend too slow', 'took too long', 'proxy timeout'],
    source: { document: 'RFC 9110', section: '15.6.5', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.5' },
    short: 'A server in the middle waited too long for the server behind it.',
    explanation: [
      'The proxy or load balancer passed your request on, but no answer came within its time limit. It gives up and tells you. nginx, for example, waits 60 seconds unless it is set up otherwise.',
      'The application often goes on with the work, because nobody tells it to stop. So the order may have been made, although you see an error.',
      'A longer time limit rarely solves the problem. Find out what is slow, or do the work in the background and answer 202.',
    ],
    useWhen: ['You are a gateway or proxy, and the server behind you does not answer in time.'],
    avoidWhen: ['The client was too slow with its request. Use 408.', 'You did get an answer, but a broken one. Use 502.'],
    causes: ['A slow query in the database.', 'The application waits for another service.', 'The application has no free process or connection.', 'A firewall drops packets between the proxy and the application without a word.', 'A large report is made while the client waits.'],
    tips: {
      client: ['Ask for less at once, for example a shorter period or fewer records.', 'After a POST, check whether the action was done before you send it again.'],
      server: ['Measure what takes the time. Compare the log of the application with that of the proxy.', 'Set the time limits from the inside out: the database shortest, then the application, then the proxy.', 'Move long work to the background, and answer 202.'],
    },
    example: {
      request: `GET /v1/statistics?from=2016-01-01&to=2026-12-31 HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 504 Gateway Timeout
Content-Type: application/json
Content-Length: 107

{"error":"gateway_timeout","message":"The service did not answer within 60 seconds. Try a shorter period."}`,
    },
    headers: [
      { name: 'Via', why: 'It can show through which proxies the answer came, and so which of them gave up.' },
      { name: 'Server', why: 'It often gives away which product sent the error page.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes for GET, after a pause, but the same slow request may fail again. Check first before you repeat a POST.',
    confused: [
      [408, '408 means that the client was too slow to send its request; 504 means that a server behind the proxy was too slow to answer.'],
      [502, '502 means that a bad answer came from behind the proxy; 504 means that none came in time.'],
      [503, '503 says “not now”, usually at once; 504 comes after a long wait for another server.'],
      [460, '460 means that the client lost patience; 504 means that the load balancer or proxy did.'],
      [499, '499 means that the client lost patience; 504 means that the proxy did.'],
    ],
  },
  {
    code: 505,
    name: 'HTTP Version Not Supported',
    kind: 'official',
    aka: [],
    words: ['http version', 'http/2 not supported', 'wrong protocol version'],
    source: { document: 'RFC 9110', section: '15.6.6', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.6' },
    short: 'The server does not support the HTTP version of the request.',
    explanation: [
      'It is about the first number of the version, such as 2 in HTTP/2. The server does not speak that version, or does not want to.',
      'It is rare, because client and server normally agree on the version when they connect. A surprising cause is a space in the address: the server takes what follows it for the version.',
    ],
    useWhen: ['The version in the request is one that you do not support.'],
    avoidWhen: ['You want the client to change to another protocol, and it can. Use 426.'],
    causes: ['The address contains a space that was not encoded as %20.', 'A program sends a wrong first line, often because it builds the request by hand.', 'A load balancer expects HTTP/1.1 and gets HTTP/2.'],
    tips: {
      client: ['Encode the address correctly.', 'Tell your client to use HTTP/1.1, as a test.'],
      server: ['Say in the body which versions work.', 'Check that the proxy and the application use the same version.'],
    },
    example: {
      request: `GET /v1/products HTTP/3.0
Host: api.example.com`,
      response: `HTTP/1.1 505 HTTP Version Not Supported
Content-Type: application/json
Content-Length: 67

{"error":"http_version","message":"Please use HTTP/1.1 or HTTP/2."}`,
      note: 'Made by hand. A real HTTP/3 request does not have this text form.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with another version of HTTP.',
    confused: [
      [426, '426 invites the client to change to a protocol that it names; 505 only says that this version does not work.'],
      [464, '464 is used by AWS when a protocol does not fit the servers behind its load balancer; 505 is the official code for an HTTP version that a server does not support.'],
    ],
  },
  {
    code: 506,
    name: 'Variant Also Negotiates',
    kind: 'official',
    aka: [],
    words: ['content negotiation loop', 'negotiation error', 'configuration error'],
    source: { document: 'RFC 2295', section: '8.1', url: 'https://www.rfc-editor.org/rfc/rfc2295.html#section-8.1' },
    short: 'A mistake in the server’s settings: choosing a version leads to another choice.',
    explanation: [
      'With “transparent content negotiation”, a server offers one thing in several versions and chooses the best one. If the chosen version is itself a list of versions, the server would go on choosing. It stops with 506.',
      'This kind of negotiation was an experiment from 1998 and is hardly used. If you see the code, look at the settings of the web server.',
    ],
    useWhen: ['Your server uses this kind of negotiation and finds such a mistake.'],
    avoidWhen: ['You have any other problem with settings. Use 500.'],
    causes: ['A file with a list of versions points to another such list, or to itself.'],
    tips: {
      client: ['You cannot solve it. Tell the operator, or ask directly for the address of one version.'],
      server: ['Let every entry in the list point to a real file.'],
    },
    example: {
      request: `GET /manual HTTP/1.1
Host: docs.example.com
Negotiate: trans
Accept-Language: en`,
      response: `HTTP/1.1 506 Variant Also Negotiates
Content-Type: text/plain
Content-Length: 59

The settings for /manual point to another list of versions.`,
    },
    headers: [{ name: 'Negotiate', why: 'In the request, it says that the client knows this kind of negotiation.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'No. Somebody has to correct the settings first.',
    confused: [[500, '500 is the general code for a failure; 506 names one special mistake in the settings.']],
  },
  {
    code: 507,
    name: 'Insufficient Storage',
    kind: 'official',
    aka: [],
    words: ['disk full', 'no space left', 'storage full', 'quota full', 'out of space'],
    source: { document: 'RFC 4918', section: '11.5', url: 'https://www.rfc-editor.org/rfc/rfc4918.html#section-11.5' },
    short: 'The server has no space left to store what it needs for this request.',
    explanation: [
      'It comes from WebDAV, where people store files on a server. If there is not enough space, for the whole server or for this user, the answer is 507. The standard sees it as a problem that will pass.',
      'Some products use it for other limits. The AWS load balancer, for example, sends it when the address of a redirect is too long.',
    ],
    useWhen: ['There is no space left to store the data of the request.'],
    avoidWhen: ['A single file is larger than allowed. Use 413.', 'You do not want to tell strangers about the state of your disks. Use 500 or 503.'],
    causes: ['The disk is full.', 'The user has used up the space of the account.'],
    tips: {
      client: ['Delete files that you no longer need, or ask for more space.'],
      server: ['Free some space. Old logs and temporary files are the usual reason.', 'Set an alarm before the disk is full.'],
    },
    example: {
      request: `PUT /backup/photos.txt HTTP/1.1
Host: files.example.com
Content-Type: text/plain
Content-Length: 19

List of 4210 photos`,
      response: `HTTP/1.1 507 Insufficient Storage
Content-Type: application/json
Content-Length: 71

{"error":"storage_full","message":"Your account has used 10 of 10 GB."}`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not on your own. If a person started the request, the standard says to wait until that person tries again.',
    confused: [[413, '413 says that this body is too large by itself; 507 says that there is no room for it now.']],
  },
  {
    code: 508,
    name: 'Loop Detected',
    kind: 'official',
    aka: [],
    words: ['infinite loop', 'endless loop', 'webdav loop', 'resource limit reached'],
    source: { document: 'RFC 5842', section: '7.2', url: 'https://www.rfc-editor.org/rfc/rfc5842.html#section-7.2' },
    short: 'The server stopped, because the request would have gone around in circles forever.',
    explanation: [
      'In WebDAV, a folder can appear inside itself through a second path. If a client asks for the whole tree, the server would never finish. It stops the whole request with 508.',
      'Some web hosts send “508 Resource Limit Is Reached” instead. That has nothing to do with loops: the account has used too much computing time or memory.',
    ],
    useWhen: ['Your WebDAV server finds a loop, and the client does not know the code 208.'],
    avoidWhen: ['Redirects go around in circles. The client notices that itself, and there is no code for it.', 'A customer has reached a limit. Use 429 or 503.'],
    causes: ['Two folders contain each other.', 'A web host uses the number for its own limits.'],
    tips: {
      client: ['Ask for one level at a time, with “Depth: 1”.', 'If the text speaks of resource limits, the site needs a larger plan or has to work less.'],
      server: ['Remove the loop, or support 208 for clients that know it.'],
    },
    example: {
      request: `PROPFIND /team/ HTTP/1.1
Host: files.example.com
Depth: infinity`,
      response: `HTTP/1.1 508 Loop Detected
Content-Type: text/plain
Content-Length: 36

/team/shared/ contains /team/ again.`,
    },
    headers: [{ name: 'Depth', why: 'In the request, “infinity” asks for all levels. Only then can the loop happen.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. Ask for fewer levels.',
    confused: [[208, 'Both are about a folder that appears twice: 208 marks it and goes on, 508 stops the whole request.']],
  },
  {
    code: 510,
    name: 'Not Extended',
    kind: 'deprecated',
    aka: [],
    words: ['extension required', 'http extension framework', 'obsolete'],
    source: { document: 'RFC 2774', section: '7', url: 'https://www.rfc-editor.org/rfc/rfc2774.html#section-7' },
    short: 'Out of use. The request lacked an extension of HTTP that the server wanted.',
    explanation: [
      'An experiment from the year 2000 wanted to let clients and servers agree on extensions of HTTP. If a request did not have a needed extension, the server answered 510 and described what was missing.',
      'It was never widely used. The document was moved to the status “Historic”, and the official list calls the code obsoleted.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to an experiment that was never widely used, and clients do not know it.', instead: 'If the request lacks something, use 400, 403 or 428.' },
    causes: ['A server uses the number for a meaning of its own.'],
    tips: {
      client: ['Read the body, and treat the code like a 500.'],
      server: ['Replace it with a code that is in use.'],
    },
    example: {
      request: `GET /data HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 510 Not Extended
Content-Type: text/plain
Content-Length: 67

This address needs the extension https://www.example.com/ext/usage.`,
      note: 'Only to show the old meaning. Do not send this.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only if you know the extension and can add it.',
    confused: [],
  },
  {
    code: 511,
    name: 'Network Authentication Required',
    kind: 'official',
    aka: [],
    words: ['wifi login', 'captive portal', 'hotel wifi', 'public wifi', 'accept terms of network'],
    source: { document: 'RFC 6585', section: '6', url: 'https://www.rfc-editor.org/rfc/rfc6585.html#section-6' },
    short: 'The network wants you to sign in before you can use the internet.',
    explanation: [
      'You know it from hotels and airports: the Wi-Fi is connected, but first you must sign in or accept rules. The network catches your request and answers in place of the real server.',
      'With 511, programs see that this answer is not from the server that they wanted. The body has a link to the login page, not the login form itself.',
      'In practice, many networks send a redirect or a page with 200 instead. Programs then take the login page for real data. Over HTTPS you see a certificate error, because the network cannot pretend to be the server.',
    ],
    useWhen: ['You run a network that asks people to sign in, and you catch their requests.'],
    avoidWhen: ['You are a normal website or API. Use 401.', 'You run a proxy that clients know about. Use 407.'],
    causes: ['The login for a public Wi-Fi is missing or has expired.'],
    tips: {
      client: ['Open any page with http in a browser, and sign in to the network.', 'In your program, check the format of the answer, because most login pages come without this code.'],
      server: ['Send a link to the login page, and no WWW-Authenticate header.'],
    },
    example: {
      request: `GET /news HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 511 Network Authentication Required
Cache-Control: no-store
Content-Type: text/html; charset=utf-8
Content-Length: 82

<p>Please <a href="https://login.example.net/">sign in to the Wi-Fi</a> first.</p>`,
    },
    headers: [{ name: 'Cache-Control', why: 'With “no-store”, it reminds caches that the login page must never be kept as the real page.' }],
    cacheable: false,
    caching: 'No. The standard forbids caches to store it.',
    retry: 'Yes, after you have signed in to the network.',
    confused: [
      [401, '401 is the login of a website or an API; 511 is the login of the network that you are in.'],
      [407, '407 comes from a proxy that your program is set up to use; 511 comes from a network that catches requests unasked.'],
    ],
  },
];
