const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const embed = (file, mime) => 'data:' + mime + ';base64,' +
  fs.readFileSync(path.join(__dirname, 'assets', file)).toString('base64');
const images = Object.fromEntries(fs.readdirSync(path.join(__dirname,'assets'))
  .filter(file => file.endsWith('.png') && read('game.js').includes("'" + file.slice(0,-4) + "'"))
  .map(file => [file.slice(0,-4), embed(file,'image/png')]));
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>'+read('style.css')+'</style>')
  .replace('<script src="game.js"></script>', () => '<script>'+read('game.js')+'</script>')
  .replace('assets/growl.mp3', () => embed('growl.mp3','audio/mpeg'))
  .replace('assets/vandalur.jpg', () => embed('vandalur.jpg','image/jpeg'))
  .replace("'assets/'+name+'.png'", () => JSON.stringify(images)+'[name]');
fs.writeFileSync(process.argv[2] || 'Tiger-Rush.html',html);
