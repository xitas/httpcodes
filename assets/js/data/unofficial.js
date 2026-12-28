'use strict';

// Codes that are not in the official list but that people really meet, each
// confirmed by the documentation or the source code of its maker. codes.js
// describes the fields.
const CodesUnofficial = [
  {
    code: 419,
    name: 'Page Expired',
    kind: 'unofficial',
    usedBy: 'Laravel',
    aka: ['CSRF Token Mismatch'],
    words: ['csrf', 'form expired', 'session expired', 'token mismatch', 'laravel'],
    source: { document: 'Laravel source code, exception handler', section: 'prepareException', url: 'https://github.com/laravel/framework/blob/master/src/Illuminate/Foundation/Exceptions/Handler.php' },
    short: 'Laravel: the secret token of the form is missing or no longer valid.',
    explanation: [
      'Laravel puts a secret token (CSRF token) into each form, so that other sites cannot send forms in the name of your visitors. If the token is missing or does not fit the session, Laravel answers 419.',
      'Mostly nobody attacked anything. The page was simply open so long that the session ended, or the developer forgot the token.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to Laravel. Other clients and tools do not know what it means.', instead: 'Use 403 for a form token that is missing or not valid.' },
    causes: ['The page was open longer than the session lasts.', 'The form does not have the @csrf field.', 'A script does not send the header X-CSRF-TOKEN.', 'The browser does not send the session cookie, for example because of a wrong domain.'],
    tips: {
      client: ['Load the page again, and send the form once more.', 'If you call an API with a script, use its API address and a token, not the address of the web form.'],
      server: ['Put @csrf into the form, or send the token as a header.', 'Check the settings for the session: domain, HTTPS and the place where sessions are stored.'],
    },
    example: {
      request: `POST /profile HTTP/1.1
Host: www.example.com
Content-Type: application/x-www-form-urlencoded
Content-Length: 8

name=Sam`,
      response: `HTTP/1.1 419 Page Expired
Content-Type: text/html; charset=utf-8
Content-Length: 31

<h1>419</h1><p>Page Expired</p>`,
    },
    headers: [{ name: 'X-CSRF-TOKEN', why: 'In the request, scripts can send the token in this header instead of a form field.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. Load the page again to get a new token.',
    confused: [[403, '419 is Laravel’s own number for a failed form token; other frameworks usually answer 403.'], [401, '401 asks for a login; 419 only says that the form is too old or lacks its token.']],
  },
  {
    code: 430,
    name: 'Shopify Security Rejection',
    kind: 'unofficial',
    usedBy: 'Shopify',
    aka: [],
    words: ['shopify', 'bot protection', 'request looks malicious'],
    source: { document: 'Shopify documentation, API response codes', section: '430 Shopify Security Rejection', url: 'https://shopify.dev/docs/api/usage/response-codes' },
    short: 'Shopify: the request was refused because it looks dangerous.',
    explanation: [
      'Shopify takes the request for a possible attack and refuses it. It is not the normal limit for the number of requests; for that, the documentation names 429 or an entry in the body.',
      'A typical case is a server that calls the Storefront API for its visitors. Shopify needs the address of the real buyer in a header. If it is missing, all requests seem to come from one machine.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to Shopify. Other clients and tools do not know what it means.', instead: 'Use 403 for a request that looks dangerous, or 429 for a limit.' },
    causes: ['The header with the buyer’s IP address is missing or wrong.', 'Many requests from one server look like a bot.'],
    tips: {
      client: ['Send the header with the buyer’s IP address, as the documentation of the Storefront API describes.', 'Do not repeat the request in a loop. That looks even more like an attack.'],
      server: ['Only Shopify can send this code. If it stays although your requests are right, ask its support, with the time and the ID of the request.'],
    },
    example: {
      request: `POST /api/graphql.json HTTP/1.1
Host: shop.example.com
Content-Type: application/json
Content-Length: 29

{"query":"{ shop { name } }"}`,
      response: `HTTP/1.1 430 Shopify Security Rejection
Content-Length: 0`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. Correct the headers first.',
    confused: [[429, '429 is a limit that ends after a while; 430 is a refusal because the request looks dangerous.'], [403, '430 is Shopify’s own form of a 403 for requests that look like an attack.']],
  },
  {
    code: 440,
    name: 'Login Timeout',
    kind: 'unofficial',
    usedBy: 'Microsoft Exchange (Outlook on the web) with IIS',
    aka: [],
    words: ['outlook web access', 'owa', 'exchange', 'session expired', 'iis'],
    source: { document: 'Microsoft documentation, 440 Login Timeout in Outlook Web Access', section: 'Troubleshooting', url: 'https://learn.microsoft.com/en-us/previous-versions/office/exchange-server-2007/dd789741(v=exchg.80)' },
    short: 'Microsoft Exchange: your session has ended, or the login did not work.',
    explanation: [
      'Outlook in the browser sends it when it cannot accept the session of the user. After a long break, a new login solves it.',
      'If it comes right after the login, the reason is usually on the server. Microsoft names wrong permissions and wrong login settings in IIS, the web server of Windows.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to Microsoft Exchange. Other clients and tools do not know what it means.', instead: 'Use 401 for a session that has ended.' },
    causes: ['The session ended after a time without activity.', 'Login settings or file permissions in IIS are wrong.'],
    tips: {
      client: ['Sign in again. If that does not help, delete the cookies of the site.'],
      server: ['Check the login settings and the permissions of the folders for Outlook in IIS.'],
    },
    example: {
      request: `GET /owa/ HTTP/1.1
Host: mail.example.com
Cookie: session=expired-example`,
      response: `HTTP/1.1 440 Login Timeout
Content-Type: text/html; charset=utf-8
Content-Length: 26

<h1>440 Login Timeout</h1>`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only after a new login.',
    confused: [[401, '440 is Microsoft’s own number for a session that ended; the official code for a missing or expired login is 401.'], [419, 'Both can mean an expired session: 419 comes from Laravel, 440 from Microsoft Exchange.']],
  },
  {
    code: 444,
    name: 'No Response',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: null,
    aka: ['Connection Closed Without Response'],
    words: ['nginx', 'closed without answer', 'empty reply from server', 'block bots'],
    source: { document: 'nginx documentation, ngx_http_rewrite_module', section: 'return', url: 'https://nginx.org/en/docs/http/ngx_http_rewrite_module.html#return' },
    short: 'nginx: the server closed the connection on purpose, without any answer.',
    explanation: [
      'The code never travels over the network. An administrator writes “return 444;” into the settings, and nginx then closes the connection without a word. The number appears only in the log.',
      'It is used against bots and against requests for unknown host names, because an answer would only cost bandwidth.',
      'The client sees a broken connection. curl, for example, reports “Empty reply from server”.',
    ],
    useWhen: ['You run nginx and want to drop unwanted requests without an answer.'],
    avoidWhen: ['Real users could be concerned. They would get no hint about what is wrong. Use 403.'],
    causes: ['A rule in the settings of nginx matches the request.', 'The request goes to the IP address or to an unknown host name.'],
    tips: {
      client: ['Use the right host name instead of the IP address, and send a normal User-Agent.'],
      server: ['Search the settings for “return 444” if real requests disappear.'],
    },
    example: {
      request: `GET /admin.php HTTP/1.1
Host: unknown.example.net`,
      response: null,
      note: 'There is no answer. nginx closes the connection, and only its log shows 444.',
    },
    headers: [],
    cacheable: false,
    caching: 'No. There is no answer that could be stored.',
    retry: 'Not unchanged. The same rule would close the connection again.',
    confused: [[403, '403 tells the client that it may not do this; 444 tells it nothing at all.']],
  },
  {
    code: 449,
    name: 'Retry With',
    kind: 'unofficial',
    usedBy: 'Microsoft (IIS, WebDAV extensions)',
    aka: ['Reply With'],
    words: ['microsoft', 'iis', 'more information needed'],
    source: { document: 'Microsoft Open Specifications, MS-WDV', section: '3.2.5.6', url: 'https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-wdv/1c1f4d5b-4fed-48ef-9bb6-893c2b25b74d' },
    short: 'Microsoft: the server needs more information. Send the request again with it.',
    explanation: [
      'The server cannot decide yet, because something is missing, for example the time zone of the user. It sends 449 with a small script. The script makes the missing piece, and the client repeats the request.',
      'It worked only with clients that know this Microsoft extension. Today you will hardly meet it. The specification itself uses two names for it, “Retry With” and “Reply With”.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only old clients that know this Microsoft extension repeat the request on their own.', instead: 'Use 400 or 428, and say what is missing.' },
    causes: ['An old application for Internet Explorer.'],
    tips: {
      client: ['Look at the answer to see what is missing. The headers of the extension begin with Ms-Echo.'],
      server: ['Replace it. Modern clients do not repeat the request on their own.'],
    },
    example: {
      request: `GET /start HTTP/1.1
Host: intranet.example.com`,
      response: `HTTP/1.1 449 Retry With
Ms-Echo-Request: zone
Content-Type: text/html
Content-Length: 71

<script>document.cookie="zone="+new Date().getTimezoneOffset()</script>`,
    },
    headers: [
      { name: 'Ms-Echo-Request', required: true, why: 'Required by the specification. The client copies its value into the next request.' },
      { name: 'Ms-Echo-Reply', why: 'In the repeated request, it has the value that the server sent.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, with the information that was missing.',
    confused: [[428, 'Both want the request again with something added: 428 is official and asks for a condition, 449 is Microsoft’s own and asks for any information.']],
  },
  {
    code: 460,
    name: 'Client Closed Connection',
    unnamed: true,
    kind: 'unofficial',
    usedBy: 'AWS Application Load Balancer',
    sends: null,
    aka: [],
    words: ['aws', 'alb', 'elb', 'client gave up', 'client timeout'],
    source: { document: 'AWS documentation, Troubleshoot your Application Load Balancers', section: 'HTTP 460', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html' },
    short: 'AWS load balancer: the client left before the answer was ready.',
    explanation: [
      'The client closed the connection while the load balancer was still waiting for the application. Nobody receives this code; you find it in the logs and numbers of the load balancer. AWS gives it no name, so the one here only describes it.',
      'Some are normal, because people close pages. Many at once mean that your application is slower than the clients are patient.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is a note in the log of the AWS load balancer. The client is already gone.', instead: 'Send nothing, because nobody is there to read it. In your own log, write in words that the client left.' },
    causes: ['The time limit of the client is shorter than the application needs.', 'A visitor closed the page or the app.'],
    tips: {
      client: ['Allow more time, at least as much as the idle timeout of the load balancer.'],
      server: ['Find out which addresses are slow, and make them faster.', 'Move long work to the background.'],
    },
    example: {
      request: `GET /v1/reports/2026 HTTP/1.1
Host: api.example.com`,
      response: null,
      note: 'The client has closed the connection, so there is no answer. The log of the load balancer shows 460.',
    },
    headers: [],
    cacheable: false,
    caching: 'No. There is no answer that could be stored.',
    retry: 'The client may try again, with more time. After a POST, it should first check whether the action was done.',
    confused: [[408, '408 means that the client was too slow to send its request; 460 means that it did not wait for the answer.']],
  },
  {
    code: 463,
    name: 'Too Many Forwarded Addresses',
    unnamed: true,
    kind: 'unofficial',
    usedBy: 'AWS Application Load Balancer',
    aka: [],
    words: ['aws', 'alb', 'x-forwarded-for', 'too many ip addresses'],
    source: { document: 'AWS documentation, Troubleshoot your Application Load Balancers', section: 'HTTP 463', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html' },
    short: 'AWS load balancer: the X-Forwarded-For header has more than 30 IP addresses.',
    explanation: [
      'Each proxy adds an address to the X-Forwarded-For header. The AWS load balancer accepts at most 30. AWS gives the code no name, so the one here only describes it.',
      'No normal way through the internet has that many proxies. Usually the request goes around in a circle, or somebody made up the header.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to the AWS load balancer.', instead: 'Use 400 for a header that is wrong, or 431 for headers that are too large.' },
    causes: ['Two proxies send the request to each other.', 'A client sends a made-up header.'],
    tips: {
      client: ['Do not set X-Forwarded-For yourself.'],
      server: ['Look for a loop: the address behind a proxy must not lead back to its start.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com
X-Forwarded-For: 192.0.2.1, 192.0.2.2, 192.0.2.1, 192.0.2.2, 192.0.2.1, 192.0.2.2`,
      response: `HTTP/1.1 463 
Content-Length: 0`,
      note: 'The header is shortened. The real one has more than 30 addresses.',
    },
    headers: [{ name: 'X-Forwarded-For', why: 'In the request, it lists the addresses of the client and of the proxies on the way.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. The header must become shorter first.',
    confused: [[431, '431 is official and means that headers are too large; 463 only counts the addresses in one header.']],
  },
  {
    code: 464,
    name: 'Incompatible Protocol Version',
    unnamed: true,
    kind: 'unofficial',
    usedBy: 'AWS Application Load Balancer',
    aka: [],
    words: ['aws', 'alb', 'grpc', 'http2 target group', 'protocol mismatch'],
    source: { document: 'AWS documentation, Troubleshoot your Application Load Balancers', section: 'HTTP 464', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html' },
    short: 'AWS load balancer: the protocol of the request does not fit the servers behind it.',
    explanation: [
      'In AWS, a group of servers is set up for HTTP/1.1, HTTP/2 or gRPC. If a request with another protocol arrives, the load balancer cannot pass it on.',
      'Typical is a normal HTTP/1.1 call to a group for gRPC, or a gRPC call to a group for HTTP/1.1. AWS gives the code no name, so the one here only describes it.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to the AWS load balancer.', instead: 'Use 426 and name the protocol that you want, or 505 for an HTTP version that you do not support.' },
    causes: ['The protocol version of the target group is wrong.', 'The client uses HTTP/1.1, but the group wants HTTP/2 or gRPC.', 'A group for gRPC gets a request that is not a POST.'],
    tips: {
      client: ['Use the protocol that the service describes. With curl, the option --http2 helps to test it.'],
      server: ['Compare the protocol version of the target group with what your application speaks.'],
    },
    example: {
      request: `GET /status HTTP/1.1
Host: grpc.example.com`,
      response: `HTTP/1.1 464 
Content-Length: 0`,
      note: 'The servers behind the load balancer are set up for gRPC only.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with the right protocol.',
    confused: [[426, '426 is official and tells the client which protocol to use; 464 only says that the protocol does not fit the servers behind the load balancer.']],
  },
  {
    code: 494,
    name: 'Request Header Too Large',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: 400,
    aka: ['Request Header Or Cookie Too Large'],
    words: ['nginx', 'cookie too large', 'header too large'],
    source: { document: 'nginx source code, ngx_http_request.h', section: 'NGX_HTTP_REQUEST_HEADER_TOO_LARGE', url: 'https://github.com/nginx/nginx/blob/master/src/http/ngx_http_request.h' },
    short: 'nginx: one header of the request is too large, often the cookies.',
    explanation: [
      'nginx uses the number only inside. The client gets a 400 with the text “Request Header Or Cookie Too Large”.',
      'Administrators need the number to give this case its own error page, with “error_page 494”. The limit is set with large_client_header_buffers, and is 8 KB for one header by default.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is an inner number of nginx, and clients get a 400 instead.', instead: 'Use 431 for headers that are too large.' },
    causes: ['The cookies of the site have grown too large.', 'A very long token is sent in a header.'],
    tips: {
      client: ['Delete the cookies of the site, and try again.'],
      server: ['Make the cookies smaller, or raise large_client_header_buffers.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com
Cookie: data=many-kilobytes-of-text`,
      response: `HTTP/1.1 400 Bad Request
Server: nginx
Connection: close
Content-Type: text/html
Content-Length: 93

<center><h1>400 Bad Request</h1></center>
<center>Request Header Or Cookie Too Large</center>`,
      note: 'The client sees 400. The cookie is shortened here.',
    },
    headers: [{ name: 'Cookie', why: 'In the request, it is the most common reason.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after you made the headers smaller.',
    confused: [[431, 'Both mean headers that are too large: 431 is the official code, 494 is nginx’s inner number.'], [400, 'With nginx, a 494 reaches the client as a 400, so look at the text of the page.']],
  },
  {
    code: 495,
    name: 'SSL Certificate Error',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: 400,
    aka: [],
    words: ['nginx', 'client certificate', 'mtls', 'mutual tls', 'certificate invalid'],
    source: { document: 'nginx documentation, ngx_http_ssl_module', section: 'Error Processing', url: 'https://nginx.org/en/docs/http/ngx_http_ssl_module.html#errors' },
    short: 'nginx: the certificate that the client sent is not valid.',
    explanation: [
      'Some servers ask the client for a certificate, too (mutual TLS). If nginx cannot verify it, it uses the number 495 inside. The client gets a 400 with the text “The SSL certificate error”.',
      'It is about the certificate of the client, not that of the website. With “error_page 495” an administrator can show a helpful page.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is an inner number of nginx, and clients get a 400 instead.', instead: 'Use 400 or 403, and say what is wrong with the certificate.' },
    causes: ['The client’s certificate has expired or was withdrawn.', 'It was issued by an authority that the server does not trust.', 'A certificate between the two in the chain is missing.'],
    tips: {
      client: ['Check the date and the issuer of your certificate, and send the whole chain.'],
      server: ['Check ssl_client_certificate and ssl_verify_depth. The error log of nginx names the exact reason.'],
    },
    example: {
      request: `GET /partner HTTP/1.1
Host: secure.example.com`,
      response: `HTTP/1.1 400 Bad Request
Server: nginx
Connection: close
Content-Type: text/html
Content-Length: 84

<center><h1>400 Bad Request</h1></center>
<center>The SSL certificate error</center>`,
      note: 'The client sees 400. The certificate itself was sent before, in the TLS handshake.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with a valid certificate.',
    confused: [[400, 'With nginx, a 495 reaches the client as a 400 with a text about the certificate.']],
  },
  {
    code: 496,
    name: 'SSL Certificate Required',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: 400,
    aka: ['No Required SSL Certificate Was Sent'],
    words: ['nginx', 'client certificate missing', 'mtls', 'mutual tls'],
    source: { document: 'nginx documentation, ngx_http_ssl_module', section: 'Error Processing', url: 'https://nginx.org/en/docs/http/ngx_http_ssl_module.html#errors' },
    short: 'nginx: the client had to send a certificate but sent none.',
    explanation: [
      'The server accepts only clients with a certificate (mutual TLS). This client did not send one. nginx uses the number 496 inside, and the client gets a 400 with the text “No required SSL certificate was sent”.',
      'With “error_page 496” an administrator can show a page that explains how to get a certificate.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is an inner number of nginx, and clients get a 400 instead.', instead: 'Use 401 or 403, and say that a certificate is needed.' },
    causes: ['The certificate is not set up in the client.', 'The browser asked which certificate to use, and the user canceled.', 'A proxy ends the TLS connection and does not pass on the certificate.'],
    tips: {
      client: ['Set up the certificate and its private key. With curl, use --cert and --key.'],
      server: ['Use “ssl_verify_client optional” if only some addresses need a certificate.'],
    },
    example: {
      request: `GET /partner HTTP/1.1
Host: secure.example.com`,
      response: `HTTP/1.1 400 Bad Request
Server: nginx
Connection: close
Content-Type: text/html
Content-Length: 95

<center><h1>400 Bad Request</h1></center>
<center>No required SSL certificate was sent</center>`,
      note: 'The client sees 400.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with a certificate.',
    confused: [[495, '495 means that a certificate came but is not valid; 496 means that none came.'], [401, '401 asks for credentials in a header; 496 is about a certificate in the TLS connection.']],
  },
  {
    code: 497,
    name: 'HTTP Request Sent To HTTPS Port',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: 400,
    aka: ['Plain HTTP Request Sent To HTTPS Port'],
    words: ['nginx', 'http on port 443', 'plain http', 'http instead of https'],
    source: { document: 'nginx documentation, ngx_http_ssl_module', section: 'Error Processing', url: 'https://nginx.org/en/docs/http/ngx_http_ssl_module.html#errors' },
    short: 'nginx: a request with http came to a port that expects https.',
    explanation: [
      'The client spoke plain HTTP to a port for HTTPS. nginx uses the number 497 inside, and the client gets a 400 with the text “The plain HTTP request was sent to HTTPS port”.',
      'With “error_page 497” an administrator can send such visitors to the right address with https. This helps most with unusual ports, where browsers do not know what to use.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is an inner number of nginx, and clients get a 400 instead.', instead: 'Use 400, or redirect to the address with https.' },
    causes: ['The address begins with http:// but has the port of HTTPS, such as :8443.', 'A proxy speaks HTTP to a server that expects HTTPS.'],
    tips: {
      client: ['Write https:// at the start of the address.'],
      server: ['Check the address for proxy_pass in the proxy before it. It must begin with https://.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com:8443`,
      response: `HTTP/1.1 400 Bad Request
Server: nginx
Connection: close
Content-Type: text/html
Content-Length: 104

<center><h1>400 Bad Request</h1></center>
<center>The plain HTTP request was sent to HTTPS port</center>`,
      note: 'The client sees 400.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, with https.',
    confused: [[400, 'With nginx, a 497 reaches the client as a 400 with a text about the HTTPS port.']],
  },
  {
    code: 499,
    name: 'Client Closed Request',
    kind: 'unofficial',
    usedBy: 'nginx',
    sends: null,
    aka: [],
    words: ['nginx', 'client disconnected', 'client gave up', 'canceled by client', 'user closed the page'],
    source: { document: 'nginx source code, ngx_http_request.h', section: 'NGX_HTTP_CLIENT_CLOSED_REQUEST', url: 'https://github.com/nginx/nginx/blob/master/src/http/ngx_http_request.h' },
    short: 'nginx: the client closed the connection before the server had answered.',
    explanation: [
      'You find it only in the log of nginx. The client left while nginx was still working on the request, so nobody could receive an answer.',
      'A few are normal: people close pages, and apps cancel searches while you type. Many at the same address mean that it is too slow, or that something in front of nginx has a shorter time limit.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It is a note in the log of nginx. The client is already gone.', instead: 'Send nothing, because nobody is there to read it. In your own log, write in words that the client left.' },
    causes: ['The time limit of the client is shorter than the server needs.', 'A visitor closed the page or loaded it again.', 'A load balancer in front of nginx gave up first.'],
    tips: {
      client: ['Allow more time, or ask for less at once.'],
      server: ['Look at the times in the log. If many requests end after the same number of seconds, a time limit is the reason.', 'By default, nginx also stops waiting for the application then. The setting proxy_ignore_client_abort changes that.'],
    },
    example: {
      request: `GET /v1/statistics HTTP/1.1
Host: api.example.com`,
      response: null,
      note: 'The client has closed the connection, so there is no answer. Only the log of nginx shows 499.',
    },
    headers: [],
    cacheable: false,
    caching: 'No. There is no answer that could be stored.',
    retry: 'The client may try again, with more time. After a POST, it should first check whether the action was done.',
    confused: [
      [408, '408 means that the client sent its request too slowly; 499 means that it did not wait for the answer.'],
      [444, 'Both appear only in the log of nginx: with 444 the server closed the connection, with 499 the client did.'],
      [460, 'Both say that the client left early: 460 is the number of AWS, 499 that of nginx.'],
    ],
  },
  {
    code: 520,
    name: 'Web Server Returns An Unknown Error',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: ['Web Server Returned An Unknown Error'],
    words: ['cloudflare', 'unknown error', 'empty response from origin'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 520', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-520/' },
    short: 'Cloudflare: the web server behind it gave an empty or strange answer.',
    explanation: [
      'Cloudflare stands between the visitors and the web server of the site. It reached the server, but the answer was empty, broken or not what it can use.',
      'It is Cloudflare’s general code when none of its other numbers fits. The reason is almost always on the web server, not at Cloudflare and not with the visitor.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502.' },
    causes: ['The application crashed while it was answering.', 'The headers are larger than 128 KB, often because of too many cookies.', 'A firewall on the server blocks Cloudflare.', 'HTTP/2 is set up wrongly on the server.'],
    tips: {
      client: ['Try again later. If it stays, delete the cookies of the site once.'],
      server: ['Look into the error log of the web server for the same time.', 'Call the server directly, without Cloudflare, and compare the answers.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 520 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 520`,
    },
    headers: [{ name: 'CF-Ray', why: 'The ID that Cloudflare gives each request. Its support asks for it.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause, for GET. Check first before you repeat a POST.',
    confused: [[502, 'Both mean a bad answer from the server behind: 502 is official, 520 is Cloudflare’s code for the cases it cannot name.'], [500, '500 comes from the site’s own server; 520 means that Cloudflare could not use what that server sent.']],
  },
  {
    code: 521,
    name: 'Web Server Is Down',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'connection refused', 'origin down', 'web server offline'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 521', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-521/' },
    short: 'Cloudflare: the web server behind it refuses the connection.',
    explanation: [
      'Cloudflare knocks at the web server and is turned away at once. Either the program is not running, or a firewall does not let Cloudflare in.',
      'If you can reach the server directly but not through Cloudflare, it is the firewall. To the server, all visitors seem to come from a few addresses, and some protections take that for an attack.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502 or 503.' },
    causes: ['The web server is stopped or has crashed.', 'The firewall of the server blocks the addresses of Cloudflare.', 'The server does not listen on port 443, although Cloudflare is set to use HTTPS.'],
    tips: {
      client: ['Try again later. You cannot solve it as a visitor.'],
      server: ['Check that the web server is running and listens on the right port: 80 or 443, depending on the SSL mode.', 'Allow all IP ranges that Cloudflare publishes.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 521 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 521`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause. The request never reached the application.',
    confused: [[503, '503 usually comes from a server that is running but busy; 521 means that Cloudflare could not even connect to it.'], [520, '520 means that the server answered with something strange; 521 means that it refused the connection.']],
  },
  {
    code: 522,
    name: 'Connection Timed Out',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'cannot connect to origin', 'connection timeout', 'packets dropped'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 522', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-522/' },
    short: 'Cloudflare: no connection to the web server came about in time.',
    explanation: [
      'Cloudflare tries to connect to the web server but hears nothing. The server is overloaded, offline, or a firewall throws the packets away without a word.',
      'The time usually runs out while the connection is being made: Cloudflare waits 19 seconds for it. It can also run out just after that, if the server accepts the connection but then sends nothing at all for 90 seconds.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 504.' },
    causes: ['A firewall limits or drops connections from Cloudflare. This is the most common reason.', 'The server is overloaded or offline.', 'The IP address in the DNS settings is an old one.'],
    tips: {
      client: ['Try again later. You cannot solve it as a visitor.'],
      server: ['Compare the IP address in the DNS settings with that of your server.', 'Allow the IP ranges of Cloudflare, and look at the load of the server.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 522 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 522`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause. Normally the request did not reach the application.',
    confused: [[504, '504 is the official code when a gateway waits too long; Cloudflare’s 522 says that the connection itself failed.'], [521, '521 is a clear “no” from the server; 522 is silence.']],
  },
  {
    code: 523,
    name: 'Origin Is Unreachable',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'no route', 'routing problem', 'wrong ip address'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 523', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-523/' },
    short: 'Cloudflare: there is no way through the network to the web server.',
    explanation: [
      'Somewhere between Cloudflare and the web server, a router does not know the way to its IP address. The server itself may be running well.',
      'Often the address in the DNS settings is wrong, for example after a move to another host. In AWS, a route that covers too many addresses can also swallow the way back to Cloudflare.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502 or 503.' },
    causes: ['The IP address in the DNS settings is wrong or old.', 'A problem in the network of the web host.', 'A wrong route in a private cloud network.'],
    tips: {
      client: ['Try again later. You cannot solve it as a visitor.'],
      server: ['Check the A and AAAA records at Cloudflare first.', 'Ask your web host for a traceroute from the server to Cloudflare.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 523 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 523`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause. The request never reached the application.',
    confused: [[522, '522 means that the connection got no reply in time; 523 means that the network knows no way to the server.']],
  },
  {
    code: 524,
    name: 'A Timeout Occurred',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'slow origin', 'long request', 'timeout after two minutes'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 524', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/' },
    short: 'Cloudflare: the web server took the request but did not answer in time.',
    explanation: [
      'The connection works and the server has the request, but no answer comes. After about two minutes by default, Cloudflare gives up.',
      'The application is usually still working. Exports, imports and large queries are typical. Only customers with an Enterprise plan can raise the limit, so long work should go to the background.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 504.' },
    causes: ['A slow query in the database.', 'An export or import that runs for minutes.', 'The server has too little power for its load.'],
    tips: {
      client: ['Ask for less at once.', 'Do not start the same export again at once. The first one may still be running.'],
      server: ['Start long work in the background, answer 202, and let the client ask for the state.', 'Send such calls through a host name that does not go through Cloudflare.'],
    },
    example: {
      request: `GET /admin/export HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 524 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 524`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Be careful. The first request may still be running, so check before you repeat it.',
    confused: [[504, 'Both mean that the server behind was too slow: 504 is official, 524 is Cloudflare’s own number.'], [522, '522 fails while connecting; 524 comes later, when the server has the request but does not answer.']],
  },
  {
    code: 525,
    name: 'SSL Handshake Failed',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'tls handshake', 'ssl error', 'cipher mismatch'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 525', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-525/' },
    short: 'Cloudflare: it could not set up a secure connection to the web server.',
    explanation: [
      'Cloudflare wants to talk to the web server with HTTPS, but the two cannot agree at the start of the connection, the TLS handshake.',
      'It concerns the way between Cloudflare and the server, not that between the visitor and Cloudflare. The certificate that you see in the browser is therefore not the problem.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502.' },
    causes: ['The server has no certificate for this host name.', 'The server and Cloudflare share no TLS version or cipher.', 'The server ends the handshake early.'],
    tips: {
      client: ['Try again later. You cannot solve it as a visitor.'],
      server: ['Install a certificate for the host name on the server itself.', 'Allow TLS 1.2 and 1.3, and look into the TLS errors in the log.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 525 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 525`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause. The request never reached the application.',
    confused: [[502, 'Other gateways answer 502 when the secure connection to the server fails; Cloudflare says it more exactly with 525.']],
  },
  {
    code: 526,
    name: 'Invalid SSL Certificate',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'certificate expired', 'self-signed certificate', 'full strict'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 526', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-526/' },
    short: 'Cloudflare: the certificate of the web server behind it is not valid.',
    explanation: [
      'In the mode “Full (strict)”, Cloudflare checks the certificate of the web server. If it has expired, is made for another name or was signed by the server itself, Cloudflare stops.',
      'Visitors do not see this certificate, because they get the one from Cloudflare. That is why it often expires without anybody noticing.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502.' },
    causes: ['The certificate on the server has expired.', 'It is self-signed or made for another host name.', 'A certificate in the chain is missing.'],
    tips: {
      client: ['Try again later. You cannot solve it as a visitor.'],
      server: ['Renew the certificate on the server, or install a free origin certificate from Cloudflare.', 'Do not solve it by switching the check off for good. Then nobody would notice a false server.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 526 
Server: cloudflare
Content-Type: text/plain
Content-Length: 15

error code: 526`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not until the certificate has been renewed.',
    confused: [[525, '525 means that the secure connection could not be set up; 526 means that it could, but the certificate is not valid.'], [495, '495 is about the certificate of the client; 526 is about the certificate of the web server.']],
  },
  {
    code: 529,
    name: 'Service Is Overloaded',
    kind: 'unofficial',
    usedBy: 'Some APIs',
    aka: [],
    words: ['overloaded', 'overloaded error', 'too much load'],
    source: { document: 'Qualys SSL Labs API documentation v3', section: 'Error Response Status Codes', url: 'https://github.com/ssllabs/ssllabs-scan/blob/master/ssllabs-api-docs-v3.md' },
    short: 'Some APIs use it to say: we are overloaded, try again later. It is not your fault.',
    explanation: [
      'A few APIs use the number to separate two cases: 429 when you have sent too much, and 529 when the service is overloaded by all its users together.',
      'The official code for this is 503. Clients that do not know 529 treat it as a 500.',
    ],
    useWhen: [],
    avoidWhen: ['You build your own API. Use 503 with Retry-After, which every client understands.'],
    causes: ['Many users ask the service at the same time.'],
    tips: {
      client: ['Wait clearly longer than after a 429. Some services advise a pause of 30 minutes, so read the documentation.', 'Add some chance to the pause, so that not all clients come back at once.'],
      server: ['Consider 503 instead. Many libraries repeat a request after a 503 on their own, but do not know 529.'],
    },
    example: {
      request: `GET /v1/reports/2026 HTTP/1.1
Host: api.example.com`,
      response: `HTTP/1.1 529 
Content-Type: application/json
Content-Length: 85

{"error":"overloaded","message":"The service is overloaded. Please try again later."}`,
    },
    headers: [{ name: 'Retry-After', why: 'If the service sends it, it says how long to wait.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, but after a long pause, and with a longer one each time.',
    confused: [[503, 'Both mean that the service can’t keep up: 503 is official, 529 is used by only a few APIs.'], [429, '429 is about your own requests; 529 is about the load from everybody.']],
  },
  {
    code: 530,
    name: 'Origin DNS Error',
    kind: 'unofficial',
    usedBy: 'Cloudflare',
    aka: [],
    words: ['cloudflare', 'error 1016', 'dns error', '1xxx error', 'origin hostname'],
    source: { document: 'Cloudflare documentation, 5xx errors', section: 'Error 530', url: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-530/' },
    short: 'Cloudflare: it can’t find the address of the web server. The page shows a second code.',
    explanation: [
      'Cloudflare knows the name of the web server, but the name does not lead to an IP address. The page also shows a number that begins with 1, such as 1016. That number tells you what is really wrong.',
      'Cloudflare’s page about 530 gives it no name. The one here comes from Shopify’s list of codes, and Cloudflare uses the same words for its error 1016.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'Only Cloudflare sends it, about the server behind it.', instead: 'In your own gateway, use 502.' },
    causes: ['The DNS record for the web server was deleted or has a typo.', 'A record points to a name that no longer exists.'],
    tips: {
      client: ['Note the 1xxx number from the page, and send it to the operator of the site.'],
      server: ['Look up the 1xxx number in the documentation of Cloudflare.', 'Check that the name in the DNS record can be resolved.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: www.example.com`,
      response: `HTTP/1.1 530 
Server: cloudflare
Content-Type: text/plain
Content-Length: 16

error code: 1016`,
      note: 'The status is 530, and the body has the more exact number.',
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not until the DNS settings are corrected.',
    confused: [[523, '523 means that the network has no way to the server’s address; 530 means that Cloudflare could not even find the address.']],
  },
  {
    code: 561,
    name: 'Unauthorized',
    kind: 'unofficial',
    usedBy: 'AWS Application Load Balancer',
    aka: [],
    words: ['aws', 'alb', 'identity provider error', 'oidc', 'cognito', 'single sign-on failed'],
    source: { document: 'AWS documentation, Troubleshoot your Application Load Balancers', section: 'HTTP 561', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html' },
    short: 'AWS load balancer: the login service reported an error while signing in the user.',
    explanation: [
      'The AWS load balancer can sign in users itself, with an outside login service. If that service reports an error, the load balancer answers 561.',
      'Although it has the name of 401, it is not about a wrong password at your application. The request has not reached your application yet.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to the AWS load balancer.', instead: 'Use 401 if credentials are missing or wrong, or 403 if the user is not allowed in.' },
    causes: ['The user canceled the login or is not allowed to use the application.', 'The client ID, the secret or the return address is wrong.'],
    tips: {
      client: ['Start again from the first page of the application, not from a stored login address.'],
      server: ['Read the reason in the access log of the load balancer.', 'Compare the return address at the login service with that of the load balancer.'],
    },
    example: {
      request: `GET /oauth2/idpresponse?error=access_denied HTTP/1.1
Host: app.example.com`,
      response: `HTTP/1.1 561 
Content-Length: 0`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only by starting the login again.',
    confused: [[401, '401 is official and asks the client for credentials; 561 says that an outside login service failed behind the AWS load balancer.']],
  },
  {
    code: 562,
    name: 'JWKS Request Failed',
    kind: 'unofficial',
    usedBy: 'AWS Application Load Balancer',
    aka: [],
    words: ['aws', 'alb', 'jwt', 'json web key set', 'token verification'],
    source: { document: 'AWS documentation, Troubleshoot your Application Load Balancers', section: 'HTTP 562', url: 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html' },
    short: 'AWS load balancer: it could not load the keys that it needs to check a token.',
    explanation: [
      'The load balancer can check signed tokens (JWT) before a request reaches your application. For that it loads public keys, the JWKS, from an address that you set. If this fails, it answers 562.',
      'The token of the user may be fine. The problem is the address with the keys, or what it sends.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'It belongs to the AWS load balancer.', instead: 'Use 503 if you cannot check a token for the moment.' },
    causes: ['The address of the keys does not answer with a 2xx code.', 'The answer is not valid JSON, or fields are missing.', 'A key uses an algorithm that the load balancer does not support.'],
    tips: {
      client: ['Try again later. A new token will not help.'],
      server: ['Open the address of the keys yourself, and check its status and its JSON.'],
    },
    example: {
      request: `GET /v1/me HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 562 
Content-Length: 0`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after a pause. It works again when the keys can be loaded.',
    confused: [[561, '561 means that signing in the user failed; 562 means that the keys to check a token could not be loaded.'], [401, '401 means that the token is missing or bad; 562 means that nobody could check it.']],
  },
  {
    code: 599,
    name: 'No Response Received',
    kind: 'unofficial',
    usedBy: 'Tornado (Python)',
    sends: null,
    aka: [],
    words: ['tornado', 'python', 'no answer', 'client library timeout', 'network error'],
    source: { document: 'Tornado documentation, tornado.httpclient', section: 'HTTPClientError', url: 'https://www.tornadoweb.org/en/stable/httpclient.html#tornado.httpclient.HTTPClientError' },
    short: 'Set by the client itself: no answer came, for example because of a timeout.',
    explanation: [
      'No server has sent this code. The HTTP client of the Python framework Tornado makes it up when it got no answer at all, so that every error has a number.',
      'So do not search for it in the log of the server. The problem is on the way: the name could not be found, the connection failed, or the time ran out.',
    ],
    useWhen: [],
    avoidWhen: [],
    neverSend: { reason: 'No server sends it. A client library makes it up when no answer came.', instead: 'A gateway that gets no answer in time sends 504. If the connection fails, it sends 502.' },
    causes: ['The time limit of the client was too short.', 'The host name is wrong, or the server cannot be reached.', 'The client had too many requests waiting in its own queue.'],
    tips: {
      client: ['Read the text of the error next to the number. It says what failed.', 'Test the same address with curl from the same machine.'],
      server: ['Check whether the request arrived at all. If so, your answer was too slow.'],
    },
    example: {
      request: `GET /v1/products HTTP/1.1
Host: api.example.com`,
      response: null,
      note: 'No answer came. The client library reports 599 to the program.',
    },
    headers: [],
    cacheable: false,
    caching: 'No. There is no answer that could be stored.',
    retry: 'Yes for GET, after a pause and perhaps with more time. The server may have acted on a POST already.',
    confused: [[504, '504 is sent by a gateway that waited in vain; 599 is made up by the client library that got no answer.']],
  },
];
