const https = require('https');

const url = 'https://www.dr.dk/nyheder/seneste/politi-vil-efterforske-brud-paa-navneforbud-i-sag-om-bortfoerelse-af-baby';

const options = {
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
};

https.get(url, options, (res) => {
    console.log('Status:', res.statusCode);
    console.log('Headers:', res.headers);
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        console.log('Length:', data.length);
        if (data.includes('hydra-article-body')) console.log('Found hydra-article-body');
        if (data.includes('dre-article-body')) console.log('Found dre-article-body');
        fs = require('fs');
        fs.writeFileSync('article_test.html', data);
    });
}).on('error', (err) => {
    console.error('Error:', err);
});
