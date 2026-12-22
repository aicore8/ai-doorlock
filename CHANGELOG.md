# Changelog

## [0.2.1](https://github.com/aicore8/ai-doorlock/compare/v0.2.0...v0.2.1) (2026-12-22)


### Documentation

* menus, prompts and progress come from ai-lib ([17b1a8f](https://github.com/aicore8/ai-doorlock/commit/17b1a8fee5cd74179d2eed6d0f08937eb3715277))
* **rules:** match the note to the current code ([2be3be0](https://github.com/aicore8/ai-doorlock/commit/2be3be0cd6bc953f8b56ffa35241f4d7fe8c9cfe))

## [0.2.0](https://github.com/aicore8/ai-doorlock/compare/v0.1.6...v0.2.0) (2026-11-28)


### New Features

* auto lock, linked doors, character and key item access, held doors, change event ([21de12c](https://github.com/aicore8/ai-doorlock/commit/21de12c50c69560fa9db21b893082ba169d7a823))
* keypad doors with server-only codes (from kora_doorlock) ([110d0fc](https://github.com/aicore8/ai-doorlock/commit/110d0fc3101357420fc25db0e33a098df95526d9))
* lockpick doors ([46f41cb](https://github.com/aicore8/ai-doorlock/commit/46f41cb158d0af8e64b6d5da9d629dee7b296aad))


### Bug Fixes

* a keypad-only door is not public ([82dc93f](https://github.com/aicore8/ai-doorlock/commit/82dc93fd0fd7651b2e3b3c581805c08e36476338))
* keypad guesses limited per character and per door, in a time window ([0c9462f](https://github.com/aicore8/ai-doorlock/commit/0c9462f563e1490bec93ceb2fd857c1dba699187))
* refresh key item doors on item count changes instead of a 2 s timer; refuse a hold another script has ([b66543e](https://github.com/aicore8/ai-doorlock/commit/b66543e218d009186623e0fda150f3453af715d1))
* show the door prompt to listed characters and key item holders; a held linked door stays put ([e4d2f55](https://github.com/aicore8/ai-doorlock/commit/e4d2f5519994d70bfa68444ef51c4dbf6ddfe178))

## [0.1.6](https://github.com/aicore8/ai-doorlock/compare/v0.1.5...v0.1.6) (2026-11-18)


### Miscellaneous Chores

* rename aifivem to aicore8 (aicore8.com, github.com/aicore8, [@aicore8](https://github.com/aicore8) npm scope) ([b4fa8e6](https://github.com/aicore8/ai-doorlock/commit/b4fa8e66b5def3af3b92fd6c023a3141d06f6a32))

## [0.1.5](https://github.com/aicore8/ai-doorlock/compare/v0.1.4...v0.1.5) (2026-11-02)


### Documentation

* install from the release zip ([5f0cb60](https://github.com/aicore8/ai-doorlock/commit/5f0cb60b543adb8f610c2baa50abd7fb67685cb3))


### Miscellaneous Chores

* build files are no longer in git, the release zip carries them ([3d55155](https://github.com/aicore8/ai-doorlock/commit/3d5515581268667ea2b542ea17c5d98336a85cfc))

## [0.1.4](https://github.com/aicore8/ai-doorlock/compare/v0.1.3...v0.1.4) (2026-11-02)


### Code Refactoring

* import the shared packages from [@aicore8](https://github.com/aicore8) ([6458370](https://github.com/aicore8/ai-doorlock/commit/6458370937aa7ad529f821a9a05665411c2f70ea))

## [0.1.3](https://github.com/aicore8/ai-doorlock/compare/v0.1.2...v0.1.3) (2026-11-01)


### Code Refactoring

* feature folders, side entries that only import, panel schema per tab ([e40ad01](https://github.com/aicore8/ai-doorlock/commit/e40ad01af95a65dae3b4a1029a34991898df4202))

## [0.1.2](https://github.com/aicore8/ai-doorlock/compare/v0.1.1...v0.1.2) (2026-10-31)


### Miscellaneous Chores

* rebuild with the current lib ([1e0fc8c](https://github.com/aicore8/ai-doorlock/commit/1e0fc8c39645d2fc7df2e8841bf758b16e5c391e))

## [0.1.1](https://github.com/aicore8/ai-doorlock/compare/v0.1.0...v0.1.1) (2026-10-31)


### Bug Fixes

* door prompt rides the nearest leaf, no prompt for missing doors, both leaves of double doors lock ([355ca69](https://github.com/aicore8/ai-doorlock/commit/355ca697db2b3f2f468e6a530d4626cddcf0a52a))
* provide ox_doorlock, whose exports it answers ([afc44d8](https://github.com/aicore8/ai-doorlock/commit/afc44d89af869b57f85210247a7ada9374519ee3))


### Miscellaneous Chores

* rebuild with the current lib ([e9ffe08](https://github.com/aicore8/ai-doorlock/commit/e9ffe0824196c69021579ab99fccbc99cbe6f7e0))
* rebuild with the current lib ([c235952](https://github.com/aicore8/ai-doorlock/commit/c235952d4640ab5d0451516536e9b95c2c4292a2))
* rebuild with the current lib ([f2f0607](https://github.com/aicore8/ai-doorlock/commit/f2f0607231814588b4b36eeb09752eb94e01b71a))
* rebuild with the current lib ([6075d59](https://github.com/aicore8/ai-doorlock/commit/6075d59d19d2dbb6b5bc35dcc2f2164e3c063c86))
* rebuild with the current lib ([e95d362](https://github.com/aicore8/ai-doorlock/commit/e95d3627d505ee1e2216a43f10238a4fa27bf40a))
