const { createPeripheralEvent } = require('../../../models/interfaces/peripheral_event.cjs');

function attachSpiAdapter(avr, cpu, clockHz, models, recordEvent, nowUs, busName) {
  const spi = new avr.AVRSPI(cpu, avr.spiConfig, clockHz);
  spi.onByte = tx => {
    const event = createPeripheralEvent({ timeUs: nowUs(), source: 'atmega328p-avr8js', kind: 'bus',
      interfaceName: 'spi', operation: 'transfer', bus: busName, endpoint: {}, data: { tx } });
    const response = models.dispatchPeripheralEvent(event);
    Object.assign(event.data, response);
    recordEvent(event);
    const rx = response.rx ?? 0xff;
    cpu.addClockEvent(() => spi.completeTransfer(rx), spi.transferCycles);
  };
  return spi;
}
module.exports = { attachSpiAdapter };
