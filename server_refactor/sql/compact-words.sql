-- Run once on an offline copy of the original Chic Wordle database.
-- Keep the first ID and any prior usage, including usage on a later copy.
BEGIN IMMEDIATE;

CREATE TABLE compact_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT NOT NULL COLLATE NOCASE UNIQUE
        CHECK (word GLOB '[a-z][a-z][a-z][a-z][a-z]'),
    used INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1))
);

INSERT INTO compact_words (id, word, used)
SELECT MIN(id), LOWER(word), MAX(COALESCE(used, 0))
FROM words
GROUP BY LOWER(word);

DROP TABLE words;
ALTER TABLE compact_words RENAME TO words;
COMMIT;

VACUUM;
