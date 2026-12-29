import assert from 'node:assert/strict';
import {HEIST_DURATION,heistShots} from '../public/game/city-heist-story.mjs';
import {HEIST_FILM_CHAPTERS,HEIST_FILM_METADATA,heistFilmChapterAt,heistFilmSeekTarget} from '../public/game/city-heist-film-catalog.mjs';

assert.equal(HEIST_FILM_METADATA.duration,HEIST_DURATION);
assert.equal(HEIST_FILM_METADATA.videoExportAvailable,false);
assert.equal(HEIST_FILM_METADATA.dialogueAvailable,false);
assert.equal(HEIST_FILM_CHAPTERS.length,heistShots.length);
let cursor=0;
for(const [i,chapter] of HEIST_FILM_CHAPTERS.entries()){
 assert.equal(chapter.id,heistShots[i].id);
 assert.equal(chapter.start,cursor);
 assert.equal(chapter.end,chapter.start+chapter.duration);
 assert.equal(heistFilmSeekTarget(chapter.id),cursor);
 assert.equal(heistFilmChapterAt(cursor)?.id,chapter.id);
 cursor=chapter.end;
}
assert.equal(cursor,HEIST_DURATION);
assert.equal(heistFilmSeekTarget('unknown'),null);
console.log('PASS canonical film chapters and metadata');
