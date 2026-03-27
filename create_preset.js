const https = require('https');
const data = JSON.stringify({
  name: 'satvic_unsigned',
  unsigned: true,
  folder: 'deposits'
});
const options = {
  hostname: 'api.cloudinary.com',
  port: 443,
  path: '/v1_1/dwghxrxlf/upload_presets',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Basic ' + Buffer.from('428853179236856:yVxVl4suyFetDahV9Z9VbU4ZoXw').toString('base64'),
    'Content-Length': data.length
  }
};
const req = https.request(options, res => {
  res.on('data', d => {
     console.log('Cloudinary Response: ', d.toString());
  });
});
req.on('error', e => console.error(e));
req.write(data);
req.end();
