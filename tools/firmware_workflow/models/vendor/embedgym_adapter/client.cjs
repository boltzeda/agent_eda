// Synchronous, cross-platform exchange with the persistent Python model bridge.
const fs = require('node:fs');
const path = require('node:path');
const sleepCell = new Int32Array(new SharedArrayBuffer(4));
let requestId = 0;

module.exports = function requestBridge(payload) {
  const directory = process.env.FIRMWARE_WORKFLOW_EMBEDGYM_BRIDGE_DIR;
  if (!directory) throw Error('Original EmbedGym models require the local simulation runner bridge');
  const id = ++requestId;
  const request = path.join(directory, `request-${id}.json`);
  const temporary = path.join(directory, `request-${id}.tmp`);
  const response = path.join(directory, `response-${id}.json`);
  fs.writeFileSync(temporary, JSON.stringify({ ...payload, id }), 'utf8');
  fs.renameSync(temporary, request);
  const deadline = Date.now() + 30000;
  while (!fs.existsSync(response)) {
    if (Date.now() >= deadline) throw Error('Timed out waiting for EmbedGym model bridge');
    Atomics.wait(sleepCell, 0, 0, 1);
  }
  const result = JSON.parse(fs.readFileSync(response, 'utf8'));
  fs.unlinkSync(response);
  if (result.id !== id) throw Error(`EmbedGym bridge response mismatch (${result.id} != ${id})`);
  if (result.error) throw Error(`EmbedGym ${payload.type} model error: ${result.error}`);
  return result;
};
