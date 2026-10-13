const http = require('http');

http.get('http://10.100.14.6:3001/', (res) => {
  let html = '';
  res.on('data', chunk => html += chunk);
  res.on('end', () => {
    const cssLinks = [...html.matchAll(/href="([^"]+\.css[^"]*)"/g)].map(m => m[1]);
    console.log("Found CSS links:", cssLinks);
    
    if (cssLinks.length === 0) {
      console.log("No CSS links found in HTML.");
      const colors = [...html.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
      console.log("Colors in HTML:", [...new Set(colors)].join(', '));
      return;
    }

    cssLinks.forEach(link => {
      const url = link.startsWith('http') ? link : 'http://10.100.14.6:3001' + (link.startsWith('/') ? '' : '/') + link;
      http.get(url, (cssRes) => {
        let css = '';
        cssRes.on('data', chunk => css += chunk);
        cssRes.on('end', () => {
          const colors = [...css.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
          const uniqueColors = [...new Set(colors)];
          console.log(`Colors in ${url}:`, uniqueColors.join(', '));
        });
      }).on('error', err => console.error("Error fetching CSS:", err));
    });
  });
}).on('error', err => console.error("Error fetching HTML:", err));
