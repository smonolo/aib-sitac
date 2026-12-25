# Security

Please report vulnerabilities privately to [stefano@smnl.dev](mailto:stefano@smnl.dev), not in a public issue. Include what you found, how to reproduce it, and its possible impact. Test only with your own data, and allow reasonable time for a fix before disclosing it.

Fixes are applied to the latest version only.

## Scope

- The web app at [sitac.aib.smnl.dev](https://sitac.aib.smnl.dev) and its API. Of most interest: getting past a room password, taking over an account or a session, reaching the admin page, reading protected data without it, or leaking passwords.
- By design, rooms without a password can be viewed and edited by anyone, and the list of room titles is public. See [PRIVACY.md](./PRIVACY.md).
