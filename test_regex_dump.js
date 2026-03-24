const fs = require('fs');
const html = fs.readFileSync('article_test.html', 'utf8');

const m = html.match(/<div[^>]+class="[^"]*hydra-latest-news-page-short-news-article__body[^"]*"[^>]*>([\s\S]*?)<\/div>/);
if (m) {
    fs.writeFileSync('match_content.txt', m[1]);
    console.log("Written match_content.txt");
    console.log("First 100 chars:", m[1].substring(0, 100));
} else {
    console.log("No match");
}
