// CloudWatch Synthetics canary: ENDPOINTS is prepended by Terraform.
const https = require('https');

const check = ({ name, url, expected_status }) =>
  new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 10000 }, (res) => {
      res.resume();
      if (res.statusCode === expected_status) return resolve();
      reject(new Error(`${name}: ${url} returned ${res.statusCode}, expected ${expected_status}`));
    });
    req.on('timeout', () => req.destroy(new Error(`${name}: ${url} timed out`)));
    req.on('error', reject);
  });

exports.handler = async () => {
  for (const endpoint of ENDPOINTS) await check(endpoint);
};
