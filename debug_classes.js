const fs = require('fs');
const html = fs.readFileSync('full_article.html', 'utf8');

// Find all class attributes
const classMatches = html.match(/class="([^"]+)"/g);
if (classMatches) {
    const classes = new Set();
    classMatches.forEach(m => {
        const cls = m.match(/class="([^"]+)"/)[1];
        cls.split(' ').forEach(c => classes.add(c));
    });
    console.log("Found classes:", Array.from(classes).filter(c => c.includes('article') || c.includes('body') || c.includes('hydra') || c.includes('dre-')).sort());
} else {
    console.log("No classes found");
}

// Check for the presence of specific tags or text
console.log("Has <article>:", html.includes('<article'));
console.log("Has <p>:", html.includes('<p'));
console.log("Length of HTML:", html.length);
