# Вихідний код

- `a/`: гра (чистий JavaScript, один canvas): 01-art.js малює, 04-ink.js веде фарбу, 10–13 це екрани.
- `art/`: усі 41 малюнок, векторами. Як намалювати новий, написано в [ART.md](ART.md).
- `node build.mjs site ..` збирає `index.html` у корені. Для складання потрібен лише Node.
- Для перевірок і картинок: `npm install`, потім `node tools/look.mjs art/pets.js out.png` або `node tools/test.mjs 1024 700`.
