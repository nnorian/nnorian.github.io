# Security policy

Found a bug in this site? Email <kushnirenkoecaterina@gmail.com> with the steps to reproduce it.
Please don't open a public issue for a vulnerability.

The same contact is published at <https://nnorian.github.io/.well-known/security.txt>.

## Accepted limits

The site is static and hosted on GitHub Pages, which can't send custom HTTP headers. The Content
Security Policy is therefore a `<meta>` tag, and a `<meta>` policy can't set `frame-ancestors` or
report endpoints. The site can be framed by other origins. It has no login, session or
state-changing action to clickjack.
