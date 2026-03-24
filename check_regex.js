const fs = require('fs');
const html = fs.readFileSync('article_test.html', 'utf8');

const bodyPatterns = [
  /<div[^>]+class="[^"]*hydra-article-body[^"]*"[^>]*>([\s\S]*?)<\/article>/,
  /<div[^>]+class="[^"]*hydra-latest-news-page-short-news-article__body[^"]*"[^>]*>([\s\S]*?)<\/article>/,
  /<div[^>]+class="[^"]*dre-article-body[^"]*"[^>]*>([\s\S]*?)<\/article>/,
  /<article[^>]*>([\s\S]*?)<\/article>/
];

bodyPatterns.forEach((p, i) => {
    const m = html.match(p);
    if (m) {
        console.log(`Pattern ${i} match:`, m[1].substring(0, 500));
    } else {
        console.log(`Pattern ${i} failed`);
    }
});
