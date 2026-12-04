// Synchronous event bridge to the original EmbedGym Python I2C models.
// The vendored model implementation remains unchanged; this file only maps APIs.
const requestBridge = require('../client.cjs');
const protocol = {
  finish: 0x03,
  nack: 0x04,
  read: 0x06,
  startRead: 0x00,
  startWrite: 0x01,
  write: 0x05,
};

module.exports = function createEmbedGymI2cModel(config) {
  if (!Number.isInteger(config.address) || config.address < 0x03 || config.address > 0x77) {
    throw Error(`${config.name} needs a 7-bit I2C address`);
  }
  function send(operations) {
    return requestBridge({ name: config.name, type: config.type, address: config.address,
      parameters: config.parameters || {}, operations }).results;
  }
  return {
    type: config.type,
    component: config.component,
    bus: 'i2c',
    busName: config.bus,
    address: config.address,
    note: `Original EmbedGym ${config.type} source via Python bridge; model events are translated to EmbedGym's I2C event encoding.`,
    handleEvent(event) {
      if (event.interface !== 'i2c') return {};
      const { operation, data, time_us: timeUs } = event;
      if (operation === 'start') {
        if (data.repeated) send([{ event: protocol.finish, time_us: timeUs }]);
        return {};
      }
      if (operation === 'address') {
        const start = data.direction === 'read' ? protocol.startRead : protocol.startWrite;
        return { ack: send([{ event: start, time_us: timeUs }])[0] === 0 };
      }
      if (operation === 'write_byte') {
        const encoded = ((data.value & 0xff) << 8) | protocol.write;
        return { ack: send([{ event: encoded, time_us: timeUs }])[0] === 0 };
      }
      if (operation === 'read_byte') {
        const operations = [{ event: protocol.read, time_us: timeUs }];
        if (data.master_ack === false) operations.push({ event: protocol.nack, time_us: timeUs });
        const results = send(operations);
        return { value: results[0] & 0xff };
      }
      if (operation === 'stop') {
        send([{ event: protocol.finish, time_us: timeUs }]);
      }
      return {};
    },
  };
};
