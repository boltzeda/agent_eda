#!/usr/bin/env node
// ATmega328P backend entry point implementing the shared runner request contract.
const { main } = require('./backend.cjs');
try { main(process.argv[2]); } catch (error) { console.error(error.message); process.exitCode = 2; }
