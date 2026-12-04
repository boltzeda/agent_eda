// Small register-level models for Bosch BMP280/BME280 I2C devices.
// Measurement and calibration registers contain a deterministic sensor sample;
// conversion timing and analog sensing are outside this model's scope.
function createBoschPressureSensor(config, { type, chipId, hasHumidity }) {
  if (!Number.isInteger(config.address) || config.address < 0x03 || config.address > 0x77) {
    throw Error(`${type} ${config.name} needs a 7-bit I2C address`);
  }
  const parameters = config.parameters || {};
  const rawTemperature = byteArrayValue(parameters.raw_temperature, 519888, 20, `${type}.parameters.raw_temperature`);
  const rawPressure = byteArrayValue(parameters.raw_pressure, 415148, 20, `${type}.parameters.raw_pressure`);
  const rawHumidity = hasHumidity
    ? byteArrayValue(parameters.raw_humidity, 30000, 16, `${type}.parameters.raw_humidity`)
    : 0;
  const calibration = {
    // Deterministic calibration bytes; board test vectors may override selected registers.
    0x88: 0x70, 0x89: 0x6b, 0x8a: 0x43, 0x8b: 0x67, 0x8c: 0x18, 0x8d: 0xfc,
    0x8e: 0x7d, 0x8f: 0x8e, 0x90: 0x43, 0x91: 0xd6, 0x92: 0xd0, 0x93: 0x0b,
    0x94: 0x27, 0x95: 0x0b, 0x96: 0x8c, 0x97: 0x00, 0x98: 0xf9, 0x99: 0xff,
    0x9a: 0x8c, 0x9b: 0x3c, 0x9c: 0xf8, 0x9d: 0xc6, 0x9e: 0x70, 0x9f: 0x17,
    ...(hasHumidity ? { 0xa1: 0x4b, 0xe1: 0x6a, 0xe2: 0x01, 0xe3: 0x00, 0xe4: 0x14, 0xe5: 0x35, 0xe6: 0x02, 0xe7: 0x1e } : {}),
  };
  for (const [register, value] of Object.entries(parameters.calibration_registers || {})) {
    const address = Number(register);
    if (!Number.isInteger(address) || address < 0x88 || address > 0xe7 ||
        (address > 0xa1 && address < 0xe1) || !Number.isInteger(value) || value < 0 || value > 255) {
      throw Error(`${type} calibration_registers must map supported register addresses to bytes`);
    }
    calibration[address] = value;
  }

  let registers;
  let pointer = 0;
  let expectingRegister = true;
  function reset() {
    registers = new Uint8Array(256);
    Object.entries(calibration).forEach(([address, value]) => { registers[Number(address)] = value; });
    registers[0xd0] = chipId;
    registers[0xf2] = 0;
    registers[0xf3] = 0;
    registers[0xf4] = 0;
    registers[0xf5] = 0;
    registers[0xf7] = (rawPressure >> 12) & 0xff;
    registers[0xf8] = (rawPressure >> 4) & 0xff;
    registers[0xf9] = (rawPressure & 0x0f) << 4;
    registers[0xfa] = (rawTemperature >> 12) & 0xff;
    registers[0xfb] = (rawTemperature >> 4) & 0xff;
    registers[0xfc] = (rawTemperature & 0x0f) << 4;
    if (hasHumidity) {
      registers[0xfd] = (rawHumidity >> 8) & 0xff;
      registers[0xfe] = rawHumidity & 0xff;
    }
    pointer = 0;
    expectingRegister = true;
  }
  function writeRegister(address, value) {
    if (address === 0xe0 && value === 0xb6) { reset(); return true; }
    if (address === 0xf2 && hasHumidity) registers[address] = value & 0x07;
    if (address === 0xf4) registers[address] = value;
    if (address === 0xf5) registers[address] = value;
    return false;
  }
  reset();
  return {
    type,
    component: config.component,
    bus: 'i2c',
    busName: config.bus,
    address: config.address,
    note: `${type} register-level I2C model. Fixed raw sample; no analog sensing, conversion timing, filtering, or environmental dynamics.`,
    handleEvent(event) {
      if (event.interface !== 'i2c') return {};
      const { operation, data } = event;
      if (operation === 'start') { expectingRegister = true; return {}; }
      if (operation === 'address') return { ack: true };
      if (operation === 'write_byte') {
        const value = data.value & 0xff;
        if (expectingRegister) { pointer = value; expectingRegister = false; }
        else if (!writeRegister(pointer, value)) pointer = (pointer + 1) & 0xff;
        return { ack: true };
      }
      if (operation === 'read_byte') {
        const value = registers[pointer];
        pointer = (pointer + 1) & 0xff;
        return { value };
      }
      return {};
    },
    read(property) {
      if (property === 'chip_id') return chipId;
      if (property === 'address') return config.address;
      if (property === 'raw_temperature') return rawTemperature;
      if (property === 'raw_pressure') return rawPressure;
      if (property === 'raw_humidity' && hasHumidity) return rawHumidity;
      if (/^register_0x[0-9a-f]{2}$/i.test(property)) return registers[Number.parseInt(property.slice(-2), 16)];
      throw Error(`Unknown ${type} observable ${property}`);
    },
  };
}

function byteArrayValue(value, fallback, bits, label) {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 0 || value >= 2 ** bits) throw Error(`${label} must be an unsigned ${bits}-bit integer`);
  return value;
}

module.exports = { createBoschPressureSensor };
