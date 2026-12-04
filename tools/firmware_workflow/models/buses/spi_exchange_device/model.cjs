// Generic configurable SPI response model. This is a transport fixture, not a
// model of any named component.
module.exports = function createSpiExchangeDevice(config) {
  const response = Array.isArray(config.response_bytes) ? config.response_bytes.map(v => Number(v) & 0xff) : [];
  let index = 0;
  return {
    type: config.type, component: config.component, bus: 'spi', busName: config.bus,
    chipSelectSignal: config.chip_select_signal,
    note: 'Generic SPI byte exchange fixture; device-specific protocol semantics are not implied.',
    handleEvent(event) {
      if (event.interface !== 'spi' || event.operation !== 'transfer') return {};
      const tx = event.data.tx;
      if (config.mode === 'echo') return { rx: tx & 0xff };
      const value = response[index] ?? (Number.isInteger(config.default_response) ? config.default_response & 0xff : 0xff);
      index += 1;
      return { rx: value };
    },
  };
};
