'use strict';

// Codes for errors of the client. codes.js describes the fields.
const Codes4xx = [
  {
    code: 400,
    name: 'Bad Request',
    kind: 'official',
    common: true,
    aka: [],
    words: ['invalid request', 'malformed json', 'wrong parameter', 'missing field', 'syntax error'],
    source: { document: 'RFC 9110', section: '15.5.1', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.1' },
    short: 'The server can’t use the request, because something in it is wrong.',
    explanation: [
      'The mistake is on the side of the client: broken JSON, a missing parameter, a date that is not a date. Sending the same thing again will not help.',
      'It is also the general code for client errors. If no other 4xx code fits better, use 400. Clients that meet an unknown 4xx code treat it as a 400 too.',
      'APIs differ on wrong values in correct JSON. Some answer 400 for everything, others use 422 for that case. Both are fine if the API does it the same way everywhere.',
    ],
    useWhen: ['The JSON or the address cannot be read.', 'A required parameter is missing or has the wrong type.', 'No other 4xx code describes the mistake better.'],
    avoidWhen: ['The credentials are missing or wrong. Use 401.', 'The address does not exist. Use 404.', 'Your own code failed on correct input. That is a 500.'],
    causes: ['The JSON has a comma too many or a quote too few.', 'A number was sent as text, or a date in another format.', 'Special characters in the address were not encoded.', 'A cookie is damaged or too large.', 'A client speaks plain HTTP to a port that expects HTTPS.'],
    tips: {
      client: ['Read the body of the answer. Good APIs name the field that is wrong.', 'Print the request exactly as it was sent, and check the JSON with a validator.', 'If only the browser gets the error, delete the cookies of the site.'],
      server: ['Say which field is wrong and what you expected, and report all mistakes at once.', 'Look into the logs of the web server too. It may refuse a request before your code sees it.'],
    },
    example: {
      request: `POST /v1/orders HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 29

{"product_id":42,"quantity":}`,
      response: `HTTP/1.1 400 Bad Request
Content-Type: application/problem+json
Content-Length: 110

{"title":"The JSON is not valid","status":400,"detail":"Expected a value after \\"quantity\\", at position 28."}`,
    },
    headers: [
      { name: 'Content-Type', why: 'In the request, it must match the body. In the answer, “application/problem+json” is a standard format for errors.' },
      { name: 'Content-Length', why: 'If it is wrong in the request, the server cannot find the end of the body and answers 400.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'No. Correct the request first.',
    confused: [],
  },
  {
    code: 401,
    name: 'Unauthorized',
    kind: 'official',
    common: true,
    aka: [],
    words: ['not logged in', 'login required', 'please log in', 'session expired', 'wrong password', 'invalid token', 'token expired', 'not authenticated', 'missing api key'],
    source: { document: 'RFC 9110', section: '15.5.2', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.2' },
    short: 'The server does not know who you are. Sign in, or send valid credentials.',
    explanation: [
      'The credentials are missing, wrong or expired. The name is misleading: “unauthorized” here means “not authenticated”. If the server knows you but you are not allowed, the code is 403.',
      'A 401 must have the WWW-Authenticate header, which says how to sign in. Many APIs forget it. Most clients cope, but it breaks the standard.',
      'With the value “Basic”, browsers open their own login window. APIs for web pages often use “Bearer” to avoid that.',
    ],
    useWhen: ['The request has no credentials, and the address needs them.', 'The token has expired, was withdrawn or is not valid.'],
    avoidWhen: ['The credentials are right but the rights are missing. Use 403.', 'A person opens a page in the browser. Redirect to the login page instead.'],
    causes: ['The Authorization header is missing.', 'The access token has expired.', 'A redirect to another host removed the header.', 'The word “Bearer” before the token is missing.', 'The clock of a machine is wrong, so that a fresh token seems invalid.'],
    tips: {
      client: ['Check that the header really leaves your program, and that it has the form “Authorization: Bearer” and then the token.', 'Read WWW-Authenticate. It often says whether the token has expired or is wrong.', 'Get a new token once, and repeat the request once. If it fails again, stop, or you may lock the account.'],
      server: ['Always send WWW-Authenticate.', 'Do not say whether the name or the password was wrong. That would help attackers.', 'If the header gets lost, check the reverse proxy. Some setups do not pass on Authorization.'],
    },
    example: {
      request: `GET /v1/me HTTP/1.1
Host: api.example.com
Authorization: Bearer expired-example-token`,
      response: `HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="api", error="invalid_token", error_description="The token has expired"
Content-Type: application/json
Content-Length: 75

{"error":"invalid_token","message":"The token has expired. Get a new one."}`,
    },
    headers: [
      { name: 'WWW-Authenticate', required: true, why: 'Required. It names the way to sign in, and can say what was wrong with a token.' },
      { name: 'Authorization', why: 'In the request, it carries the credentials.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with new or corrected credentials. The same ones will fail again.',
    confused: [[400, '400 means that the request itself is wrong; 401 means that only the proof of who you are is missing or bad.']],
  },
  {
    code: 402,
    name: 'Payment Required',
    kind: 'official',
    aka: [],
    words: ['pay', 'billing', 'credit used up', 'subscription expired', 'card declined', 'quota'],
    source: { document: 'RFC 9110', section: '15.5.3', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.3' },
    short: 'Reserved by the standard. In practice: something has to be paid first.',
    explanation: [
      'The standard keeps the number for later and does not say what it means. No common way to pay was ever defined for it.',
      'Many services use it anyway: when the subscription has ended, the credit is used up or a card was refused. What exactly it means, only the documentation of the service can tell.',
    ],
    useWhen: ['Your paid API stops because of money, and your documentation explains the code.'],
    avoidWhen: ['The customer sends too many requests in a short time. Use 429.', 'You want a meaning that every client understands. Use 403 with a clear message.'],
    causes: ['The subscription or the free trial has ended.', 'The prepaid credit is used up.', 'A bank refused the payment.'],
    tips: {
      client: ['Read the message, and check the account and the payment method.'],
      server: ['Say what is missing and where to pay. Add a code for programs, such as “credit_used_up”.'],
    },
    example: {
      request: `POST /v1/messages HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token
Content-Type: application/json
Content-Length: 28

{"to":"team","text":"Hello"}`,
      response: `HTTP/1.1 402 Payment Required
Content-Type: application/json
Content-Length: 120

{"error":"credit_used_up","message":"Add credit to send more messages.","billing_url":"https://app.example.com/billing"}`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only after the payment problem is solved.',
    confused: [],
  },
  {
    code: 403,
    name: 'Forbidden',
    kind: 'official',
    common: true,
    aka: [],
    words: ['access denied', 'no permission', 'not allowed', 'blocked', 'missing rights', 'permission denied'],
    source: { document: 'RFC 9110', section: '15.5.4', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.4' },
    short: 'The server understood the request but refuses it. You are not allowed to do this.',
    explanation: [
      'Signing in again with the same account does not help. The account lacks a right, or the server blocks the request for another reason: the country, the IP address or a security rule.',
      'A 403 often tells the client that something is there. Services with private content therefore often answer 404 instead, so that strangers learn nothing. The standard allows this.',
      'The answer often does not come from the application. Firewalls and web servers send 403 too. Web servers do it when they may not read a file, or when a folder has no start page.',
    ],
    useWhen: ['You know who is asking, and this user may not do it.', 'A rule forbids the request for everybody, for example from outside the company.'],
    avoidWhen: ['The credentials are missing or have expired. Use 401.', 'Strangers must not learn that the thing exists. Use 404.', 'The method is wrong for this address. Use 405.'],
    causes: ['The account or the token lacks a role or a scope.', 'A firewall takes the request for an attack or for a bot.', 'The web server may not read the file.', 'The folder has no start page, and listing files is switched off.', 'The token against forged requests (CSRF) is missing.'],
    tips: {
      client: ['Check which rights the token has, and compare them with the documentation.', 'If the body is HTML and not in the format of the API, a firewall probably answered. Try from another network, or send a proper User-Agent.'],
      server: ['Look first for the part that refused: firewall, web server or application.', 'Name the missing right in the answer, if the user may know it.', 'On IIS, the log shows a more exact number, such as 403.14 for a folder without a start page.'],
    },
    example: {
      request: `DELETE /v1/users/7 HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 403 Forbidden
Content-Type: application/json
Content-Length: 85

{"error":"missing_right","message":"You need the right \\"users:delete\\" to do this."}`,
    },
    headers: [
      { name: 'Authorization', why: 'In the request, it tells the server who asks. The credentials may be fine but the rights not enough, or something else refused the request.' },
      { name: 'WWW-Authenticate', why: 'Optional here. For OAuth tokens it can say “insufficient_scope” and name the scope that is needed.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'No. First the rights or the credentials must change.',
    confused: [
      [401, '401 means “I don’t know who you are”; 403 means “I may know you, but you can’t do this”.'],
      [402, '402 says that money is missing; 403 says that permission is missing.'],
    ],
  },
  {
    code: 404,
    name: 'Not Found',
    kind: 'official',
    common: true,
    aka: [],
    words: ['page not found', 'missing page', 'does not exist', 'broken link', 'dead link', 'wrong url', 'no such record'],
    source: { document: 'RFC 9110', section: '15.5.5', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5' },
    short: 'There is nothing at this address, or the server does not want to say.',
    explanation: [
      'The server answers, so it is running. But it has nothing for this address: the path is wrong, the record was deleted, or it never existed. A 404 does not say whether that will change.',
      'Sometimes a 404 is a polite lie. If you may not see something, the server can say 404 instead of 403, so that you do not learn that it exists. So if you are sure that the address is right, check your rights too.',
      'In an API, a 404 can mean two things: the path does not exist, or the record with this ID does not. A clear message in the body tells them apart.',
    ],
    useWhen: ['No page or endpoint has this address.', 'The address has an ID, and there is no such record.', 'You want to hide that something exists from people who may not see it.'],
    avoidWhen: ['A search or a filter finds nothing. Return 200 with an empty list.', 'You removed something for good and want to say so. Use 410.', 'The address exists, but not for this method. Use 405.'],
    causes: ['A typo in the address, or upper case where lower case is needed.', 'The page or the record was deleted or renamed.', 'The version is missing in the path, such as /v1.', 'The request goes to the wrong host, for example test instead of production.', 'You are not signed in, or your account may not see the thing.'],
    tips: {
      client: ['Compare the address with the documentation, letter by letter, including the slash at the end.', 'Test an address that surely works, on the same host. Then you know whether the host or the path is wrong.', 'Check the account and its rights. The server may hide something from you.'],
      server: ['If only links inside your single-page app fail after a reload, let the web server send the start page for unknown paths.', 'Redirect old addresses with 301 or 308 when you rename things.', 'Look in the log for the path that really arrived. A proxy may have cut or changed it.'],
    },
    example: {
      request: `GET /v1/products/9999 HTTP/1.1
Host: api.example.com
Accept: application/json`,
      response: `HTTP/1.1 404 Not Found
Content-Type: application/json
Content-Length: 79

{"error":"product_not_found","message":"There is no product with the ID 9999."}`,
    },
    headers: [
      { name: 'Cache-Control', why: 'Without it, caches may keep the 404 for a while, even after the page exists. A short time avoids that.' },
      { name: 'Content-Type', why: 'An API should send its errors in its usual format, not as an HTML page.' },
    ],
    cacheable: true,
    caching: 'Yes. A cache may keep it for a time that it chooses itself, if there are no explicit headers.',
    retry: 'Usually not. It can help shortly after something was created, if the system needs a moment to show it everywhere.',
    confused: [
      [403, '403 admits that something is there but closed; 404 says that nothing is there, and is sometimes used to hide a 403.'],
      [400, '400 means that the server could not make sense of the request; 404 means that it understood the address but has nothing there.'],
    ],
  },
  {
    code: 405,
    name: 'Method Not Allowed',
    kind: 'official',
    common: true,
    aka: [],
    words: ['wrong method', 'get instead of post', 'post not allowed', 'wrong verb', 'put not allowed'],
    source: { document: 'RFC 9110', section: '15.5.6', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.6' },
    short: 'The address exists, but not for this method, for example POST instead of GET.',
    explanation: [
      'The server knows the address and the method, but the two do not go together. Typical is a POST to an address that can only be read.',
      'The answer must have an Allow header with the methods that work. Read it first, because it often solves the problem.',
      'Many frameworks answer 404 instead, because their router looks for the pair of method and path. That is not wrong for hidden things, but it sends people looking for a typo that is not there.',
    ],
    useWhen: ['The address exists, but this method makes no sense there.', 'A thing is read-only, and somebody wants to change it.'],
    avoidWhen: ['This user may not use the method, but others may. Use 403.', 'Your server does not know the method at all. Use 501.'],
    causes: ['The client sent GET instead of POST, or the other way around.', 'A redirect turned a POST into a GET.', 'The web server does not pass PUT or DELETE to the application.', 'A form points to a page that is only a file.', 'A slash at the end leads to another route.'],
    tips: {
      client: ['Read the Allow header.', 'If you sent POST but the log shows GET, look for a 301 or 302 on the way.'],
      server: ['Send Allow with the real list. Most frameworks can do it.', 'If the application never sees the request, check the web server. On IIS, for example, a WebDAV module can take PUT and DELETE.', 'Answer OPTIONS if pages from another origin call the address with PUT, DELETE or a JSON body. Browsers check such requests first (a preflight). A simple GET does not need it.'],
    },
    example: {
      request: `DELETE /v1/reports/2025 HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 405 Method Not Allowed
Allow: GET, HEAD
Content-Type: application/json
Content-Length: 65

{"error":"method_not_allowed","message":"Reports are read-only."}`,
    },
    headers: [
      { name: 'Allow', required: true, why: 'Required. It lists the methods that work at this address.' },
      { name: 'Cache-Control', why: 'Caches may keep a 405, although in practice they store answers to GET and HEAD only.' },
    ],
    cacheable: true,
    caching: 'Yes by the standard. In practice it matters little, because most caches only store answers to GET and HEAD.',
    retry: 'No. Use one of the methods from Allow.',
    confused: [
      [403, '403 is about the user, who may not do this; 405 is about the address, which offers this method to nobody.'],
      [404, '404 means that there is nothing at the address; 405 means that something is there, but not for this method.'],
    ],
  },
  {
    code: 406,
    name: 'Not Acceptable',
    kind: 'official',
    aka: [],
    words: ['accept header', 'format not available', 'content negotiation', 'wrong format requested'],
    source: { document: 'RFC 9110', section: '15.5.7', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.7' },
    short: 'The server can’t answer in a format that the client accepts.',
    explanation: [
      'The client says in Accept, Accept-Language or Accept-Encoding what it can read. If the server has nothing that fits, it can answer 406 and list what it has.',
      'The server may also ignore the wish and send its usual format with 200. Many do, because an answer in the wrong format is often more useful than none.',
    ],
    useWhen: ['The client asks only for a format that you do not have, and any other format would break it.'],
    avoidWhen: ['The body that the client sent has the wrong format. That is 415.', 'You have only one format, and most clients can use it. Send it with 200.'],
    causes: ['Accept asks for XML, but the API speaks only JSON.', 'Accept names a version of the API that no longer exists.', 'A security module on the web server dislikes the request and uses this code.'],
    tips: {
      client: ['Send “Accept: */*” as a test. If that works, your header was too strict.'],
      server: ['List the formats that you offer in the body.', 'If your code never sees the request, look at the security rules of the web server.'],
    },
    example: {
      request: `GET /v1/products/42 HTTP/1.1
Host: api.example.com
Accept: application/xml`,
      response: `HTTP/1.1 406 Not Acceptable
Content-Type: application/json
Content-Length: 76

{"error":"format_not_available","available":["application/json","text/csv"]}`,
    },
    headers: [
      { name: 'Accept', why: 'In the request, it lists the formats that the client can read.' },
      { name: 'Vary', why: 'If the answer depends on Accept, Vary tells caches so.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with another Accept header.',
    confused: [],
  },
  {
    code: 407,
    name: 'Proxy Authentication Required',
    kind: 'official',
    aka: [],
    words: ['proxy login', 'proxy password', 'company proxy', 'corporate proxy'],
    source: { document: 'RFC 9110', section: '15.5.8', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.8' },
    short: 'The proxy between you and the server wants you to sign in first.',
    explanation: [
      'The request never reached the server. A proxy, usually in a company network, stopped it and asks for its own credentials.',
      'It works like 401 with other headers: the proxy sends Proxy-Authenticate, and the client answers with Proxy-Authorization.',
    ],
    useWhen: ['You run a proxy, and only known users may use it.'],
    avoidWhen: ['You are the server itself, or a reverse proxy in front of it. Use 401.'],
    causes: ['A program does not know the name and password for the company proxy.', 'The password for the network was changed.', 'A tool ignores the proxy settings of the system.'],
    tips: {
      client: ['Set the proxy and its credentials in the program or in the variables HTTP_PROXY and HTTPS_PROXY.', 'Ask your administrator whether the address can be reached without the proxy.'],
      server: ['You cannot fix it on the target server, because the request never arrives there.', 'As the operator of the proxy, always send Proxy-Authenticate.'],
    },
    example: {
      request: `CONNECT api.example.com:443 HTTP/1.1
Host: api.example.com:443`,
      response: `HTTP/1.1 407 Proxy Authentication Required
Proxy-Authenticate: Basic realm="Office network"
Content-Type: text/plain
Content-Length: 28

Please sign in to the proxy.`,
      note: 'For https addresses, the client first asks the proxy for a tunnel with CONNECT.',
    },
    headers: [
      { name: 'Proxy-Authenticate', required: true, why: 'Required. It says how to sign in to the proxy.' },
      { name: 'Proxy-Authorization', why: 'In the next request, it carries the credentials for the proxy.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with credentials for the proxy.',
    confused: [[401, '401 comes from the server and asks for its login; 407 comes from a proxy on the way and asks for the proxy’s login.']],
  },
  {
    code: 408,
    name: 'Request Timeout',
    kind: 'official',
    aka: ['Request Time-out'],
    words: ['client too slow', 'timed out', 'idle connection', 'slow upload'],
    source: { document: 'RFC 9110', section: '15.5.9', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.9' },
    short: 'The client took too long to send its request.',
    explanation: [
      'The server waited for the whole request and gave up. The slow part was the client or its network, not the server.',
      'Some servers also send a 408 when they close a connection that was open but not used. Then nothing is wrong, and the client can send its request on a new connection.',
      'Some services use 408 when their own work takes too long. That is not its meaning; 503 or 504 would fit.',
    ],
    useWhen: ['The client started a request but did not finish it in time.'],
    avoidWhen: ['Your own code or your database is too slow. Use 503, or 504 in a gateway.'],
    causes: ['A bad mobile connection.', 'A large upload over a slow line.', 'Content-Length is larger than the body, so the server waits for bytes that never come.'],
    tips: {
      client: ['Repeat the request on a new connection.', 'Check that Content-Length matches the body.', 'Send large files in parts.'],
      server: ['Allow more time for uploads, but keep a limit. Without one, slow clients can use up all connections.'],
    },
    example: {
      request: `POST /v1/photos HTTP/1.1
Host: api.example.com
Content-Type: application/json
Transfer-Encoding: chunked

e
{"name":"cat"}
0

`,
      response: `HTTP/1.1 408 Request Timeout
Connection: close
Content-Type: application/json
Content-Length: 85

{"error":"request_timeout","message":"The request did not arrive within 30 seconds."}`,
      note: 'The request is shown complete. In this case its end came too late.',
    },
    headers: [{ name: 'Connection', why: 'With “close”, the server says that it will not use this connection any more.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, on a new connection. Since the server never had the whole request, it normally did not act on it. Be careful with POST anyway.',
    confused: [],
  },
  {
    code: 409,
    name: 'Conflict',
    kind: 'official',
    common: true,
    aka: [],
    words: ['already exists', 'duplicate', 'name taken', 'email taken', 'edited by someone else', 'edit conflict'],
    source: { document: 'RFC 9110', section: '15.5.10', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.10' },
    short: 'The request does not fit the current state of the data.',
    explanation: [
      'The request is correct in itself, but it clashes with what is stored now. Somebody took the user name before you, or changed the document while you were editing it.',
      'The client can usually solve it: load the current state, decide again, and send a new request. The answer should say what clashes.',
      'APIs use the code for many kinds of clash, also for steps in the wrong order, such as canceling an order that was already sent.',
    ],
    useWhen: ['Something with this name or key already exists.', 'Two people changed the same record.', 'The state does not allow the step, for example paying an order that is already paid.'],
    avoidWhen: ['The client sent If-Match, and the version is no longer current. That is 412.', 'The value is wrong in any state, such as a negative price. Use 422 or 400.'],
    causes: ['An account with this email address already exists.', 'A client sent the same request twice.', 'Two processes change the same record at the same time.', 'Something cannot be deleted because other things depend on it.'],
    tips: {
      client: ['Load the current state, and compare it with yours before you send again.', 'After a repeated POST, a 409 can mean that the first try worked. Check whether the record is there.'],
      server: ['Name the thing that clashes, and give its ID or address if the user may see it.', 'Let the database enforce unique values. A check in the code alone fails when two requests come at once.'],
    },
    example: {
      request: `POST /v1/users HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 44

{"username":"sam","email":"sam@example.com"}`,
      response: `HTTP/1.1 409 Conflict
Content-Type: application/json
Content-Length: 98

{"error":"username_taken","message":"The user name \\"sam\\" is already in use.","field":"username"}`,
    },
    headers: [
      { name: 'ETag', why: 'It names the version of a record. With it, clients can notice changes by others before they overwrite them.' },
      { name: 'Content-Type', why: 'The body should explain the conflict in the usual error format, so that a program can react.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. Load the current state and solve the conflict first.',
    confused: [[400, '400 is wrong at any time; 409 is wrong only because of what is stored right now.']],
  },
  {
    code: 410,
    name: 'Gone',
    kind: 'official',
    common: true,
    aka: [],
    words: ['removed for good', 'deleted', 'deleted forever', 'no longer available', 'old api version', 'link expired'],
    source: { document: 'RFC 9110', section: '15.5.11', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.11' },
    short: 'It was here once, but it was removed for good.',
    explanation: [
      'A 410 is a 404 that knows more. The server remembers that something was here, that it was taken away on purpose, and that it will not come back.',
      'It tells others to clean up: remove the link, the bookmark or the old version from your code. Nobody has to use the code, and nobody has to remember deleted things forever. A 404 is never wrong.',
      'APIs use it for versions that were switched off, and for links that worked only for some days.',
    ],
    useWhen: ['You switched off an old version of an API.', 'An offer or a download link has ended, and you know it.', 'You want search engines and feed readers to forget an address.'],
    avoidWhen: ['It moved to another address. Use 301 or 308.', 'You are not sure whether it ever existed or will return. Use 404.'],
    causes: ['The API version in the address was switched off.', 'An invitation or a download link has expired.', 'The owner deleted the content.'],
    tips: {
      client: ['Remove the address from your code, your list or your bookmarks.', 'Read the message. It often names the new version.'],
      server: ['Say what to use instead.', 'Announce the end of an API version early. A sudden 410 breaks every client at once.'],
    },
    example: {
      request: `GET /v1/products HTTP/1.1
Host: api.example.com`,
      response: `HTTP/1.1 410 Gone
Content-Type: application/json
Content-Length: 134

{"error":"version_removed","message":"Version 1 ended on 30 June 2026. Please use /v2/products.","docs":"https://docs.example.com/v2"}`,
    },
    headers: [
      { name: 'Cache-Control', why: 'Caches may keep a 410. Set a time, in case you change your mind.' },
      { name: 'Link', why: 'It can point to the documentation or to the new version, in a form that programs understand.' },
    ],
    cacheable: true,
    caching: 'Yes. A cache may keep it for a time that it chooses itself, if there are no explicit headers.',
    retry: 'No. It is meant to be final.',
    confused: [[404, '404 leaves open whether something was or will be there; 410 says that it was there and will not return.']],
  },
  {
    code: 411,
    name: 'Length Required',
    kind: 'official',
    aka: [],
    words: ['content-length missing', 'chunked not supported', 'no length'],
    source: { document: 'RFC 9110', section: '15.5.12', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.12' },
    short: 'The server wants to know the length of the body before it arrives.',
    explanation: [
      'The request has a body but no Content-Length. Usually the client sends it in chunks, because it does not know the length yet. That is correct HTTP, but this server does not want it.',
      'Typical are gateways that must tell the next system the length, and storage services that check the size first.',
    ],
    useWhen: ['You need the length before you accept the body, for example to check a limit.'],
    avoidWhen: ['You can read the body in chunks. Then accept it, and stop with 413 if it gets too long.'],
    causes: ['The client sends a stream, and its library uses chunks.', 'A POST without a body has no “Content-Length: 0”.', 'A script builds the request by hand and forgets the header.'],
    tips: {
      client: ['Load the body into memory or a file first, so that your library knows the length.', 'For a POST without a body, send “Content-Length: 0”.'],
      server: ['Check whether the proxy in front of you insists on the length, not your own code.'],
    },
    example: {
      request: `POST /v1/imports HTTP/1.1
Host: api.example.com
Content-Type: text/csv
Transfer-Encoding: chunked

7
id,name
7

1,Lamp
0

`,
      response: `HTTP/1.1 411 Length Required
Content-Type: application/json
Content-Length: 84

{"error":"length_required","message":"Send the size of the file in Content-Length."}`,
    },
    headers: [
      { name: 'Content-Length', why: 'In the request, it says how many bytes the body has. It is what is missing here.' },
      { name: 'Transfer-Encoding', why: 'In the request, “chunked” is the usual reason why there is no length.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after you add a correct Content-Length.',
    confused: [[400, '400 is the general code for a wrong request; 411 says exactly that the length of the body is missing.']],
  },
  {
    code: 412,
    name: 'Precondition Failed',
    kind: 'official',
    common: true,
    aka: [],
    words: ['if-match', 'version changed', 'optimistic locking', 'etag mismatch', 'lost update', 'stale version'],
    source: { document: 'RFC 9110', section: '15.5.13', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.13' },
    short: 'The request had a condition, and the condition is not true.',
    explanation: [
      'The client can tie a change to a condition, such as “save this only if nobody changed it since I loaded it”. It sends the ETag of its version in If-Match. If another version is stored now, the server answers 412 and changes nothing.',
      'This protects against lost updates: two people load the same record, and the second to save would erase the work of the first without knowing it.',
      'The other direction works too. “If-None-Match: *” means “create this only if nothing is there yet”.',
    ],
    useWhen: ['If-Match does not have the ETag of the current version.', 'A request to create something has “If-None-Match: *”, and it already exists.'],
    avoidWhen: ['The request had no condition. Use 409 for a conflict that you found yourself.', 'A GET with If-None-Match finds nothing new. Use 304.'],
    causes: ['Somebody else saved the record in the meantime.', 'The client uses an old ETag, for example after its own last change.', 'A server or proxy changes the ETag, for example when it compresses the answer.'],
    tips: {
      client: ['Load the record again, apply your change to the new version, and send it with the new ETag.', 'After each successful change, store the new ETag from the answer.', 'Send the ETag exactly as you got it, with its quotes.'],
      server: ['If-Match needs strong ETags. One that starts with W/ never matches there.', 'Send the new ETag after a change, so that clients can go on without loading again.'],
    },
    example: {
      request: `PUT /v1/articles/7 HTTP/1.1
Host: api.example.com
If-Match: "a7-v3"
Content-Type: application/json
Content-Length: 52

{"title":"Opening hours","text":"Open from 9 to 5."}`,
      response: `HTTP/1.1 412 Precondition Failed
Content-Type: application/json
Content-Length: 95

{"error":"version_changed","message":"The article was changed in the meantime. Load it again."}`,
    },
    headers: [
      { name: 'If-Match', why: 'In the request, it says which version the client wants to change.' },
      { name: 'If-None-Match', why: 'In the request, the value “*” means “only if nothing is there yet”.' },
      { name: 'If-Unmodified-Since', why: 'In the request, it is a condition by date. It is less exact than If-Match.' },
      { name: 'ETag', why: 'It names each version. The client gets it when it loads the record.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not unchanged. Load the current version and send the change with its ETag.',
    confused: [
      [409, '409 is a conflict that the server found itself; 412 is the answer to a condition that the client had sent.'],
      [304, 'Both answer a condition: 304 says to a GET that nothing is new, 412 stops a change because its condition is false.'],
    ],
  },
  {
    code: 413,
    name: 'Content Too Large',
    kind: 'official',
    common: true,
    aka: ['Payload Too Large', 'Request Entity Too Large'],
    words: ['file too big', 'upload too large', 'body too large', 'upload limit', 'max body size'],
    source: { document: 'RFC 9110', section: '15.5.14', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.14' },
    short: 'The body is larger than the server allows.',
    explanation: [
      'Every server has a limit for the body, to protect its memory and its disk. If a file or a JSON text is larger, it answers 413.',
      'Often it is not the application that refuses, but something in front of it. nginx, for example, allows only 1 MB unless you change it. All limits on the way must fit.',
      'The server may close the connection while the client is still sending. Many clients then report a broken connection, and you never see the 413.',
    ],
    useWhen: ['The body is larger than your limit.', 'Content-Length already shows that it will be.'],
    avoidWhen: ['The address is too long. Use 414.', 'The headers are too large. Use 431.', 'The disk of the server is full. Use 507 or 500.'],
    causes: ['A photo or a video is larger than the upload limit.', 'The web server or proxy has a lower limit than the application.', 'A client sends thousands of records in one request.', 'Files in JSON as Base64 become a third larger.'],
    tips: {
      client: ['Make the file smaller, or compress it.', 'Send large amounts in parts, or use a special upload address if the API has one.', 'If the connection breaks during an upload, suspect a limit too.'],
      server: ['Check each limit on the way: load balancer, web server (nginx: client_max_body_size), framework.', 'Write the limit into the error message and into the documentation.', 'On IIS, a body that is too large may appear as 404.13 instead.'],
    },
    example: {
      request: `POST /v1/avatars HTTP/1.1
Host: api.example.com
Content-Type: image/png
Content-Length: 9437184
Expect: 100-continue`,
      response: `HTTP/1.1 413 Content Too Large
Connection: close
Content-Type: application/json
Content-Length: 96

{"error":"file_too_large","message":"The file has 9 MB. The limit is 5 MB.","max_bytes":5242880}`,
      note: 'The client waits with “Expect: 100-continue”, so the 9 MB are never sent.',
    },
    headers: [
      { name: 'Content-Length', why: 'In the request, it lets the server refuse the body before it arrives.' },
      { name: 'Retry-After', why: 'Only if the limit is temporary. It says when to try again.' },
      { name: 'Expect', why: 'In the request, “100-continue” lets the client ask first and save a useless upload.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not with the same body, unless Retry-After says that the limit is temporary.',
    confused: [],
  },
  {
    code: 414,
    name: 'URI Too Long',
    kind: 'official',
    aka: ['Request-URI Too Long', 'Request-URI Too Large'],
    words: ['url too long', 'query too long', 'long address', 'too many parameters'],
    source: { document: 'RFC 9110', section: '15.5.15', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.15' },
    short: 'The address is longer than the server is willing to read.',
    explanation: [
      'HTTP itself sets no limit for the length of an address, but each server does. Around 8,000 characters is a usual size; nginx, for example, allows 8 KB for the first line of a request.',
      'It is almost always a sign that data was put into the address that belongs into a body. The other typical reason is a redirect that makes the address longer each time.',
    ],
    useWhen: ['The address is longer than your limit.'],
    avoidWhen: ['The headers or cookies are too large. Use 431.', 'The body is too large. Use 413.'],
    causes: ['A form sends a lot of text with GET instead of POST.', 'A filter puts hundreds of IDs into the query.', 'A redirect to the login page adds the old address again and again.'],
    tips: {
      client: ['Send the data in the body of a POST.', 'Look at the address itself. Repeated parts point to a redirect loop.'],
      server: ['Offer a search by POST, or by the newer method QUERY, for long filters.', 'Raise the limit of the web server only if you really need it.'],
    },
    example: {
      request: `GET /v1/products?ids=1001,1002,1003,1004,1005,1006,1007,1008,1009,1010 HTTP/1.1
Host: api.example.com`,
      response: `HTTP/1.1 414 URI Too Long
Content-Type: application/json
Content-Length: 85

{"error":"address_too_long","message":"Use POST /v1/products/search for long lists."}`,
      note: 'Shortened. A real address of this kind has thousands of characters.',
    },
    headers: [],
    cacheable: true,
    caching: 'Yes. A cache may keep it for a time that it chooses itself, if there are no explicit headers.',
    retry: 'No. Make the address shorter.',
    confused: [[413, '413 is about the body of the request; 414 is about its address.']],
  },
  {
    code: 415,
    name: 'Unsupported Media Type',
    kind: 'official',
    common: true,
    aka: [],
    words: ['wrong content-type', 'content type not supported', 'missing content type', 'file type not allowed'],
    source: { document: 'RFC 9110', section: '15.5.16', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.16' },
    short: 'The server does not accept a body in this format.',
    explanation: [
      'The server decides by the Content-Type header, sometimes also by the body itself. If it cannot read the format at this address, it answers 415.',
      'Very often the body is fine and only the header is wrong or missing. Many tools send form data by default, while the API expects “application/json”.',
      'An unknown compression is the same error. If the client sends the body with gzip and the server cannot read it, 415 fits, together with Accept-Encoding.',
    ],
    useWhen: ['The Content-Type is one that you do not support here.', 'The body is compressed in a way that you cannot read.'],
    avoidWhen: ['The type is right, but the JSON is broken. Use 400.', 'The JSON is right, but its values are not. Use 422 or 400.', 'The client wants an answer in a format that you don’t have. Use 406.'],
    causes: ['The Content-Type header is missing.', 'The tool sends “application/x-www-form-urlencoded” by default.', 'A file upload does not use “multipart/form-data”.', 'Somebody uploads a file of a kind that is not allowed.'],
    tips: {
      client: ['Set “Content-Type: application/json” if you send JSON. With curl, use --json or add the header with -H.', 'For file uploads in the browser, do not set the header yourself. The browser must add the boundary between the parts.'],
      server: ['Send Accept with the types that you support.', 'Accept a type with parameters too, such as “application/json; charset=utf-8”.'],
    },
    example: {
      request: `POST /v1/orders HTTP/1.1
Host: api.example.com
Content-Type: application/x-www-form-urlencoded
Content-Length: 24

product_id=42&quantity=2`,
      response: `HTTP/1.1 415 Unsupported Media Type
Accept: application/json
Content-Type: application/json
Content-Length: 76

{"error":"unsupported_type","message":"Send the order as application/json."}`,
    },
    headers: [
      { name: 'Content-Type', why: 'In the request, it names the format of the body. Here it is wrong or missing.' },
      { name: 'Accept', why: 'In the answer, it lists the formats that would have worked.' },
      { name: 'Accept-Encoding', why: 'In the answer, it lists the compressions that would have worked, if that was the problem.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with another format, or with the right Content-Type.',
    confused: [
      [406, '406 is about the format of the answer that the client wants; 415 is about the format of the body that the client sent.'],
      [400, '400 means that the format is known but the content is broken; 415 means that the format itself is not accepted.'],
    ],
  },
  {
    code: 416,
    name: 'Range Not Satisfiable',
    kind: 'official',
    aka: ['Requested Range Not Satisfiable'],
    words: ['invalid range', 'resume download failed', 'beyond end of file', 'range header'],
    source: { document: 'RFC 9110', section: '15.5.17', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.17' },
    short: 'The client asked for a part of the file that does not exist.',
    explanation: [
      'The Range header starts after the end of the file. That happens when a download is already complete, or when the file has become shorter since the last try.',
      'The answer should have a Content-Range with the real length, so that the client can correct itself. Servers may also refuse a request for very many small ranges this way.',
      'Do not rely on it. Many servers ignore a range that does not fit and send the whole file with 200.',
    ],
    useWhen: ['The first byte that the client wants lies after the end of the file.'],
    avoidWhen: ['The range starts inside the file and ends after it. Send what is there, with 206.'],
    causes: ['The file was already loaded completely, and the tool asks for more.', 'The file on the server was replaced by a shorter one.', 'The client calculated the range wrongly.'],
    tips: {
      client: ['Compare the length in Content-Range with your file. If they are the same, you are done.', 'Otherwise delete the partial file and start again without Range.'],
      server: ['Send “Content-Range: bytes */” followed by the length.'],
    },
    example: {
      request: `GET /logs/app.txt HTTP/1.1
Host: files.example.com
Range: bytes=9000-`,
      response: `HTTP/1.1 416 Range Not Satisfiable
Content-Range: bytes */58
Content-Length: 0`,
    },
    headers: [
      { name: 'Content-Range', why: 'It has the real length of the file, as in “bytes */58”.' },
      { name: 'Range', why: 'In the request, it names the part that the client wants. Here it does not exist.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Not with the same range. Use the length from Content-Range, or load the whole file.',
    confused: [[206, '206 delivers the part that you asked for; 416 says that there is no such part.']],
  },
  {
    code: 417,
    name: 'Expectation Failed',
    kind: 'official',
    aka: [],
    words: ['expect header', '100-continue not supported', 'expect 100-continue'],
    source: { document: 'RFC 9110', section: '15.5.18', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.18' },
    short: 'The server can’t do what the Expect header asks for.',
    explanation: [
      'Only one value of Expect is defined, “100-continue”. With it, a client asks for a signal before it sends the body. A server or proxy that does not support this can answer 417.',
      'Many people meet the code although they never wrote the header. Some HTTP libraries add it on their own when the body is large.',
    ],
    useWhen: ['The Expect header has a value that you do not know.'],
    avoidWhen: ['The value is “100-continue” and you can simply go on. Send a 100, or read the body.'],
    causes: ['An old proxy does not know “Expect: 100-continue”.', 'A library added the header without asking.'],
    tips: {
      client: ['Switch the header off. With curl, send an empty “Expect:” header; in .NET, set Expect100Continue to false.'],
      server: ['Update the proxy, or let it remove the header.'],
    },
    example: {
      request: `POST /v1/imports HTTP/1.1
Host: api.example.com
Content-Type: text/csv
Content-Length: 2097152
Expect: 100-continue`,
      response: `HTTP/1.1 417 Expectation Failed
Content-Type: text/plain
Content-Length: 50

Please send the request without the Expect header.`,
      note: 'The client had not sent the body yet.',
    },
    headers: [{ name: 'Expect', why: 'In the request, it is the reason for the error.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, at once, but without the Expect header.',
    confused: [[100, '100 says “go on, send the body”; 417 says that the server does not support being asked.']],
  },
  {
    code: 418,
    name: 'I\'m a teapot',
    officialName: '(Unused)',
    kind: 'unused',
    aka: [],
    words: ['teapot', 'unused code', 'joke', 'april fools', 'coffee', 'tea'],
    source: { document: 'RFC 9110', section: '15.5.19', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.19' },
    short: 'A joke from 1998: a teapot refuses to make coffee. Officially unused.',
    explanation: [
      'The April Fools’ RFC 2324 invented a protocol for coffee machines. A teapot that should make coffee answers “418 I’m a teapot”.',
      'So many programs built in the joke that the number cannot get a serious meaning now. The official list therefore keeps it reserved.',
      'A few real services send it to requests that they do not want, for example from bots. It has no agreed meaning there.',
    ],
    useWhen: [],
    avoidWhen: ['You mean it seriously. Clients cannot know what it stands for. Use 403 or 429 for unwanted requests.'],
    causes: ['A joke or a hidden extra in a website.', 'A service refuses automatic requests this way.'],
    tips: {
      client: ['If a real service sends it, it probably takes you for a bot. Slow down, and read its rules.'],
      server: ['Keep it for fun and tests.'],
    },
    example: {
      request: `GET /coffee HTTP/1.1
Host: kitchen.example.com`,
      response: `HTTP/1.1 418 I'm a teapot
Content-Type: application/json
Content-Length: 48

{"message":"Short and stout. Try /tea instead."}`,
    },
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'No. A teapot stays a teapot.',
    confused: [],
  },
  {
    code: 421,
    name: 'Misdirected Request',
    kind: 'official',
    aka: [],
    words: ['wrong server', 'sni', 'connection reuse', 'wrong host', 'http2 certificate'],
    source: { document: 'RFC 9110', section: '15.5.20', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.20' },
    short: 'The request came to a server that does not answer for this host.',
    explanation: [
      'With HTTP/2 and HTTP/3, a browser can use one connection for several hosts, if one certificate covers them all. Sometimes the server at the other end is responsible for only one of these hosts. For the others it answers 421.',
      'The client should then open a new connection for that host and ask again. Browsers do it on their own, so visitors rarely notice.',
    ],
    useWhen: ['The request is for a host that is not set up on this server or on this connection.'],
    avoidWhen: ['The host is right but the path is not. Use 404.', 'You are a proxy. Only the server that is responsible, or a gateway for it, may send it.'],
    causes: ['Several sites share a certificate with a wildcard but run on different servers.', 'The host in the TLS handshake is not the host in the request.', 'The settings of a web server became stricter with an update.'],
    tips: {
      client: ['Repeat the request on a new connection.', 'If you set the Host header yourself, make sure that the TLS handshake uses the same name.'],
      server: ['Give each site its own certificate, or set up every host that the certificate covers.', 'Behind a proxy, check which host name the proxy sends in the handshake.'],
    },
    example: {
      request: `GET / HTTP/1.1
Host: shop.example.com`,
      response: `HTTP/1.1 421 Misdirected Request
Content-Type: text/plain
Content-Length: 49

This server does not answer for shop.example.com.`,
    },
    headers: [{ name: 'Host', why: 'In the request, it names the site that is wanted. HTTP/2 and HTTP/3 use “:authority” for it.' }],
    cacheable: false,
    caching: 'No, not without explicit headers. It depends on the connection. The first standard for this code, RFC 7540, still allowed it.',
    retry: 'Yes, on a new connection, with any method. The server has not acted on the request.',
    confused: [[404, '404 means that the right server has nothing at this path; 421 means that this server is not the right one.']],
  },
  {
    code: 422,
    name: 'Unprocessable Content',
    kind: 'official',
    common: true,
    aka: ['Unprocessable Entity'],
    words: ['validation error', 'validation failed', 'invalid value', 'invalid data', 'form errors'],
    source: { document: 'RFC 9110', section: '15.5.21', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.21' },
    short: 'The body can be read, but its content makes no sense for this action.',
    explanation: [
      'The format is right and the JSON is correct, but the values are not usable: an end date before the start date, or an email address without an @.',
      'The code comes from WebDAV and became very popular in APIs. Many web frameworks send it when a check of the input fails.',
      'Some APIs answer 400 in the same case. Neither is wrong. Choose one way and keep to it, so that your clients know what to expect.',
    ],
    useWhen: ['The JSON is valid, but a value breaks a rule.', 'All values are fine on their own but do not fit together.'],
    avoidWhen: ['The JSON itself is broken. Use 400.', 'The format is not supported. Use 415.', 'The value clashes with stored data, such as a name that is taken. Use 409, although many APIs use 422 here too.'],
    causes: ['A required field is empty.', 'A value is too long, too large or not in the list.', 'The API changed its rules, and the client does not know the new ones.'],
    tips: {
      client: ['Show the messages next to the fields. Most APIs send one for each field.', 'Compare names and types with the documentation. Some APIs also refuse fields that they do not know.'],
      server: ['Report all wrong fields at once, each with its name, a code and a message.', 'Write the messages so that they do not repeat secret input, such as passwords.'],
    },
    example: {
      request: `POST /v1/bookings HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 49

{"room":12,"from":"2026-08-10","to":"2026-08-03"}`,
      response: `HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json
Content-Length: 142

{"title":"The booking has mistakes","status":422,"errors":[{"field":"to","code":"before_start","message":"The end must be after the start."}]}`,
    },
    headers: [
      { name: 'Content-Type', why: 'In the answer, “application/problem+json” is a standard format for errors, to which you can add your own fields.' },
      { name: 'Accept', why: 'In the request. Some frameworks send errors as JSON only if the client asks for JSON here, and redirect otherwise.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'No. Correct the values first.',
    confused: [
      [400, '400 fits when the server cannot read the request; 422 fits when it can, but the values are wrong. Many APIs use 400 for both.'],
      [409, '422 is wrong whatever is stored; 409 is a clash with what is stored now.'],
      [415, '415 stops at the format of the body; 422 comes later, when the format is fine but the values are not.'],
    ],
  },
  {
    code: 423,
    name: 'Locked',
    kind: 'official',
    aka: [],
    words: ['file locked', 'webdav lock', 'in use', 'being edited', 'account locked'],
    source: { document: 'RFC 4918', section: '11.3', url: 'https://www.rfc-editor.org/rfc/rfc4918.html#section-11.3' },
    short: 'Somebody has locked this, so it can’t be changed now.',
    explanation: [
      'In WebDAV, a user can lock a file while editing it. Whoever wants to change it without the key of the lock, the lock token, gets a 423.',
      'Other APIs borrow the code for records that are being edited or accounts that are blocked. Then only their documentation says how the lock ends.',
    ],
    useWhen: ['A WebDAV file is locked, and the request does not have its lock token.', 'Your API has real locks, and you describe them.'],
    avoidWhen: ['Two changes clash without a lock. Use 409 or 412.', 'The user lacks a right. Use 403.'],
    causes: ['Another person has the document open in an office program.', 'A program crashed and left its lock behind.'],
    tips: {
      client: ['Wait until the other person is done, or ask for the lock to be removed.', 'If the lock is yours, send its token in the If header.'],
      server: ['Give locks a time limit, so that a crash does not block a file forever.', 'Say who holds the lock, if the user may know it.'],
    },
    example: {
      request: `PUT /plans/budget.txt HTTP/1.1
Host: files.example.com
Content-Type: text/plain
Content-Length: 16

New budget: 1200`,
      response: `HTTP/1.1 423 Locked
Content-Type: application/xml; charset=utf-8
Content-Length: 156

<?xml version="1.0" encoding="utf-8"?>
<d:error xmlns:d="DAV:"><d:lock-token-submitted><d:href>/plans/budget.txt</d:href></d:lock-token-submitted></d:error>`,
    },
    headers: [
      { name: 'If', why: 'In a WebDAV request, it carries the lock token.' },
      { name: 'Lock-Token', why: 'WebDAV sends the token here when a lock is made, and the client uses it to unlock.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, but only after the lock has ended, or with the lock token.',
    confused: [[409, '409 is a clash of data; 423 is a lock that somebody set on purpose.']],
  },
  {
    code: 424,
    name: 'Failed Dependency',
    kind: 'official',
    aka: [],
    words: ['earlier step failed', 'webdav', 'batch failed', 'depends on another'],
    source: { document: 'RFC 4918', section: '11.4', url: 'https://www.rfc-editor.org/rfc/rfc4918.html#section-11.4' },
    short: 'This part was not done because another part, which it needs, failed.',
    explanation: [
      'Some requests have several steps that must all work or none. If one step fails, the others are marked 424: nothing was wrong with them, but they were not done either.',
      'It normally stands inside the list of a 207. Some APIs also send it as a status of their own when another service failed. For that, 502 or 503 is clearer.',
    ],
    useWhen: ['A step in a group was skipped because an earlier step failed.'],
    avoidWhen: ['A service behind yours failed. Use 502, 503 or 504.'],
    causes: ['One property in a WebDAV PROPPATCH could not be set, so none was.', 'One entry of a bulk request failed, and the rest depended on it.'],
    tips: {
      client: ['Look for the entry that has another error. Correct that one, and send all of them again.'],
      server: ['Give the real reason to the step that failed, and 424 only to the others.'],
    },
    example: {
      request: `POST /v1/batch HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 79

{"steps":[{"id":"a","create":"folder"},{"id":"b","needs":"a","create":"file"}]}`,
      response: `HTTP/1.1 207 Multi-Status
Content-Type: application/json
Content-Length: 109

{"results":[{"id":"a","status":403,"error":"missing_right"},{"id":"b","status":424,"error":"step_a_failed"}]}`,
      note: 'The status line says 207. The 424 stands inside, for the step that was skipped.',
    },
    sends: 207,
    headers: [],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, after the step that failed first has been corrected.',
    confused: [[207, '207 is the frame that holds many results; 424 is one result inside it, for a step that was skipped.']],
  },
  {
    code: 425,
    name: 'Too Early',
    kind: 'official',
    aka: [],
    words: ['0-rtt', 'early data', 'tls 1.3', 'replay attack'],
    source: { document: 'RFC 8470', section: '5.2', url: 'https://www.rfc-editor.org/rfc/rfc8470.html#section-5.2' },
    short: 'The request came so early in the connection that an attacker could have repeated it.',
    explanation: [
      'With TLS 1.3, a client that has visited before can send its first request at once, before the secure connection is complete. This saves time (“0-RTT”), but an attacker could copy this data and send it a second time.',
      'For a request where that would be harmful, such as a payment, the server answers 425. The client sends it again when the connection is complete. Browsers do that on their own.',
    ],
    useWhen: ['The request came as early data, or has “Early-Data: 1”, and doing it twice would do harm.'],
    avoidWhen: ['The client is simply sending too often. Use 429.', 'The request did not come as early data. Then the client cannot do better on a second try.'],
    causes: ['A content delivery network passes on early data, and the server behind it is careful.'],
    tips: {
      client: ['Send the request again after the handshake. If your library does not do it, switch early data off.'],
      server: ['Allow early data only for requests that change nothing.', 'Look for the header “Early-Data: 1”, which the proxy in front of you adds.'],
    },
    example: {
      request: `POST /v1/payments HTTP/1.1
Host: api.example.com
Early-Data: 1
Content-Type: application/json
Content-Length: 31

{"order":9001,"amount":"49.80"}`,
      response: `HTTP/1.1 425 Too Early
Content-Length: 0`,
      note: 'The proxy in front of the server added “Early-Data: 1”.',
    },
    headers: [{ name: 'Early-Data', why: 'In the request, “1” says that it came before the secure connection was complete.' }],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Yes, at once, but only after the secure connection is complete.',
    confused: [],
  },
  {
    code: 426,
    name: 'Upgrade Required',
    kind: 'official',
    aka: [],
    words: ['newer protocol', 'websocket required', 'upgrade http version', 'update protocol'],
    source: { document: 'RFC 9110', section: '15.5.22', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.22' },
    short: 'The server wants another protocol for this, for example WebSocket.',
    explanation: [
      'The server does not answer with the protocol that the client uses. The Upgrade header must name the protocol that it wants.',
      'You often meet it when you open a WebSocket address in the browser or with a normal GET. Some services also use it to say “your app is too old, please update”, which is not what the standard means.',
    ],
    useWhen: ['The address works only with another protocol, and you name it in Upgrade.'],
    avoidWhen: ['The client should use HTTPS. A redirect with 301 or 308 is what clients understand.', 'The user should install a new version of your app. Use 400 or 403 with a clear message.'],
    causes: ['A normal request went to a WebSocket address.', 'A proxy removed the Upgrade header on the way.', 'A server no longer accepts an old HTTP version.'],
    tips: {
      client: ['Use a WebSocket client for a WebSocket address.', 'If you did that, look for a proxy that removes Upgrade.'],
      server: ['Send Upgrade, and “Connection: Upgrade” with it.'],
    },
    example: {
      request: `GET /live HTTP/1.1
Host: api.example.com`,
      response: `HTTP/1.1 426 Upgrade Required
Connection: Upgrade
Upgrade: websocket
Content-Type: text/plain
Content-Length: 30

Please connect with WebSocket.`,
    },
    headers: [
      { name: 'Upgrade', required: true, why: 'Required. It names the protocol that the server wants.' },
      { name: 'Connection', required: true, why: 'It has the value “Upgrade”, because the Upgrade header is only for this connection.' },
    ],
    cacheable: false,
    caching: 'No, not without explicit headers.',
    retry: 'Only with the protocol from the Upgrade header.',
    confused: [[101, 'With 101 the server agrees to the protocol that the client offered; with 426 it demands one that the client did not use.']],
  },
  {
    code: 428,
    name: 'Precondition Required',
    kind: 'official',
    aka: [],
    words: ['if-match required', 'missing if-match', 'prevent lost update', 'etag required'],
    source: { document: 'RFC 6585', section: '3', url: 'https://www.rfc-editor.org/rfc/rfc6585.html#section-3' },
    short: 'The server accepts this change only with a condition, such as If-Match.',
    explanation: [
      'The server wants to be sure that nobody overwrites the work of others. So it refuses changes that do not say which version they are based on.',
      'The client loads the record, takes its ETag, and sends the change again with If-Match. If somebody else was faster, it then gets a 412.',
    ],
    useWhen: ['Several people can change the same record, and you want every change to have If-Match.'],
    avoidWhen: ['There was a condition, but it is not true. Use 412.', 'Lost updates do no harm in your case. Then do not make life harder for clients.'],
    causes: ['The client sends a PUT, PATCH or DELETE without If-Match.', 'A proxy removed the header.'],
    tips: {
      client: ['Load the record first, and send its ETag in If-Match.'],
      server: ['Explain in the body which header is missing, and send an ETag with each GET.'],
    },
    example: {
      request: `PUT /v1/articles/7 HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 25

{"title":"Opening hours"}`,
      response: `HTTP/1.1 428 Precondition Required
Cache-Control: no-store
Content-Type: application/json
Content-Length: 96

{"error":"if_match_missing","message":"Load the article first, then send its ETag in If-Match."}`,
    },
    headers: [
      { name: 'If-Match', why: 'In the request, it names the version that the change is based on. Here it is missing.' },
      { name: 'ETag', why: 'The client gets it when it loads the record.' },
    ],
    cacheable: false,
    caching: 'No. The standard forbids caches to store it.',
    retry: 'Yes, after you add the condition.',
    confused: [[412, '428 means that the condition is missing; 412 means that there was one, but it is not true.']],
  },
  {
    code: 429,
    name: 'Too Many Requests',
    kind: 'official',
    common: true,
    aka: [],
    words: ['rate limit', 'rate limited', 'throttled', 'slow down', 'quota exceeded', 'api limit'],
    source: { document: 'RFC 6585', section: '4', url: 'https://www.rfc-editor.org/rfc/rfc6585.html#section-4' },
    short: 'You sent too many requests in a short time. Wait, then go on.',
    explanation: [
      'The service limits how often each client may ask, to protect itself and to be fair to others. How it counts is its own choice: by account, by API key or by IP address.',
      'Retry-After can say how long to wait. Many services also tell how much is left, in headers such as X-RateLimit-Remaining. These have no fixed meaning, so read the documentation.',
      'Not every service uses this code for its limits. nginx, for example, answers 503 unless it is set up otherwise, and some GraphQL APIs report the limit inside a 200.',
    ],
    useWhen: ['One client has reached its limit, and others can go on.', 'Somebody tries passwords too often.'],
    avoidWhen: ['The whole server is overloaded, whoever asks. Use 503.', 'You are under attack. Then it can be better to close connections without an answer.'],
    causes: ['A loop sends requests without a pause.', 'Many users share one API key or one IP address.', 'After an error, all clients try again at the same moment.', 'The plan of the account has a low limit.'],
    tips: {
      client: ['Wait as long as Retry-After says. If it is missing, double the pause after each failure, and add a little chance to it.', 'Ask for more data in one request, store answers, and limit how many requests run at the same time.', 'Find out how the service counts. A second process with the same key uses up the same limit.'],
      server: ['Send Retry-After, and describe the limits in your documentation.', 'Behind a proxy, make sure that you count the real client address, not that of the proxy.'],
    },
    example: {
      request: `GET /v1/search?q=lamp HTTP/1.1
Host: api.example.com
Authorization: Bearer example-token`,
      response: `HTTP/1.1 429 Too Many Requests
Retry-After: 30
Cache-Control: no-store
Content-Type: application/json
Content-Length: 98

{"error":"rate_limited","message":"You can send 60 requests per minute. Try again in 30 seconds."}`,
    },
    headers: [
      { name: 'Retry-After', why: 'How long to wait, in seconds or as a date. It is optional, but clients need it.' },
      { name: 'Cache-Control', why: 'With “no-store”, it reminds caches that they must not keep a 429.' },
    ],
    cacheable: false,
    caching: 'No. The standard forbids caches to store it.',
    retry: 'Yes, after the time in Retry-After. Without it, start with a short pause and double it each time.',
    confused: [
      [403, '403 will not change by waiting; 429 ends by itself after a while.'],
      [425, '425 is about a request sent before the secure connection was ready; 429 is about too many requests.'],
      [402, '402 needs a payment or a new plan; 429 only needs patience. Some services mix the two for used-up quotas.'],
    ],
  },
  {
    code: 431,
    name: 'Request Header Fields Too Large',
    kind: 'official',
    aka: [],
    words: ['header too large', 'cookies too large', 'too many cookies', 'cookie too big'],
    source: { document: 'RFC 6585', section: '5', url: 'https://www.rfc-editor.org/rfc/rfc6585.html#section-5' },
    short: 'The headers of the request are too large. Often the cookies are the reason.',
    explanation: [
      'Servers limit the size of the headers, often to 8 or 16 KB. The limit can be about one header or about all of them together. The usual reason is cookies that grew over time, or a very large token.',
      'Not every server uses the code. nginx, for example, answers 400 with the text “Request Header Or Cookie Too Large”.',
    ],
    useWhen: ['One header, or all of them together, is larger than your limit.'],
    avoidWhen: ['The address is too long. Use 414.', 'The body is too large. Use 413.'],
    causes: ['Many applications on one domain set cookies.', 'A token contains a long list of roles or groups.', 'An application stores data in cookies that belongs elsewhere.'],
    tips: {
      client: ['Delete the cookies of the site, and try again.', 'Look at the size of each request header in the network view of the browser.'],
      server: ['Say which header was too large.', 'Store only an ID in the cookie, and the data on the server.', 'If you need larger headers, raise the limit at every station on the way.'],
    },
    example: {
      request: `GET /account HTTP/1.1
Host: www.example.com
Cookie: cart=lamp-chair-table-shelf-and-many-more; theme=dark`,
      response: `HTTP/1.1 431 Request Header Fields Too Large
Cache-Control: no-store
Content-Type: application/json
Content-Length: 89

{"error":"header_too_large","message":"The Cookie header has 21 KB. The limit is 16 KB."}`,
      note: 'The cookies are shortened here.',
    },
    headers: [{ name: 'Cookie', why: 'In the request, it is the most common reason, because browsers send all cookies of a site each time.' }],
    cacheable: false,
    caching: 'No. The standard forbids caches to store it.',
    retry: 'Yes, after you made the headers smaller.',
    confused: [
      [413, '413 is about the body; 431 is about the headers.'],
      [414, '414 is about the address in the first line; 431 is about the headers below it.'],
    ],
  },
  {
    code: 451,
    name: 'Unavailable For Legal Reasons',
    kind: 'official',
    aka: [],
    words: ['censorship', 'blocked by law', 'court order', 'legal takedown', 'not available in your country', 'fahrenheit 451'],
    source: { document: 'RFC 7725', section: '3', url: 'https://www.rfc-editor.org/rfc/rfc7725.html#section-3' },
    short: 'The content is blocked because of a legal demand.',
    explanation: [
      'A court, an authority or a law demands that this content is not shown, at least to some people. The code makes this visible, where a 403 or 404 would hide it. Its number recalls the novel “Fahrenheit 451”, in which books are burned.',
      'The answer should say who demanded it, on what basis, and whom it concerns. A Link header with “blocked-by” names the party that does the blocking.',
      'In practice, some sites send it to visitors from whole regions, because they do not want to deal with the laws there.',
    ],
    useWhen: ['You must block something because of a legal demand, and you may say so.'],
    avoidWhen: ['Your own rules forbid the content. Use 403.', 'You may not talk about the demand. Then the code would say too much.'],
    causes: ['A court order or a law in the visitor’s country.', 'A claim about copyright.', 'A site blocks a region because of its data protection laws.'],
    tips: {
      client: ['Read the explanation in the body. There is nothing to correct in your request.'],
      server: ['Explain the demand as exactly as you may, and name who blocks the content.', 'If the block is only for some countries, tell caches so, or others get the wrong answer.'],
    },
    example: {
      request: `GET /articles/310 HTTP/1.1
Host: news.example.com`,
      response: `HTTP/1.1 451 Unavailable For Legal Reasons
Link: <https://news.example.com/legal>; rel="blocked-by"
Cache-Control: private
Content-Type: application/json
Content-Length: 130

{"message":"A court order does not allow us to show this article in your country.","details":"https://news.example.com/legal/310"}`,
    },
    headers: [
      { name: 'Link', why: 'With “blocked-by”, it names who does the blocking, which is not always who demanded it.' },
      { name: 'Cache-Control', why: 'With “private”, shared caches do not show the block to people from other places.' },
    ],
    cacheable: true,
    caching: 'Yes. A cache may keep it for a time that it chooses itself, if there are no explicit headers.',
    retry: 'No. It will change only when the legal situation does.',
    confused: [
      [403, '403 is the decision of the server; 451 is forced on it by law.'],
      [404, '404 says that nothing is there; 451 says that the law keeps you from seeing it, and leaves open whether it is there.'],
    ],
  },
];
