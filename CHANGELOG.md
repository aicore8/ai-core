# Changelog

## [0.8.2](https://github.com/aicore8/ai-core/compare/v0.8.1...v0.8.2) (2026-12-22)


### Documentation

* **jobs:** say when a job set by another script becomes the current one ([5d0ebd6](https://github.com/aicore8/ai-core/commit/5d0ebd66c668c19bd1d67cf9059a68d578cea51c))
* **rules:** match the rules and notes to the current code ([e55cfd5](https://github.com/aicore8/ai-core/commit/e55cfd5b50e6f8e42719929ab52b49df4c4c8d44))


### Miscellaneous Chores

* **data:** list the chat visibility and police keybinds ([521d483](https://github.com/aicore8/ai-core/commit/521d483a4837908a9e5ea9dc5f7a0f4c29eed95a))

## [0.8.1](https://github.com/aicore8/ai-core/compare/v0.8.0...v0.8.1) (2026-12-16)


### Bug Fixes

* **lib:** unrestricted Lua commands no longer pass false to IsPlayerAceAllowed ([d266c2d](https://github.com/aicore8/ai-core/commit/d266c2db382375580c807b7aeafa2ab69dfeb828))

## [0.8.0](https://github.com/aicore8/ai-core/compare/v0.7.1...v0.8.0) (2026-12-11)


### New Features

* **voice:** feed tgiann-voice from ai-core's panel, characters and inventory ([bea1015](https://github.com/aicore8/ai-core/commit/bea1015899e95eb1ee2991d5ad8422f36cb83751))


### Bug Fixes

* **voice:** check the span import's result, refuse spans that clash with the panel's, send spans before player reports ([ed07f27](https://github.com/aicore8/ai-core/commit/ed07f27b72fc22ad23c3ffa3bca253712000380a))
* **voice:** fail-closed span import with explicit access fields, per-half import markers, constant-time item lookup ([c7d8f8f](https://github.com/aicore8/ai-core/commit/c7d8f8fd457d43fc92e0e07a2ab1d42fbe302226))
* **voice:** imported spans keep the voice script's on-duty default; voice tabs in the panel preview ([0c66b81](https://github.com/aicore8/ai-core/commit/0c66b819352a9bf80d2f3d5407065e87a7f5db91))
* **voice:** mark a sent half only after the call, compare span job and gang lists as sets ([6e24943](https://github.com/aicore8/ai-core/commit/6e2494340ba0a1a8720aa1f24d32b842894c134d))
* **voice:** one-time import of the voice script's settings and spans, cached item definitions, usable items given back ([c4c8ef6](https://github.com/aicore8/ai-core/commit/c4c8ef6d47ce16b79c58bdd10adb9295dda217d1))


### Performance

* **ui:** ship the variable Inter and Unbounded fonts, 11 font files instead of 64 ([bb1d80d](https://github.com/aicore8/ai-core/commit/bb1d80db81d2fee555a997cc99f31785bef6247e))


### Documentation

* **voice:** held frequencies wait for duty ([01d6c2c](https://github.com/aicore8/ai-core/commit/01d6c2c9a8604546737972b6bc54d926622f8424))


### Miscellaneous Chores

* **voice:** default Voice and Frequencies panel files ([9f0664f](https://github.com/aicore8/ai-core/commit/9f0664f884b5c15fee7888d73fb9588b5952f0ea))
* **voice:** drop ai-voice's keybinds, tgiann-voice uses GTA key mappings ([5dcf4aa](https://github.com/aicore8/ai-core/commit/5dcf4aa53fc8ed996738ebacf908a8ab0fd2dff4))

## [0.7.1](https://github.com/aicore8/ai-core/compare/v0.7.0...v0.7.1) (2026-12-08)


### Bug Fixes

* **phone:** tgiann-phone adapters checked against 2.2.0, no version warning on boot ([b41dc15](https://github.com/aicore8/ai-core/commit/b41dc1597eb7d543640b71146141a67680537993))


### Performance

* **bridge:** ESX.DumpTable joins its parts once ([74fcedb](https://github.com/aicore8/ai-core/commit/74fcedb9ccb199747ef7822f2f351928bb2f2920))

## [0.7.0](https://github.com/aicore8/ai-core/compare/v0.6.4...v0.7.0) (2026-11-28)


### New Features

* **admin:** ban alt hint, two-session warning, aicore_serverinfo and aicore_whyperms ([d111c2c](https://github.com/aicore8/ai-core/commit/d111c2c7140cb6a92f8ace07483b40601a38d259))
* **admin:** charging-station icon; regenerated settings and accounts schemas ([f170d02](https://github.com/aicore8/ai-core/commit/f170d02e2c93d23958524ab84c9ddc8150f4e6c7))
* aicore_setup, aicore_errors and aicore_support console reports ([8db8af0](https://github.com/aicore8/ai-core/commit/8db8af01c6fab6e218cd9b9e84c0a90b2ab051fb))
* **bridge:** old qb-core names GetItemInSlot, AddJobRep, SetJobData, SetGangData, ExecuteSql, PaycheckInterval, LoadAnimDict ([2ab0440](https://github.com/aicore8/ai-core/commit/2ab044061fbb54b899bd8e784e1df739d7a171d2))
* GiveOnLogin keeps items for a character who is not playing ([6fa3129](https://github.com/aicore8/ai-core/commit/6fa3129e1d58d05ab97e4f12087c30850fe59d1e))
* identifier history and GetLinkedAccounts ([2261c21](https://github.com/aicore8/ai-core/commit/2261c21e156af24fa4889673db1bf4ea95ecd2ac))
* **inventory:** ai-core:itemCount event and ReportsItemCounts export for item total changes ([2bcd1c2](https://github.com/aicore8/ai-core/commit/2bcd1c212aa865cacb7fa42c0b0222ef0f64f82f))
* **inventory:** SaveInventory export through the adapter layer ([1db4bea](https://github.com/aicore8/ai-core/commit/1db4beafc2956b2c0285b1b90f08b6a775af0b95))
* **lib-lua:** inventory.save ([9809850](https://github.com/aicore8/ai-core/commit/980985054e5079c762295a02203f3451d7334803))
* **lib:** Lua onWeaponDamage, bucket change events and inventory.onCount ([f6095db](https://github.com/aicore8/ai-core/commit/f6095db9543447f600e64cbbf8c439640f9cd384))
* **money:** debt limit for account types that may go below zero ([19dfc8c](https://github.com/aicore8/ai-core/commit/19dfc8c3560ddcafeec1ee45faeabc8cecd0787f))
* save early at a scheduled restart and tell when the last shutdown save was cut off ([9af2795](https://github.com/aicore8/ai-core/commit/9af2795130f0ed37c23adb5b10b4b0bf1b9b4159))
* start the resources that stopped with ai-core again after a restart ([ec08de1](https://github.com/aicore8/ai-core/commit/ec08de1540326042c3c82c901ccd3d05f5f7d4a9))


### Bug Fixes

* a batch marker that cannot be read ends the wait; dependents through provided names of other dependents; Lua command rate ([0baf1ef](https://github.com/aicore8/ai-core/commit/0baf1ef1e9578e235eaa112e7aed3a5b44f4ab89))
* **bridge:** name each script that calls the old QB ExecuteSql once, as an injection risk ([9878a5e](https://github.com/aicore8/ai-core/commit/9878a5eae614b5c6fd17046ae650b087db83c21d))
* **bridge:** QB player vehicle spawns behind a panel switch, ordinary models only, no teleport ([805dbab](https://github.com/aicore8/ai-core/commit/805dbabe41b8af584a66e3a498cf2c98816f5764))
* **bridge:** QB vehicle spawn callback takes the client's model hash and serves non-admins in a limited mode ([cf1576c](https://github.com/aicore8/ai-core/commit/cf1576cd89c3fff028e9456f7374051b53b42ff5))
* bring back resources that depend on ai-core through a provided name or another dependent; pcall the QB spawn ([0bc3708](https://github.com/aicore8/ai-core/commit/0bc37081fe09c864dd09b81d71c2549b7d06fb66))
* **connection:** report qb-management and qb-fuel next to the ai-* scripts that provide them ([d8248ec](https://github.com/aicore8/ai-core/commit/d8248ec0b701f15d48df4c7a2f9f97f73ffc84f4))
* GiveOnLogin keeps a give a loaded player cannot carry and pages past rows that wait; the error ring reads no line twice ([f5a858b](https://github.com/aicore8/ai-core/commit/f5a858b32e3c0d70cb3cb4ed224f7939154bf194))
* **jobs:** apply defaultDuty, player duty menu and /logout, station-only jobs ([0dd822b](https://github.com/aicore8/ai-core/commit/0dd822bee963de6a24e94f833ed66cd9df035b74))
* **lib:** onWeaponDamage victim filters match every entity the hit is for, not only the first ([db100da](https://github.com/aicore8/ai-core/commit/db100da07196b2747b568b2c5a9a56041b5b6779))
* **money:** ask the batch marker until the database answers before sending a batch again ([eb9cd39](https://github.com/aicore8/ai-core/commit/eb9cd39092b70e90516c29e8947e0015181954c8))
* **money:** keep a money batch that failed for a lost database connection and write it once the database answers ([7e394bf](https://github.com/aicore8/ai-core/commit/7e394bfad50ded8073e5b95a9b2957e85e43db16))
* **money:** keep one batch marker, ask it before calling a batch lost, retry deadlocks ([9aa92e7](https://github.com/aicore8/ai-core/commit/9aa92e79fc5d5d2b3d9353c48114e3804efbc264))
* **money:** mark each money batch so a lost COMMIT reply never applies it twice ([75cfb8f](https://github.com/aicore8/ai-core/commit/75cfb8fc573989e1d065c8ae178fa8e43d04d491))
* restore inventory.save in the bridge copy, devCommands blank lines ([9f7f39b](https://github.com/aicore8/ai-core/commit/9f7f39b467c66ccf500a1e84a32fff4d937b498f))
* station jobs never start on duty by defaultDuty; two-session check by identifier map ([2914901](https://github.com/aicore8/ai-core/commit/291490109610cecd38009385f14f1609c5e06686))


### Performance

* **needs:** one metadata patch per change instead of one per need ([8a4acb1](https://github.com/aicore8/ai-core/commit/8a4acb165fea7e8c966d5777cab1f6b62c12654a))
* **warrants:** close expired warrants once an hour, in batches until none is left ([5f70d15](https://github.com/aicore8/ai-core/commit/5f70d1531dbabb1f7ffdad095ef14da68c3cad0e))

## [0.6.4](https://github.com/aicore8/ai-core/compare/v0.6.3...v0.6.4) (2026-11-18)


### Miscellaneous Chores

* rename aifivem to aicore8 (aicore8.com, github.com/aicore8, [@aicore8](https://github.com/aicore8) npm scope) ([24b96ac](https://github.com/aicore8/ai-core/commit/24b96ac7725e9bf234677d9bd97c00c49fa47f04))

## [0.6.3](https://github.com/aicore8/ai-core/compare/v0.6.2...v0.6.3) (2026-11-16)


### Miscellaneous Chores

* **bench:** voice bench for the router's per-range mode ([06c2ca2](https://github.com/aicore8/ai-core/commit/06c2ca28338248080306e3177b367d3d5bcaee9a))

## [0.6.2](https://github.com/aicore8/ai-core/compare/v0.6.1...v0.6.2) (2026-11-15)


### Bug Fixes

* **web:** focus the hidden text box before copying, CEF 144 refuses an unfocused copy ([dac6fbb](https://github.com/aicore8/ai-core/commit/dac6fbb8a6ebaa201d8cd9e143912312eae71ce6))
* **web:** presses ease again, transition lists name the scale property the split utilities animate ([1fc08e3](https://github.com/aicore8/ai-core/commit/1fc08e3b04bc179c28a82c6d8998d3d0828fe5a5))


### Code Refactoring

* **web:** individual translate / scale / rotate utilities instead of arbitrary transforms (CEF 144) ([4f56879](https://github.com/aicore8/ai-core/commit/4f56879ebbd4b61ebba129cbf11f793a75c8fe35))
* **web:** screen springs drive opacity and filter directly, CEF 144 runs them through CSS linear() ([a2c159b](https://github.com/aicore8/ai-core/commit/a2c159b903e0ad8028ee168016be51ade638b796))

## [0.6.1](https://github.com/aicore8/ai-core/compare/v0.6.0...v0.6.1) (2026-11-04)


### Bug Fixes

* **characters:** carry an admin's sex change onto the loaded character ([0f54fdc](https://github.com/aicore8/ai-core/commit/0f54fdc4e68858e4e55588b5629235427da02d8b))
* **phone:** count only an app opening as a 17mov_Phone use, not its closing ([04e411e](https://github.com/aicore8/ai-core/commit/04e411e08c0f67ad4fd6636350dc87a2cdf81a11))

## [0.6.0](https://github.com/aicore8/ai-core/compare/v0.5.3...v0.6.0) (2026-11-02)


### New Features

* **bridge:** answer qbx_smallresources exports and the consumables need events ([e10f945](https://github.com/aicore8/ai-core/commit/e10f9451d0ff05cfbea1666993475b2ae150f6a8))
* **bridge:** answer qbx_smallresources SendWantedAlert and hand it to ai-police ([ba1f0c7](https://github.com/aicore8/ai-core/commit/ba1f0c7ae4363377e0b8357666ff39b14bcaa945))
* **characters:** add illegal status, paycheck office mode, login log and info editing ([9058402](https://github.com/aicore8/ai-core/commit/905840261db7d6aafba95c876fab92cd8d25604f))
* **characters:** let admins change a loaded character's sex as data only ([7f97951](https://github.com/aicore8/ai-core/commit/7f97951387755b9b967c33395e0a3230be84aeb2))
* **mdt:** ask tgiann-mdt, ps-mdt and codem-mdtv2 for active warrants ([370fe1a](https://github.com/aicore8/ai-core/commit/370fe1abf70cef1c07f5607fac64cab8d5e92672))
* **needs:** give health loss its own level, starting when food or water runs out ([fb24e65](https://github.com/aicore8/ai-core/commit/fb24e651afa27dfd94cb348048efa17ae790b7d0))
* **needs:** own hunger and thirst in ai-core with every value in the panel ([76438c1](https://github.com/aicore8/ai-core/commit/76438c170f9bf03db35b6637f11f8c8ad4dbc543))
* **paycheck:** make the paycheck office the default salary mode ([ed5b6c2](https://github.com/aicore8/ai-core/commit/ed5b6c2206482ece93bc1577668141fe9c219caa))
* **paycheck:** run paycheck offices in ai-core and ask where salaries go in the setup guide ([6260d6d](https://github.com/aicore8/ai-core/commit/6260d6dc1077f03764f5908b2bd9e1bd782671d8))
* **phone:** put codem-phone back into the phone layer ([0f8da32](https://github.com/aicore8/ai-core/commit/0f8da3210c7661f5b7d46dcc33afe69d13db00c7))
* **phone:** read every phone's open signal from its event or state bag, no polling ([b948898](https://github.com/aicore8/ai-core/commit/b9488986f929ea434d5781d1bd8812c78b23e7a8))
* **phone:** signal when a player opens the phone, for every supported phone ([f8f23ca](https://github.com/aicore8/ai-core/commit/f8f23ca0562af38c0d9f22b901482b5c309d86df))
* **warrants:** add ai-core's own warrants for when no MDT answers ([2e7bd4d](https://github.com/aicore8/ai-core/commit/2e7bd4d5e573fddf79a238c726f26d929d3b8e7c))


### Bug Fixes

* **phone:** keep codem-phone out of the phone layer, only its phone used signal ([0c41f5c](https://github.com/aicore8/ai-core/commit/0c41f5cbc01416752d66337ff46a558fec306099))


### Documentation

* **phone:** shorten the signal-only phones comment ([b168e9b](https://github.com/aicore8/ai-core/commit/b168e9b894b216f08b946cc48902d135fbeb1392))


### Miscellaneous Chores

* **data:** write the new settings defaults and panel schemas ([497cac6](https://github.com/aicore8/ai-core/commit/497cac63186ab55b368593e2f5e54274b09cc5de))

## [0.5.3](https://github.com/aicore8/ai-core/compare/v0.5.2...v0.5.3) (2026-11-02)


### Bug Fixes

* **setup:** new servers start on the setup guide again ([3129f58](https://github.com/aicore8/ai-core/commit/3129f58256dbc8e147e0210d98e374cbb4be62b2))

## [0.5.2](https://github.com/aicore8/ai-core/compare/v0.5.1...v0.5.2) (2026-11-02)


### Documentation

* install from the release zip ([281a937](https://github.com/aicore8/ai-core/commit/281a9372e8ab30e7adebd2041cac1c1468341dab))


### Miscellaneous Chores

* build files are no longer in git, the release zip carries them ([4d6c03a](https://github.com/aicore8/ai-core/commit/4d6c03a664cad2e4be09c1df76d1d5c29e1365f8))

## [0.5.1](https://github.com/aicore8/ai-core/compare/v0.5.0...v0.5.1) (2026-11-02)


### Bug Fixes

* **build:** keep the web build in dist/ so release zips have the admin panel and the build ends in seconds ([ef29bb0](https://github.com/aicore8/ai-core/commit/ef29bb0a5d6a5401a8558ed4918a7b65f837a9a5))


### Code Refactoring

* import the shared packages from [@aicore8](https://github.com/aicore8) ([7e76194](https://github.com/aicore8/ai-core/commit/7e761943d99df593b2a5cd7d1e59cd461509395c))

## [0.5.0](https://github.com/aicore8/ai-core/compare/v0.4.0...v0.5.0) (2026-11-01)


### New Features

* **core:** SearchCharacters and GetAccountHistory exports ([d9b266e](https://github.com/aicore8/ai-core/commit/d9b266e4915b9d2094b7b5134c0c465b37f2ee96))
* **inventory:** CanCarryItems export for a combined carry check ([55f32a9](https://github.com/aicore8/ai-core/commit/55f32a9fd5e5453919a8eeca281a9a173b1924e7))
* **inventory:** client GetItems export and item count events from the active inventory ([ced6d22](https://github.com/aicore8/ai-core/commit/ced6d221dce95a3710962383374dbea1e0dd15f6))
* **jobs:** GetUnemployedJob export with the panel's unemployed job ([8a5e1fe](https://github.com/aicore8/ai-core/commit/8a5e1fe343da933e0d108a9bdda8f71459fbee39))
* **stress:** AddNeed export for hunger and thirst ([2e5445e](https://github.com/aicore8/ai-core/commit/2e5445e3e8d2b339bb5166714875fd5f2de96103))


### Bug Fixes

* **bridge:** follow bucket changes made outside the QB bucket functions ([5b42193](https://github.com/aicore8/ai-core/commit/5b42193c108f277600e0b15edff6ab48e8cc01b0))

## [0.4.0](https://github.com/aicore8/ai-core/compare/v0.3.0...v0.4.0) (2026-11-01)


### New Features

* **admin:** ban management in the admin panel: Bans section, a character's ban history, ban, edit and lift ([6252f52](https://github.com/aicore8/ai-core/commit/6252f52916e494b0c4a1614fb1dc2481d5615c31))
* **bridge:** answer ESX.RegisterPlayerFunctionOverrides and SetPlayerFunctionOverride ([7baedb6](https://github.com/aicore8/ai-core/commit/7baedb6fa6b407a8573ce6482ffb04a585cf9835))
* **bridge:** answer every qbx_core export, event and vehicle property handler ([102270c](https://github.com/aicore8/ai-core/commit/102270cf77d87ad71f2ca6d06cf9233f9e428109))
* **bridge:** answer the rest of ESX Legacy's server, client and shared API ([2cead70](https://github.com/aicore8/ai-core/commit/2cead7072b6c52671517556c43956ac1e16dfc1e))
* **bridge:** answer the rest of qb-core's server and client API ([2d92a49](https://github.com/aicore8/ai-core/commit/2d92a49ea064a63696719c61031a2e8892589f49))
* **bridge:** load the new framework files and share QB job shapes on both sides ([f30a5df](https://github.com/aicore8/ai-core/commit/f30a5df376cede52d18b6fd8b16723880ae4dde5))
* **bridge:** real offline players, character delete, bans, script jobs, multichar login, item metadata and lib helpers in the ESX, QB and Qbox bridge ([05fd97c](https://github.com/aicore8/ai-core/commit/05fd97c962cff5a24ddc7989fc4b769b0bd92c8f))
* **bridge:** ship Qbox include modules, shared vehicle and weapon data and vehicle properties ([062b1ef](https://github.com/aicore8/ai-core/commit/062b1ef05c30183bca3e2d90d49a9b720833f4c1))
* **core:** bans with a connection check and ban exports ([42a75bb](https://github.com/aicore8/ai-core/commit/42a75bbc4e7987df46fe12488360af4dbcafad0d))
* **core:** item metadata, weight limits, client item definitions and client key checks ([f9e9961](https://github.com/aicore8/ai-core/commit/f9e99611037f0004a58ce34c69106bada046be56))
* **core:** offline character reads and writes, character delete, job members, play time, paycheck switch and forced save ([790ff50](https://github.com/aicore8/ai-core/commit/790ff50952e292dc196d2bb8bc0179953092941f))
* **core:** register the new exports, tables and texts ([4a6e078](https://github.com/aicore8/ai-core/commit/4a6e078e64553b14e2433c9c4e184408a9ce84be))
* **core:** script-registered job and gang definitions ([f6e4caa](https://github.com/aicore8/ai-core/commit/f6e4caa9a214118e656cdb7ccd7bb6077bbf9c81))
* **core:** step aside for an external multicharacter script and project ESX / QB character tables for it ([ba88393](https://github.com/aicore8/ai-core/commit/ba88393f9b36afc6a88729301adaece799a353c2))
* **core:** the death event carries who killed the player, how and from where ([b6aaf52](https://github.com/aicore8/ai-core/commit/b6aaf5211af91292b0d4a1e18cea3d04863b92d0))


### Bug Fixes

* **bridge:** collision-free QB client callback keys and no vehicle type or class from one client for everyone ([03d6a04](https://github.com/aicore8/ai-core/commit/03d6a04f69f5b996407901963402a85311a2b91c))
* **core:** framework tables wait for the database tables at start ([e830be5](https://github.com/aicore8/ai-core/commit/e830be5630a9af71e084adc759dda421a45c39c1))
* **core:** offline money writes report a rolled-back batch; unload waits for the player's writes ([0a3b9af](https://github.com/aicore8/ai-core/commit/0a3b9af4945ef618e55a824ebe9af3fc3ea8bac6))
* **core:** refuse ai-core's character screen create, select and delete calls while an external screen runs ([56e55d7](https://github.com/aicore8/ai-core/commit/56e55d79229fdf7c64b32511c6f17abaa26197c3))


### Performance

* **bridge:** read the inventory's item list once per change, not on every core object ([9dc8cd6](https://github.com/aicore8/ai-core/commit/9dc8cd633403a2639eae558e5575c427103a04c0))


### Code Refactoring

* feature folders and concept files for ai-core's TypeScript and Lua bridge; no behaviour change ([83f1a8d](https://github.com/aicore8/ai-core/commit/83f1a8d79ed459139c718210eacfcb8168b8e7a1))

## [0.3.0](https://github.com/aicore8/ai-core/compare/v0.2.0...v0.3.0) (2026-10-31)


### New Features

* **player:** save ped health with the character and set it again at spawn ([488991a](https://github.com/aicore8/ai-core/commit/488991a00b60b59b0c9cb0e4371c3dab432acc33))
* **stress:** RefillNeeds fills hunger and thirst through the active HUD ([e06d94c](https://github.com/aicore8/ai-core/commit/e06d94c86700ac4a63660283aa297fc8066c7fb8))
* **vrp:** present as vRP 1, 2 and 3 (provide vrp, v1 API, v2/v3 extension sandbox, menus on ai-lib, panel permission mapping) ([87cfb76](https://github.com/aicore8/ai-core/commit/87cfb76a732c71d573288fcf685a5ec41c92718f))


### Bug Fixes

* **inventory:** no version warning for ai-inventory after its own releases ([8d03efc](https://github.com/aicore8/ai-core/commit/8d03efc997c6e90af24752b8ca299ed24f23fc4d))

## [0.2.0](https://github.com/aicore8/ai-core/compare/v0.1.0...v0.2.0) (2026-10-31)


### New Features

* adapters for more inventories, clothing, phones, dispatch, death, prison, weather, HUDs, emotes, radials and key scripts ([46599f0](https://github.com/aicore8/ai-core/commit/46599f0805383e44cadc61ef0e83837756649998))
* **banking:** link job and gang accounts to banking scripts through their exports (core and own modes) ([4ed8073](https://github.com/aicore8/ai-core/commit/4ed8073e46feb4e961277c171b5fbc86e0c9f009))
* **billing:** keep built-in bills in the database (ai_core_bills) ([f822b3e](https://github.com/aicore8/ai-core/commit/f822b3e466a563055ac3d7836cfb00e0a6513259))
* layers for fuel, doors, garages, billing, banking, MDT, EMS, seat belt, stress, emotes, clothing menus, shops and notifications; conflict rules for every layer ([8daea1f](https://github.com/aicore8/ai-core/commit/8daea1feb0e1610ee8c174834369c8d6a0bf9bdc))


### Bug Fixes

* fixed NUI layer (notifications on top, police alerts over the HUD) ([a0ac238](https://github.com/aicore8/ai-core/commit/a0ac2383be092a2b4e046f325043227bf784fbea))
* one start and stop listener for every adapter picker; missing exports while clients load are not errors ([479afd4](https://github.com/aicore8/ai-core/commit/479afd423cebddbf314cca20765ed0bf520ae95e))


### Miscellaneous Chores

* rebuild with the current lib ([0d74845](https://github.com/aicore8/ai-core/commit/0d748457a84d31c853437f9742f45a746907d6a6))
