# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [1.2.2](https://github.com/Robson16/fast-feet-api/compare/v1.2.1...v1.2.2) (2026-12-05)

### Bug Fixes

* document destination request body; add user UUID parameter docs; type nullable response fields; sync OpenAPI version with package.json ([11a3d60](https://github.com/Robson16/fast-feet-api/commit/11a3d60bd99c51c1c65339914255a4d68f4d6618))
* **http:** serialize user value objects as primitives in UserPresenter ([5ceb59f](https://github.com/Robson16/fast-feet-api/commit/5ceb59f338c33ac92e2e38dbd64174fbe6ffa32a))

## [1.2.1](https://github.com/Robson16/fast-feet-api/compare/v1.2.0...v1.2.1) (2026-12-01)

### Bug Fixes

* return 404 for notifications owned by others; verify OpenAPI contract; document project structure and setup ([8721666](https://github.com/Robson16/fast-feet-api/commit/8721666da9b90664f9864a0442d7343c3ed4f5fd))

## [1.2.0](https://github.com/Robson16/fast-feet-api/compare/v1.1.0...v1.2.0) (2026-12-01)

### Features

* add controller schemas; document Swagger response DTOs ([d8865d6](https://github.com/Robson16/fast-feet-api/commit/d8865d6c4ac1df36c2215b61386be372586f99b4))
* list recipient notifications; mark notifications as read ([24adbd4](https://github.com/Robson16/fast-feet-api/commit/24adbd48edf1bba87efb1fcfe16d957bbc634290))
* **notification:** add notification domain, schema migration, and transaction manager ([9c05a59](https://github.com/Robson16/fast-feet-api/commit/9c05a598902c26be8b65a733a6a67a3f4b13cd56))
* **notification:** add notification persistence, integration tests, and create use case ([b15718c](https://github.com/Robson16/fast-feet-api/commit/b15718ce70bc6cae1ced1dc93d5f27a6165c96a5))
* **notification:** create transactional notifications on packet status transitions ([3a39ff7](https://github.com/Robson16/fast-feet-api/commit/3a39ff7fd256a13c6d55415e20541dc5477d453b))

## [1.1.0](https://github.com/Robson16/fast-feet-api/compare/v1.0.0...v1.1.0) (2026-11-28)

### Features

* add profile deletion coverage ([211c498](https://github.com/Robson16/fast-feet-api/commit/211c498181aff67eda948b40bee0490be1c6ed31))
* add user authentication via session. ([eef37a2](https://github.com/Robson16/fast-feet-api/commit/eef37a2e4e8b1c21336b62c6a2197c3fa8979b1b))
* **auth:** enforce JWT expiry and identity revalidation ([c9a79fc](https://github.com/Robson16/fast-feet-api/commit/c9a79fc5e97d81b16ca1f28f64a21a17af1f4f0a))
* create destination route for admins ([8e288c3](https://github.com/Robson16/fast-feet-api/commit/8e288c3a8bebf26a6cd8e12d19a9f65700620edf))
* **destination:** implement GET /destinations endpoint with E2E tests ([239313a](https://github.com/Robson16/fast-feet-api/commit/239313ab315e8e3204d41f873bcb08f3dfbadfd1))
* expose profile and admin user management routes ([a2a595f](https://github.com/Robson16/fast-feet-api/commit/a2a595f910f0593ded06ade867f42749485f1428))
* **http:** add delivery photo upload and presigned URL endpoints ([373f862](https://github.com/Robson16/fast-feet-api/commit/373f862220256ede05173040e63e4f7ecd6c7dc7))
* implement destination deletion endpoint ([e9fcc1b](https://github.com/Robson16/fast-feet-api/commit/e9fcc1ba71630c3f4d371ecfe80f26e3317c2cf5))
* implement destination edit endpoint and e2e tests ([25d5901](https://github.com/Robson16/fast-feet-api/commit/25d5901ece505a8d87c9647ed82bb9a698e2f4c3))
* implement destination list use case and enforce deterministic tests ([c584210](https://github.com/Robson16/fast-feet-api/commit/c58421037f9565bcf762e9ce28032a6f20455cdc))
* implement destination retrieval and enhance error mapping ([9bd407b](https://github.com/Robson16/fast-feet-api/commit/9bd407b4550e47636043a48dc1ce88411f7ff3a5))
* implement Prisma repositories for Destinations and Packets ([e0c0c5c](https://github.com/Robson16/fast-feet-api/commit/e0c0c5c6381ebdbf5d976942b15e4babd5d807b6))
* implement profile and admin password update endpoints ([78a23fa](https://github.com/Robson16/fast-feet-api/commit/78a23fa53106bfc95dc7a6809c27ed8bba680e90))
* list recipient's own packets (Story 1.6) ([6b2311a](https://github.com/Robson16/fast-feet-api/commit/6b2311a5c268da2567dae2ec8dd8135a4394de9a))
* **order:** add returned and admin packet listing use cases ([552b2f8](https://github.com/Robson16/fast-feet-api/commit/552b2f8c763a80aedda465bcbeda7008e7452fa7))
* **order:** standardize packet listing to list and add Story 3.3 HTTP endpoints ([2d58210](https://github.com/Robson16/fast-feet-api/commit/2d5821059b2643b7b8e24d35e01aa19ffbbfb6d5))
* organize user controllers and add CRUD and E2E tests ([54869f1](https://github.com/Robson16/fast-feet-api/commit/54869f1d7c8b5abb7e798d39f38e7bb76278b4c8))
* **packet:** add delivery photo storage, validation, and use cases ([0fee11d](https://github.com/Robson16/fast-feet-api/commit/0fee11d3c4eaf8fe2e3b2b115602d0216702659f))
* **packet:** enforce role and state transition rules in status update use cases ([10750d9](https://github.com/Robson16/fast-feet-api/commit/10750d983494f57f478627e65d0fd8af7e46f8af))
* **packet:** implement GET /deliverer/packets and standardize pagination ([7f0a6b5](https://github.com/Robson16/fast-feet-api/commit/7f0a6b5721cf7da15dcd6aae7d1be78ffba3676a))
* **packet:** implement GET /packets/:id with role-based ownership rules ([a8459d1](https://github.com/Robson16/fast-feet-api/commit/a8459d191e5ab960613966edca8a6ebcaa11a09a))
* **packet:** implement POST /packets and DELETE /packets/:id endpoints ([ecc809b](https://github.com/Robson16/fast-feet-api/commit/ecc809b8633cfdfc33eb7453fafe6afe77ae200c))
* **packet:** implement POST /packets/:id/withdrawal endpoint ([c1fad56](https://github.com/Robson16/fast-feet-api/commit/c1fad569f543549306246869a30305222117a551))
* **packet:** implement returned and awaiting-withdrawal endpoints ([2236e55](https://github.com/Robson16/fast-feet-api/commit/2236e5542aaeff554c5a0845f1673557488569b1))
* **user:** add admin-only user creation and bootstrap seed ([e61c0ed](https://github.com/Robson16/fast-feet-api/commit/e61c0ed8f79adba46a736371c6be2b3d8ef68c9a))
* **users:** enforce six-character password minimum ([3205510](https://github.com/Robson16/fast-feet-api/commit/32055103f21abffb1a46bb752f36d2504450b9e7))
* **users:** validate UUID route parameters ([42dac53](https://github.com/Robson16/fast-feet-api/commit/42dac53b2a2ada78b10adb3b64cd76e1b4bcbcb1))

### Bug Fixes

* address pagination flakiness, destination validations, and swagger docs ([2a2c855](https://github.com/Robson16/fast-feet-api/commit/2a2c855f8bfe9527c1635381f27a8139364c9182))
* **auth:** secure public registration and isolate E2E tests ([5760d40](https://github.com/Robson16/fast-feet-api/commit/5760d40bbf9718c480ed8c858b6bb58fc6e43af9))
* complete user management errors and docs ([febe00c](https://github.com/Robson16/fast-feet-api/commit/febe00c8d9d58cffe9506467888316ebbbc486cf))
* return 404 for missing destination recipient ([8870a32](https://github.com/Robson16/fast-feet-api/commit/8870a32d0c0a1ba87f91520981b1dc4a70646c1b))

## 1.0.0 (2026-10-20)

### Features

* Add CPF field to User ([3288f51](https://github.com/Robson16/fast-feet-api/commit/3288f51b648bf5190f3eab14a3b79b2eed3bf97d))
* add created_at and updated_at ([f473077](https://github.com/Robson16/fast-feet-api/commit/f47307732ceeb37bae70fe59643ac09030bc1a6b))
* add Swagger docs and release tooling ([13c1224](https://github.com/Robson16/fast-feet-api/commit/13c1224d4afade9532f8eaa4d94cbb305c77cbc5))
* authenticate user use case ([6d6b6ce](https://github.com/Robson16/fast-feet-api/commit/6d6b6cec5699f70308901462508e8c75e48deb3b))
* create destination use case unit tests ([d85dec2](https://github.com/Robson16/fast-feet-api/commit/d85dec202c1ea8d02f5d0c4a52ec09578cc56fe9))
* create packet use case unit tests ([5bd8507](https://github.com/Robson16/fast-feet-api/commit/5bd850778143febb567f0a235ba795a72a0410a3))
* create packets and destinations ([625d25a](https://github.com/Robson16/fast-feet-api/commit/625d25aafa4df7e31969335d91a02bfa75a46f90))
* DDD folders structure and create account route ([53f415d](https://github.com/Robson16/fast-feet-api/commit/53f415d17f6664bdceb305747c75bfd7d57ac9ab))
* define packet as awaiting withdrawal use case ([5d53301](https://github.com/Robson16/fast-feet-api/commit/5d533019ff55b3c94bc951d6ca7e49e3326db917))
* delete destination use case ([2cc5b57](https://github.com/Robson16/fast-feet-api/commit/2cc5b57570ebaeea0e432c95072d778ec89a1329))
* delete non-existent user test ([7f86f93](https://github.com/Robson16/fast-feet-api/commit/7f86f935f3f0052cb705bfd14a517f99d0aa501a))
* delete packet use case ([8863264](https://github.com/Robson16/fast-feet-api/commit/8863264eec462a3ea905548044efaf159a12052f))
* delete user use case ([ca588d3](https://github.com/Robson16/fast-feet-api/commit/ca588d375ba39ceee0d3b17f3cc048f29c430554))
* deliver packet use case ([5b01d5a](https://github.com/Robson16/fast-feet-api/commit/5b01d5afe977f9304947f391579fec5fca626190))
* edit destination use case ([af3fe9f](https://github.com/Robson16/fast-feet-api/commit/af3fe9f35a2ec74a849fffda539478ade62689fd))
* edit user use case ([e779ce6](https://github.com/Robson16/fast-feet-api/commit/e779ce6806477482cbfafb86438b35b22579f968))
* entities packet and destination ([7173520](https://github.com/Robson16/fast-feet-api/commit/71735206982f0aebb3373d99b0b7e1dcf096146b))
* entity packet status default value ([4addcf3](https://github.com/Robson16/fast-feet-api/commit/4addcf3b1022b040de0ce649c2cd8979451f62fa))
* fetch packets awaiting use case ([2ee58cf](https://github.com/Robson16/fast-feet-api/commit/2ee58cff0fcba1f21cdba1f36645016edf01a2b4))
* fetch packets awaiting use case ([edf4771](https://github.com/Robson16/fast-feet-api/commit/edf4771622df110d2448a5ec33cbe5e3eb57d783))
* fetch packets delivered by deliverer ([424232f](https://github.com/Robson16/fast-feet-api/commit/424232f48baf4ffdac9760ceb0db68c4b7db51eb))
* fetch packets nearby by deliverer use case ([12e7ad9](https://github.com/Robson16/fast-feet-api/commit/12e7ad9b4ed8c695389fe19efa1474b727fe6fe3))
* fetch packets nearby by deliverer use case ([d461c19](https://github.com/Robson16/fast-feet-api/commit/d461c19d61388170f1c9b75b500e55c9910064b2))
* get destination use case ([b3e3ba3](https://github.com/Robson16/fast-feet-api/commit/b3e3ba3e3c9e4346a118b174142c7a9ed6e797d5))
* get packet use case ([a1ad061](https://github.com/Robson16/fast-feet-api/commit/a1ad06181f62acad69669b026e308b7c0717da3d))
* initial project files ([b87f94f](https://github.com/Robson16/fast-feet-api/commit/b87f94fc7a41e09bd0b8d25c419d765c6aaccf36))
* new method for CPF to generate a random and valid number ([bf9f9ac](https://github.com/Robson16/fast-feet-api/commit/bf9f9ac75c5ae7f97848d12d1556a498a9583f23))
* new types of errors classes ([0f96950](https://github.com/Robson16/fast-feet-api/commit/0f96950b91b840fba23188f1081824c6b76e6c52))
* new user role recipient ([e7a7516](https://github.com/Robson16/fast-feet-api/commit/e7a75168620f6e99625161b8e71364b7b450fab4))
* notification table ([0139047](https://github.com/Robson16/fast-feet-api/commit/0139047dff7f8009e2bec15e83291e51cedef96c))
* packet status enum ([a56e932](https://github.com/Robson16/fast-feet-api/commit/a56e9327366d36edfbd02f06c8c021667fbc743d))
* packets creation and fetch with filters ([f877efb](https://github.com/Robson16/fast-feet-api/commit/f877efb43a1be7fe2bc331bf6c1f083cb99f1c94))
* prisma models Packet and Destination ([f5b3412](https://github.com/Robson16/fast-feet-api/commit/f5b3412f88cec261c7f89f29ffce2058beedcec5))
* prisma user findByCPF method ([4e177e8](https://github.com/Robson16/fast-feet-api/commit/4e177e8f7dc41cec750a66f8e9b2443d6a5c466f))
* prisma user repository ([34b5944](https://github.com/Robson16/fast-feet-api/commit/34b594475ec419317963d45521ec224f131b4e84))
* readme update ([1aa87dd](https://github.com/Robson16/fast-feet-api/commit/1aa87dd28e54522546d03b8a6535fd05b961a40a))
* readme update ([b990fba](https://github.com/Robson16/fast-feet-api/commit/b990fba80e611f4ff58ce8c7db3d233e98a610b2))
* register user tests ([8cd427c](https://github.com/Robson16/fast-feet-api/commit/8cd427c79a7e2669ea15d6328eede3e54fe30b82))
* return packet use case ([0077e74](https://github.com/Robson16/fast-feet-api/commit/0077e74a8091466fab035bcf6c6d67d3cdf8577c))
* tests for invalid user role and packet status ([4ed324d](https://github.com/Robson16/fast-feet-api/commit/4ed324d7828cca8de4da4a0bc4d436a7efcd6693))
* tests to not allow redefinition of status that is already the same ([bca8e1d](https://github.com/Robson16/fast-feet-api/commit/bca8e1d3625195e505ecfc5859a597f9dd3d327d))
* update user password use case ([8b62718](https://github.com/Robson16/fast-feet-api/commit/8b6271840a87e925f03e1db6641b59d33abc2f60))
* user add role ([f333c6e](https://github.com/Robson16/fast-feet-api/commit/f333c6ea5467c21b157890e6edc22dafa32c91e6))

### Bug Fixes

* configure Prisma PostgreSQL adapter for Prisma 7 ([db357d6](https://github.com/Robson16/fast-feet-api/commit/db357d6e26ab894893bbcf3ad5995627227b2c13))
* fetch packets awaiting was returning any packet regardless of status ([a08ed89](https://github.com/Robson16/fast-feet-api/commit/a08ed89d8ae511f0969187bcb14950bd18fd8df3))
* missing await of async method ([048cb30](https://github.com/Robson16/fast-feet-api/commit/048cb3061e79867e770d8d6ce8d50134643afb45))
* missing default created at value for user ([0855ac8](https://github.com/Robson16/fast-feet-api/commit/0855ac8adb45cdafa61e10bd3b075bf6e722634b))
* packets columns names ([cc64ce8](https://github.com/Robson16/fast-feet-api/commit/cc64ce82d33c37e788ae69a02d21e8b51aa1e548))
* test outside group ([7dddef2](https://github.com/Robson16/fast-feet-api/commit/7dddef2f17d7110e4428c02790e14e7242f182ad))
