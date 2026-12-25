#!/usr/bin/env bash
# Rebuilds the web fonts in src/assets/fonts from the full TTFs.
# Usage: scripts/subset-fonts.sh <folder with the TTFs from Google Fonts>
# Needs: pip install fonttools brotli
# When new Japanese text is added to the site, add its kanji to KANJI and run this again.
set -euo pipefail
src="$1"
out="$(dirname "$0")/../src/assets/fonts"
LATIN="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032,U+2190-2193,U+2197,U+2212,U+221A,U+00D7,U+2264,U+2265"
KANA="U+3001-3002,U+300C-300F,U+3040-30FF"
KANJI="序作品経歴人物道具連絡其之一二三四五六他鯉滝登夜雨心拍注意最短路検索蔵奥付皮膚怪獣終学印始現在年月言語視覚網頁基盤知"
sub() { pyftsubset "$src/$1.ttf" --output-file="$out/$2.woff2" --flavor=woff2 --layout-features='*' --unicodes="$3" --text="${4:-}"; }
sub Gloock-Regular gloock "$LATIN"
sub ZenKakuGothicNew-Regular zen-400 "$LATIN"
sub ZenKakuGothicNew-Medium zen-500 "$LATIN"
sub ZenKakuGothicNew-Bold zen-700 "$LATIN"
sub ShipporiMinchoB1-Bold shippori "$KANA" "$KANJI"
