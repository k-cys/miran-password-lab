# Third-party material

The lab contains no third-party JavaScript. It bundles the following data and fonts.

## Common-password list

`data/common-passwords.js` is generated from `Passwords/Common-Credentials/10k-most-common.txt` in **SecLists**
(https://github.com/danielmiessler/SecLists).

```
MIT License

Copyright (c) 2018 Daniel Miessler

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fonts

- **IBM Plex Sans Arabic** (Arabic and Latin subsets) and **IBM Plex Mono** (Latin subset), Copyright 2019 IBM Corp.,
  licensed under the SIL Open Font License 1.1. Full licence texts: `assets/fonts/OFL-IBM-Plex-Sans-Arabic.txt`
  and `assets/fonts/OFL-IBM-Plex-Mono.txt`. WOFF2 files taken from the Fontsource packages.

## Method credit

The strength estimator follows the approach of **zxcvbn** by Dropbox (MIT License,
https://github.com/dropbox/zxcvbn): pattern matching plus a minimum-guesses search over match sequences. The code in
`js/core/` is an independent implementation with MIRAN-specific matchers (Arabic keyboard layout, Hijri years, Saudi
phone numbers, local word lists); no zxcvbn code or data files are included.

## Authored for this lab

`data/local-words.js`, `data/english-words.js`, all code, text and icons.

## MIRAN logo

`assets/logo/` contains an interim crop of the MIRAN brand sheet supplied by the project owner. Replace it with the
official logo files (see `assets/logo/README.md`).
