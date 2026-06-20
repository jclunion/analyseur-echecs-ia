const fs = require('fs');
require('dotenv').config({ path: '.env.local' });
const key = process.env.CHESS_OPENAI_KEY || process.env.OPENAI_API_KEY;

if (!key) {
  console.log('No key found');
  process.exit(1);
}

fetch('https://api.openai.com/v1/models', {
  headers: { 'Authorization': `Bearer ${key}` }
})
.then(res => res.json())
.then(data => {
  if (data.error) {
    console.log('API Error:', data.error);
  } else {
    const models = data.data.map(m => m.id);
    console.log('Total models available to this key:', models.length);
    console.log('Is gpt-5.4-nano available?', models.includes('gpt-5.4-nano'));
    console.log('Models containing "gpt-5":', models.filter(m => m.includes('gpt-5')));
    console.log('Models containing "nano":', models.filter(m => m.includes('nano')));
  }
});
