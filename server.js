import dotenv from 'dotenv';
dotenv.config();
import app from './src/app.js';

import { store } from './src/dsa/store.js';

const port = process.env.PORT || 3000;

// Initialize DSA Memory Store
store.init().then(() => {
  app.listen(port, () => {
    console.log(`SmartCart server running on http://localhost:${port}`);
    console.log(`DSA Mode: Enabled`);
  });
});
