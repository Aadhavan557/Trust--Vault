const fs = require('fs');
const files = [
  'src/pages/result.js',
  'src/pages/biometric.js',
  'src/pages/dashboard.js',
  'src/pages/credential.js'
];
files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  content = content.replace(/\\\`/g, '`').replace(/\\\$\{/g, '${').replace(/\\\}/g, '}');
  fs.writeFileSync(f, content);
});
console.log('Fixed syntax errors.');
