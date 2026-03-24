const cheerio = require('cheerio');
const https = require('https');

https.get('https://www.dr.dk/nyheder/seneste/politi-vil-efterforske-brud-paa-navneforbud-i-sag-om-bortfoerelse-af-baby', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const $ = cheerio.load(data);
    const title = $('h1').text().trim();
    const image = $('meta[property="og:image"]').attr('content');
    const content = $('.dre-article-body-paragraph').text().trim() || $('article').text().trim();
    console.log(JSON.stringify({ title, image, content: content.substring(0, 200) }, null, 2));
  });
});
