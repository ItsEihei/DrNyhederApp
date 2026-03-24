const fs = require('fs');
const html = fs.readFileSync('article_test.html', 'utf8');

const bodyPatterns = [
  /<div[^>]+class="[^"]*hydra-article-body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
  /<div[^>]+class="[^"]*hydra-latest-news-page-short-news-article__body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
  /<div[^>]+class="[^"]*dre-article-body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
  /<article[^>]*>([\s\S]*?)<\/article>/
];

for (let i = 0; i < bodyPatterns.length; i++) {
    const match = html.match(bodyPatterns[i]);
    if (match) {
        console.log(`Pattern ${i} matched! Length: ${match[1].length}`);
    } else {
        console.log(`Pattern ${i} failed`);
    }
}
