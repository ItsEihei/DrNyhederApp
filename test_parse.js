const { XMLParser } = require('fast-xml-parser');
const https = require('https');

https.get('https://www.dr.dk/nyheder/service/feeds/allenyheder', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
    const result = parser.parse(data);
    const item = result?.rss?.channel?.item[0];
    console.log(JSON.stringify(item, null, 2));
  });
});
