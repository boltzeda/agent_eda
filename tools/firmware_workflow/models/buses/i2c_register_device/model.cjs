// Generic register-map I2C peripheral for adapter plumbing and simple devices.
// It is not a sensor-accurate model by itself.
module.exports = function createI2cRegisterDevice(config) {
  if (!Number.isInteger(config.address) || config.address < 0x03 || config.address > 0x77) {
    throw Error(`I2C device ${config.name} needs a 7-bit address`);
  }
  const registers = new Map(Object.entries(config.registers || {}).map(([k, v]) => [Number(k), Number(v) & 0xff]));
  let pointer = 0;
  let expectingPointer = true;
  return {
    type: config.type, component: config.component, bus: 'i2c', busName: config.bus, address: config.address,
    note: 'Generic I2C register-map model; device-specific conversion, timing, and reset behavior are not implied.',
    handleEvent(event) {
      if (event.interface !== 'i2c') return {};
      const { operation, data } = event;
      if (operation === 'start') { expectingPointer = true; return {}; }
      if (operation === 'address') return { ack: true };
      if (operation === 'write_byte') {
        const value = data.value;
        if (expectingPointer) { pointer = value & 0xff; expectingPointer = false; }
        else { registers.set(pointer, value & 0xff); pointer = (pointer + 1) & 0xff; }
        return { ack: true };
      }
      if (operation === 'read_byte') {
        const value = registers.get(pointer) ?? 0xff;
        pointer = (pointer + 1) & 0xff;
        return { value };
      }
      return {};
    },
  };
};
