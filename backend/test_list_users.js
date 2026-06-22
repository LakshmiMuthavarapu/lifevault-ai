const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const srk = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.VITE_SUPABASE_SERVICE_ROLE;

console.log('Using supabaseUrl=', supabaseUrl);
console.log('Service role key present=', !!srk);
if (!srk) process.exit(1);

const admin = createClient(supabaseUrl, srk);

(async () => {
  try {
    const res = await admin.auth.admin.listUsers();
    console.log('listUsers success keys:', Object.keys(res || {}));
    console.dir(res, { depth: 4 });
  } catch (e) {
    console.error('listUsers threw:', e);
  }
})();
