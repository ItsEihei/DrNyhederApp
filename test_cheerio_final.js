const cheerio = require('cheerio');
const fs = require('fs');

const html = fs.readFileSync('article_test.html', 'utf8');
const $ = cheerio.load(html);

// Standard article
let content = $('.hydra-article-body').html();

// Short news article
if (!content) {
    content = $('.hydra-latest-news-page-short-news-article__body').html();
}

// Fallback
if (!content) {
    content = $('article').html();
}

console.log("Extracted Content Length:", content ? content.length : 0);
if (content) {
    fs.writeFileSync('cheerio_match.html', content);
}
